"""Revisión manual de indicadores internacionales: aplicar, proteger y deshacer."""
import json
import tempfile
from datetime import date
from decimal import Decimal
from io import StringIO
from pathlib import Path

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone

from ..models import EvaluationPeriod, IntegratedIndicator, IntegratedIndicatorResult, University
from ..services.integrated_transparency import (
    ANNUAL_RESULT_MONTH, MANUAL_REVIEW_ORIGIN, _save_prepared_result,
)


class ManualInternationalReviewTests(TestCase):
    def setUp(self):
        now = timezone.now()
        self.university = University.objects.create(
            name='Universidad revisada', acronym='REV-U', province='Chimborazo', city='Riobamba',
            website_url='https://example.edu.ec', transparency_url='https://example.edu.ec/t',
            institution_type='Pública', is_active=True, created_at=now, updated_at=now,
        )
        self.period = EvaluationPeriod.objects.create(
            period_name='Revisión 2026', year=2026, month=3, start_date=date(2026, 3, 1),
            end_date=date(2026, 3, 31), status='OPEN', created_at=now,
        )
        self.indicator = IntegratedIndicator.objects.get(code='IND-03')
        IntegratedIndicatorResult.objects.create(
            university=self.university, period=self.period, month=ANNUAL_RESULT_MONTH,
            indicator=self.indicator, score=Decimal('0.5'), status='PARCIAL',
            justification='Juicio automático', metadata={'evaluation_mode': 'batch'},
        )
        self.tmp = tempfile.TemporaryDirectory()
        self.file = Path(self.tmp.name) / 'revision.json'
        self.file.write_text(json.dumps({
            'universidad': 'REV-U', 'periodo': 'Revisión 2026', 'fecha_revision': '2026-12-07',
            'correcciones': [{
                'indicador': 'IND-03', 'estado': 'CUMPLE', 'puntaje': 1,
                'fuente_url': 'https://example.edu.ec/autoridades', 'fuente_titulo': 'Autoridades',
                'ubicacion': 'Rectorado', 'cita': 'ext. 1302', 'justificacion': 'Revisión manual',
            }],
        }), encoding='utf-8')

    def tearDown(self):
        self.tmp.cleanup()

    def _result(self):
        return IntegratedIndicatorResult.objects.get(
            university=self.university, period=self.period, month=ANNUAL_RESULT_MONTH, indicator=self.indicator)

    def test_apply_keeps_automatic_result_and_survives_reevaluation(self):
        call_command('aplicar_revision_internacional', str(self.file), stdout=StringIO())
        result = self._result()
        self.assertEqual((result.status, result.score), ('CUMPLE', Decimal('1.0000')))
        self.assertEqual(result.metadata['origen'], MANUAL_REVIEW_ORIGIN)
        self.assertEqual(result.metadata['resultado_automatico']['status'], 'PARCIAL')

        prepared = {'indicator': self.indicator, 'metadata': {}, 'query': 'q', 'documents': []}
        _save_prepared_result(self.university, self.period.id, ANNUAL_RESULT_MONTH, prepared)
        result = self._result()
        self.assertEqual(result.status, 'CUMPLE')  # la reevaluación no pisa la revisión
        self.assertIn('reevaluacion_automatica', result.metadata)

    def test_undo_restores_automatic_result(self):
        call_command('aplicar_revision_internacional', str(self.file), stdout=StringIO())
        call_command('aplicar_revision_internacional', str(self.file), deshacer=True, stdout=StringIO())
        result = self._result()
        self.assertEqual((result.status, result.score, result.justification),
                         ('PARCIAL', Decimal('0.5000'), 'Juicio automático'))
        self.assertNotIn('origen', result.metadata)
