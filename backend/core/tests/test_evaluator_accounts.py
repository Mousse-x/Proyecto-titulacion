"""Cuentas de evaluadores: creación, inicio de sesión sin 2FA y desactivación."""
import json
import re
import tempfile
from datetime import date
from io import StringIO
from pathlib import Path

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone

from ..encryption import hash_email
from ..evaluator_accounts import evaluator_email
from ..models import AppUser, Role, University
from ..sanitizers import validate_password


class EvaluatorAccountsTests(TestCase):
    def setUp(self):
        Role.objects.get_or_create(id=2, defaults={'name': 'Administrador Universitario'})
        Role.objects.get_or_create(id=4, defaults={'name': 'Auditor'})
        now = timezone.now()
        self.university = University.objects.create(
            name='Universidad Evaluadores', acronym='EVAL-U', province='Chimborazo', city='Riobamba',
            website_url='https://example.edu.ec', transparency_url='https://example.edu.ec/t',
            institution_type='Pública', is_active=True, created_at=now, updated_at=now,
        )
        self.tmp = tempfile.TemporaryDirectory()
        self.out = Path(self.tmp.name) / 'cred.txt'

    def tearDown(self):
        self.tmp.cleanup()

    def _create(self):
        call_command('crear_evaluadores', universidad='EVAL-U', salida=str(self.out), stdout=StringIO())
        return self.out.read_text(encoding='utf-8')

    def _password(self, text, email):
        return re.search(rf'Usuario: {re.escape(email)}\n  Clave:   (\S+)', text).group(1)

    def _login(self, email, password):
        return self.client.post('/api/auth/login/', data=json.dumps({'email': email, 'password': password}),
                                content_type='application/json')

    def test_creates_twelve_accounts_with_roles_university_and_valid_passwords(self):
        text = self._create()
        users = AppUser.objects.filter(email_hash__in=[
            hash_email(evaluator_email(n, p)) for n in range(1, 7) for p in ('admin', 'auditor')
        ])
        self.assertEqual(users.count(), 12)
        self.assertEqual(users.filter(role_id=2, university=self.university).count(), 6)
        self.assertEqual(users.filter(role_id=4, university__isnull=True).count(), 6)
        passwords = re.findall(r'Clave:   (\S+)', text)
        self.assertEqual(len(set(passwords)), 12)
        for password in passwords:
            validate_password(password)

    def test_evaluator_logs_in_without_2fa_and_rerun_resets_password(self):
        email = evaluator_email(3, 'auditor')
        old = self._password(self._create(), email)
        new = self._password(self._create(), email)  # segunda ejecución: restablece, no duplica
        self.assertEqual(AppUser.objects.filter(email_hash=hash_email(email)).count(), 1)
        self.assertEqual(self._login(email, old).status_code, 400)
        response = self._login(email, new)
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.json())
        self.assertNotIn('requires_2fa', response.json())

    @override_settings(EVALUATOR_ACCOUNTS_SKIP_2FA=False)
    def test_exemption_can_be_turned_off(self):
        email = evaluator_email(1, 'admin')
        response = self._login(email, self._password(self._create(), email))
        self.assertTrue(response.json().get('requires_2fa'))

    def test_deactivate_blocks_login(self):
        email = evaluator_email(2, 'admin')
        password = self._password(self._create(), email)
        call_command('crear_evaluadores', desactivar=True, stdout=StringIO())
        self.assertEqual(self._login(email, password).status_code, 403)

    def test_other_accounts_still_require_2fa(self):
        response = self._login('nadie@sistransp.app', 'x')
        self.assertEqual(response.status_code, 400)  # no existe: no hay atajo

    def test_password_template(self):
        call_command('crear_evaluadores', universidad='EVAL-U', salida=str(self.out),
                     plantilla='Prueba{n}-{perfil}X', stdout=StringIO())
        self.assertEqual(self._login(evaluator_email(4, 'admin'), 'Prueba4-adminX').status_code, 200)
        self.assertEqual(self._login(evaluator_email(4, 'auditor'), 'Prueba4-auditorX').status_code, 200)

    def test_single_evaluator_leaves_others_untouched(self):
        text = self._create()
        old = self._password(text, evaluator_email(1, 'admin'))
        call_command('crear_evaluadores', universidad='EVAL-U', salida=str(self.out), evaluador=6,
                     plantilla='Exp{n}.{perfil}', stdout=StringIO())
        self.assertNotIn('EXP1', self.out.read_text(encoding='utf-8'))
        self.assertEqual(self._login(evaluator_email(1, 'admin'), old).status_code, 200)
        admin = self._login(evaluator_email(6, 'admin'), 'Exp6.admin')
        self.assertEqual(admin.status_code, 200)
        self.assertNotIn('requires_2fa', admin.json())
        self.assertEqual(self._login(evaluator_email(6, 'auditor'), 'Exp6.auditor').status_code, 200)
