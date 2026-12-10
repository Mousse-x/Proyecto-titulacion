"""Crea las cuentas de los evaluadores de usabilidad (EXP1–EXP6).

Cada evaluador recibe una cuenta de Administrador Universitario y otra de Auditor,
con clave aleatoria. Las claves se guardan en un archivo de texto (no en la base de
datos ni en la consola) para copiarlas en el correo de cada evaluador.

    python manage.py crear_evaluadores --universidad UTI-TEST
    python manage.py crear_evaluadores --universidad UTI-TEST --plantilla '<plantilla>'
    python manage.py crear_evaluadores --universidad UTI-TEST --evaluador 6   # solo EXP6
    python manage.py crear_evaluadores --desactivar      # al terminar la evaluación

--plantilla fija claves recordables a partir de un patrón con {n} (número de
evaluador) y {perfil} (admin/auditor). El patrón se escribe solo en el servidor,
nunca en el repositorio; desactive las cuentas al terminar la evaluación.
--evaluador N crea o restablece solo las dos cuentas de EXPN; las demás no cambian.
"""
import os
import secrets
import string
from pathlib import Path

from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from core.encryption import encrypt_email, hash_email
from core.evaluator_accounts import EVALUATOR_COUNT, PROFILES, evaluator_email, evaluator_emails
from core.models import AppUser, Role, University
from core.sanitizers import validate_password

# Sin caracteres que se confunden al copiar a mano (0/O, 1/l/I).
_LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'
_DIGITS = '23456789'
_SYMBOLS = '#$%*-+=!'


def generate_password(length=14):
    while True:
        chars = [secrets.choice(_LETTERS + _DIGITS) for _ in range(length - 2)]
        chars += [secrets.choice(_SYMBOLS), secrets.choice(_DIGITS)]
        secrets.SystemRandom().shuffle(chars)
        password = ''.join(chars)
        try:
            return validate_password(password)
        except ValueError:
            continue  # faltó mayúscula o minúscula: se genera otra


class Command(BaseCommand):
    help = 'Crea (o restablece) las cuentas de los evaluadores EXP1–EXP6 (o solo una con --evaluador), o las desactiva.'

    def add_arguments(self, parser):
        parser.add_argument('--universidad', help='Sigla de la universidad asignada a las cuentas de Administrador Universitario.')
        parser.add_argument('--salida', default='evaluadores_credenciales.txt',
                            help='Archivo donde se escriben usuarios y claves (por defecto en la carpeta actual).')
        parser.add_argument('--plantilla',
                            help='Patrón de clave con {n} y {perfil} en lugar de claves aleatorias.')
        parser.add_argument('--evaluador', type=int,
                            help=f'Número de evaluador (1–{EVALUATOR_COUNT}) para crear o restablecer solo sus cuentas.')
        parser.add_argument('--desactivar', action='store_true',
                            help='Desactiva las cuentas de evaluadores al terminar la evaluación.')

    def handle(self, *args, **options):
        if options['desactivar']:
            hashes = [hash_email(e) for e in evaluator_emails()]
            count = AppUser.objects.filter(email_hash__in=hashes).update(
                is_active=False, session_id=None, updated_at=timezone.now(),
            )
            self.stdout.write(self.style.SUCCESS(f'{count} cuentas de evaluadores desactivadas.'))
            return

        numbers = range(1, EVALUATOR_COUNT + 1)
        if options['evaluador'] is not None:
            if options['evaluador'] not in numbers:
                raise CommandError(f'--evaluador debe estar entre 1 y {EVALUATOR_COUNT}.')
            numbers = [options['evaluador']]

        university = None
        if options['universidad']:
            university = University.objects.filter(acronym__iexact=options['universidad']).first()
            if not university:
                raise CommandError(f"No existe la universidad con sigla {options['universidad']}.")
        roles = {}
        for _, role_id, _ in PROFILES:
            try:
                roles[role_id] = Role.objects.get(id=role_id)
            except Role.DoesNotExist:
                raise CommandError(f'No existe el rol con id={role_id} en core.roles.')

        now = timezone.now()
        lines = [
            'CREDENCIALES DE EVALUADORES – SisTransp',
            f'Generadas: {timezone.localtime(now):%Y-%m-%d %H:%M}',
            'Envíe a cada evaluador SOLO su bloque. Borre este archivo al terminar.',
            '',
        ]
        created = updated = 0
        for number in numbers:
            lines.append(f'===== EXP{number} =====')
            for profile, role_id, label in PROFILES:
                email = evaluator_email(number, profile)
                password = (validate_password(options['plantilla'].format(n=number, perfil=profile))
                            if options['plantilla'] else generate_password())
                user = AppUser.objects.filter(email_hash=hash_email(email)).first()
                assigned = university if role_id != 4 else None
                if user:
                    user.role = roles[role_id]
                    user.university = assigned
                    user.password_hash = make_password(password)
                    user.is_active = True
                    user.is_locked = False
                    user.failed_login_attempts = 0
                    user.updated_at = now
                    user.save()
                    updated += 1
                else:
                    AppUser.objects.create(
                        role=roles[role_id], university=assigned,
                        full_name=f'Evaluador EXP{number} {label}',
                        email=encrypt_email(email), email_hash=hash_email(email),
                        password_hash=make_password(password),
                        is_active=True, created_at=now, updated_at=now,
                    )
                    created += 1
                lines += [f'Perfil {label}', f'  Usuario: {email}', f'  Clave:   {password}']
            lines.append('')

        path = Path(options['salida']).resolve()
        path.write_text('\n'.join(lines), encoding='utf-8')
        try:
            os.chmod(path, 0o600)  # solo el propietario puede leerlo (Linux)
        except OSError:
            pass
        self.stdout.write(self.style.SUCCESS(
            f'{created} cuentas creadas y {updated} restablecidas. Credenciales en: {path}'
        ))
        if university is None:
            self.stdout.write(self.style.WARNING(
                'Las cuentas de Administrador Universitario no tienen universidad asignada (use --universidad).'
            ))
