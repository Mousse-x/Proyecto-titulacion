"""Aplica (o deshace) una revisión manual de indicadores internacionales.

La revisión vive en un JSON versionado (docs/revision-manual/), así se aplica
igual en la base local y en el servidor:

    python manage.py aplicar_revision_internacional ../docs/revision-manual/espoch-2026-internacional.json
    python manage.py aplicar_revision_internacional <archivo> --deshacer

Cada resultado corregido queda marcado con ``origen: revision_manual`` y guarda
el resultado automático original en ``metadata.resultado_automatico``. Una nueva
evaluación internacional no sobrescribe estos resultados (ver
``_save_prepared_result``); ``--deshacer`` restaura el resultado automático.
"""
import json
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from core.cache_utils import invalidate_dashboard_cache
from core.models import (
    EvaluationPeriod, IntegratedIndicatorResult, University, UniversityEvaluationSummary,
)
from core.services.integrated_transparency import (
    ANNUAL_RESULT_MONTH, MANUAL_REVIEW_ORIGIN, _recalculate_after_annual_change,
)

FIELDS = ('status', 'score', 'source_url', 'source_title', 'source_location', 'evidence_excerpt', 'justification')


def _snapshot(result):
    return {field: (str(getattr(result, field)) if field == 'score' and result.score is not None
                    else getattr(result, field)) for field in FIELDS}


class Command(BaseCommand):
    help = 'Aplica o deshace una revisión manual de indicadores internacionales desde un JSON.'

    def add_arguments(self, parser):
        parser.add_argument('archivo')
        parser.add_argument('--deshacer', action='store_true', help='Restaura los resultados automáticos.')

    def handle(self, *args, **options):
        path = Path(options['archivo'])
        if not path.exists():
            raise CommandError(f'No existe {path}.')
        review = json.loads(path.read_text(encoding='utf-8'))
        university = University.objects.filter(acronym__iexact=review['universidad']).first()
        period = EvaluationPeriod.objects.filter(period_name=review['periodo']).first()
        if not university or not period:
            raise CommandError('No se encontró la universidad o el período del archivo.')

        with transaction.atomic():
            for item in review['correcciones']:
                result = IntegratedIndicatorResult.objects.select_for_update().filter(
                    university=university, period=period, month=ANNUAL_RESULT_MONTH,
                    indicator__code=item['indicador'],
                ).first()
                if not result:
                    raise CommandError(f"{item['indicador']}: no hay resultado automático que revisar.")
                metadata = dict(result.metadata or {})
                if options['deshacer']:
                    original = metadata.pop('resultado_automatico', None)
                    if metadata.get('origen') != MANUAL_REVIEW_ORIGIN or not original:
                        self.stdout.write(f"{item['indicador']}: sin revisión manual, se omite.")
                        continue
                    for field, value in original.items():
                        setattr(result, field, Decimal(value) if field == 'score' and value is not None else value)
                    for key in ('origen', 'revision_manual', 'reevaluacion_automatica'):
                        metadata.pop(key, None)
                else:
                    if metadata.get('origen') != MANUAL_REVIEW_ORIGIN:
                        metadata['resultado_automatico'] = _snapshot(result)
                    metadata['origen'] = MANUAL_REVIEW_ORIGIN
                    metadata['revision_manual'] = {
                        'archivo': path.name, 'fecha': review.get('fecha_revision'),
                        'aplicada': timezone.now().isoformat(),
                    }
                    result.status = IntegratedIndicatorResult.Status(item['estado'])
                    result.score = None if item['puntaje'] is None else Decimal(str(item['puntaje']))
                    result.source_url = item['fuente_url']
                    result.source_title = item['fuente_titulo']
                    result.source_location = item['ubicacion']
                    result.evidence_excerpt = item['cita']
                    result.justification = item['justificacion']
                result.metadata = metadata
                result.save()
                self.stdout.write(f"{item['indicador']}: {result.status} ({result.score}).")

        UniversityEvaluationSummary.objects.filter(university=university, period=period).delete()
        index = _recalculate_after_annual_change(university.id, period.id, ANNUAL_RESULT_MONTH)
        invalidate_dashboard_cache()
        self.stdout.write(self.style.SUCCESS(
            f'{university.acronym} · {period.period_name}: ITI anual {index.index_percent if index else None}.'
        ))
