"""Quién puede dar el visto bueno manual a los pendientes LOTAIP."""
from django.test import TestCase

from ..middleware import generate_jwt
from .test_evaluation_lock import _university, _user


class PendingReviewRolesTests(TestCase):
    def setUp(self):
        self.university = _university('REV-U')

    def _pending(self, user):
        return self.client.get(
            f'/api/evaluacion/universidades/{self.university.id}/enlaces-pendientes/',
            HTTP_AUTHORIZATION=f'Bearer {generate_jwt(user)}',
        )

    def test_admin_universitario_admin_and_auditor_can_review(self):
        for email, role_id in (('rev.admin@gmail.com', 1), ('rev.uni@gmail.com', 2), ('rev.aud@gmail.com', 4)):
            # 400 por faltar periodo_id: pasó el control de rol.
            self.assertEqual(self._pending(_user(email, role_id)).status_code, 400, role_id)

    def test_other_roles_cannot_review(self):
        self.assertEqual(self._pending(_user('rev.tec@gmail.com', 3)).status_code, 403)
