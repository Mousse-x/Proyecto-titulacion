import { describe, expect, it, vi } from 'vitest';

vi.mock('../api/client', () => ({ api: {}, MEDIA_BASE: '' }));
const { evidenceFileName } = await import('./downloadEvidence');

describe('evidenceFileName', () => {
  it('los literales CSV siempre terminan en .csv', () => {
    expect(evidenceFileName({
      title: '[Marzo] Diccionario - Numeral 4 (Licencias)',
      file_type: 'CSV',
      file_url: '/media/evidences/10/2025/03/LOTAIP-4/3. Diccionario_Numeral_4. diccionario',
    })).toBe('[Marzo] Diccionario - Numeral 4 (Licencias).csv');
  });

  it('limpia caracteres no válidos en Windows', () => {
    expect(evidenceFileName({ title: 'a/b: c?', file_type: 'CSV' })).toBe('a_b_ c_.csv');
  });

  it('otros archivos conservan su extensión real', () => {
    expect(evidenceFileName({
      title: 'Estructura orgánica', file_type: 'XLSX',
      file_url: '/media/evidences/6/2/1-1-estructura-organica.xlsx',
    })).toBe('Estructura orgánica.xlsx');
  });
});
