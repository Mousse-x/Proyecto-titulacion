"""Solo se permite una evaluación automática a la vez en todo el sistema."""
import json
from datetime import date, timedelta
from types import SimpleNamespace
from unittest import mock

from django.contrib.auth.hashers import make_password
from django.test import TestCase, override_settings
from django.utils import timezone

from ..encryption import encrypt_email, hash_email
from ..middleware import generate_jwt
from ..models import AppUser, EvaluationPeriod, LotaipEvaluationRun, Role, University


def _university(acronym):
    now = timezone.now()
    return University.objects.create(
        name=f'Universidad {acronym}', acronym=acronym, province='Chimborazo', city='Riobamba',
        website_url='https://example.edu.ec', transparency_url='https://example.edu.ec/t',
        institution_type='Pública', is_active=True, created_at=now, updated_at=now,
    )


def _user(email, role_id):
    role, _ = Role.objects.get_or_create(id=role_id, defaults={'name': f'Rol {role_id}'})
    now = timezone.now()
    return AppUser.objects.create(
        role=role, full_name=email, email=encrypt_email(email), email_hash=hash_email(email),
        password_hash=make_password('Prueba#2026segura'), is_active=True,
        created_at=now, updated_at=now,
    )


@mock.patch('core.views.validation_views.threading.Thread')
class GlobalEvaluationLockTests(TestCase):
    def setUp(self):
        self.uni_a, self.uni_b = _university('LOCK-A'), _university('LOCK-B')
        self.period = EvaluationPeriod.objects.create(
            period_name='Prueba bloqueo', year=2026, month=1, start_date=date(2026, 1, 1),
            end_date=date(2026, 1, 31), status='OPEN', created_at=timezone.now(),
        )
        self.admin = _user('admin.bloqueo@gmail.com', 1)
        self.admin_uni = _user('uni.bloqueo@gmail.com', 3)

    def _start(self, user, university):
        return self.client.post(
            f'/api/evaluacion/universidades/{university.id}/validar-todo/?periodo_id={self.period.id}&month=1',
            data=json.dumps({'scope': 'international'}), content_type='application/json',
            HTTP_AUTHORIZATION=f'Bearer {generate_jwt(user)}',
        )

    def _processing(self, university, started_ago=timedelta(seconds=5)):
        started = timezone.now() - started_ago
        run = LotaipEvaluationRun.objects.create(
            university=university, period=self.period, month=1,
            status=LotaipEvaluationRun.Status.PROCESSING, engine_version='t', legal_source='t',
            created_by=self.admin, started_at=started,
        )
        LotaipEvaluationRun.objects.filter(id=run.id).update(created_at=started)
        return run

    def test_other_user_cannot_start_while_another_university_is_evaluating(self, thread):
        self.assertEqual(self._start(self.admin, self.uni_a).status_code, 202)
        response = self._start(self.admin_uni, self.uni_b)
        self.assertEqual(response.status_code, 409)
        body = response.json()
        self.assertEqual(body['code'], 'EVALUATION_BUSY')
        self.assertNotIn('run_id', body)  # no debe reconectarse a la ejecución ajena
        self.assertIn('LOCK-A', body['error'])
        self.assertEqual(LotaipEvaluationRun.objects.filter(university=self.uni_b).count(), 0)

    def test_same_university_keeps_the_reconnect_response(self, thread):
        run = self._processing(self.uni_a, started_ago=timedelta(minutes=5))
        alive = SimpleNamespace(name=f'lotaip-run-{run.id}')  # su hilo sigue vivo
        with mock.patch('core.views.validation_views.threading.enumerate', return_value=[alive]):
            response = self._start(self.admin_uni, self.uni_a)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['run_id'], run.id)

    def test_can_start_after_the_previous_evaluation_finishes(self, thread):
        run = self._processing(self.uni_a)
        run.status = LotaipEvaluationRun.Status.COMPLETED
        run.save(update_fields=['status'])
        self.assertEqual(self._start(self.admin_uni, self.uni_b).status_code, 202)

    def test_run_whose_thread_died_does_not_block(self, thread):
        orphan = self._processing(self.uni_a, started_ago=timedelta(minutes=5))
        self.assertEqual(self._start(self.admin_uni, self.uni_b).status_code, 202)
        orphan.refresh_from_db()
        self.assertEqual(orphan.status, LotaipEvaluationRun.Status.ERROR)

    def test_recent_run_without_thread_yet_still_blocks(self, thread):
        self._processing(self.uni_a, started_ago=timedelta(seconds=5))
        self.assertEqual(self._start(self.admin_uni, self.uni_b).status_code, 409)

    @override_settings(LOTAIP_SINGLE_PROCESS=False)
    def test_without_single_process_only_age_closes_runs(self, thread):
        self._processing(self.uni_a, started_ago=timedelta(minutes=5))
        self.assertEqual(self._start(self.admin_uni, self.uni_b).status_code, 409)
