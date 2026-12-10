"""Cuentas de los evaluadores expertos de la evaluación heurística (EXP1–EXP6).

Cada evaluador recibe dos cuentas: Administrador Universitario y Auditor. Estas
cuentas, y las de TWO_FACTOR_EXEMPT_EMAILS, inician sesión sin código 2FA para que
la inspección remota no dependa del correo. La exención se apaga con
EVALUATOR_ACCOUNTS_SKIP_2FA=False al terminar la evaluación.
"""
from django.conf import settings

EVALUATOR_COUNT = 6
EVALUATOR_DOMAIN = 'sistransp.app'
ADMIN_UNI_ROLE_ID = 2
AUDITOR_ROLE_ID = 4

# (sufijo del correo, rol, etiqueta para el correo a los evaluadores)
PROFILES = (
    ('admin', ADMIN_UNI_ROLE_ID, 'Administrador Universitario'),
    ('auditor', AUDITOR_ROLE_ID, 'Auditor'),
)


def evaluator_email(number, profile):
    return f'exp{number}.{profile}@{EVALUATOR_DOMAIN}'


def evaluator_emails():
    return {
        evaluator_email(number, profile)
        for number in range(1, EVALUATOR_COUNT + 1)
        for profile, _, _ in PROFILES
    }


def skips_two_factor(email):
    """True si el correo (ya normalizado) inicia sesión sin 2FA."""
    if email in getattr(settings, 'TWO_FACTOR_EXEMPT_EMAILS', ()):
        return True
    return bool(getattr(settings, 'EVALUATOR_ACCOUNTS_SKIP_2FA', False)) and email in evaluator_emails()
