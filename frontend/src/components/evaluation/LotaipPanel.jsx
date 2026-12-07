import { useMemo, useState } from 'react';
import LotaipCriteriaTable from '../LotaipCriteriaTable';
import { PACKAGE_STATUS, scoreColor, scoreInk } from './evaluationUi';
import { FilterChips } from './widgets';
import DimensionRadar from './DimensionRadar';

const OBSERVATION_KIND = [
  [/^✅/u, 'Correcto', 'var(--success)'],
  [/^⚠️?/u, 'Revisar', 'var(--warning)'],
  [/^❌/u, 'Falta', 'var(--danger)'],
  [/^📋/u, 'Detalle', 'var(--info)'],
];

function observationKind(text = '') {
  const match = OBSERVATION_KIND.find(([pattern]) => pattern.test(String(text)));
  return match ? { label: match[1], color: match[2] } : { label: 'Info', color: 'var(--primary)' };
}

const cleanObservation = (text = '') => String(text).replace(/^(✅|⚠️|⚠|❌|📋)\s*/u, '');

/* Las observaciones "Criterio: texto" repiten lo que ya muestra cada criterio; solo se listan las demás. */
function extraObservations(item) {
  const names = (item.rubrica_lotaip?.criterios || []).map((c) => String(c.criterio).toLowerCase());
  return (item.observaciones || []).filter((text) => {
    const clean = cleanObservation(text).toLowerCase();
    return !names.some((name) => clean.startsWith(`${name}:`));
  });
}

/* "[Septiembre] 1.Conjunto de datos - Numeral 1.1 (Estructura orgánica)" → "Numeral 1.1 (Estructura orgánica)". */
function documentTitle(name = '') {
  const withoutMonth = String(name).replace(/^\[[^\]]+\]\s*/, '');
  const parts = withoutMonth.split(/\s+-\s+/);
  return parts.length > 1 ? parts.slice(1).join(' - ') : withoutMonth;
}

const packageScore = (item) => item.puntaje_total ?? item.sita?.resultado_automatico?.puntaje ?? null;
const numeralOf = (literal = '') => Number(String(literal).match(/LOTAIP-(\d+)/)?.[1]);

function documentKind(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('conjunto')) return 'Conjunto de datos';
  if (lower.includes('metadato')) return 'Metadatos';
  if (lower.includes('diccionario')) return 'Diccionario';
  return 'Documento';
}

function PackageCard({ item, open, onToggle, readOnly, canReview, onValidateOne, onSaved }) {
  const status = PACKAGE_STATUS[item.estado_cumplimiento] || PACKAGE_STATUS.NO_PRESENTADO;
  const score = packageScore(item);
  const documents = item.rubrica_lotaip?.documentos_presentes?.length
    ? item.rubrica_lotaip.documentos_presentes : item.documents.map((d) => documentKind(d.documento));
  const statusLabel = item.requiere_revalidacion ? 'Histórica: revalidar'
    : item.puntaje_total == null && score != null ? 'Resultado parcial' : status.label;
  return (
    <article className={`eval-item${open ? ' open' : ''}`} style={{ '--item-color': score == null ? status.color : scoreColor(score) }}>
      <button type="button" className="eval-item-head lotaip" onClick={onToggle} aria-expanded={open}>
        <span className="eval-code">{item.literal}</span>
        <span style={{ minWidth: 0 }}>
          <span className="eval-item-title" style={{ display: 'block' }}>{item.literal_name}</span>
          <span className="eval-item-sub" style={{ display: 'block' }}>
            {documents.join(' · ')} · {[...new Set(item.documents.map((d) => d.file_type))].join(', ')} · {item.periodo}
          </span>
        </span>
        <span className="eval-hide-sm" title="SITA del literal">
          <span className="progress-bar" style={{ display: 'block' }}>
            <span className="progress-fill" style={{ display: 'block', width: `${score ?? 0}%`, background: scoreColor(score) }} />
          </span>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: scoreInk(score) }}>
            {score == null ? 'Sin nota' : `SITA ${Number(score).toFixed(2)}`}
          </span>
        </span>
        <span className="eval-status-cell eval-hide-sm"><span className={`badge ${status.badge}`}>{statusLabel}</span></span>
        <span className="eval-chevron" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg></span>
      </button>
      {open && (
        <div className="eval-item-body">
          <LotaipCriteriaTable result={item} canReview={canReview} onSaved={onSaved} />
          <div className="pkg-docs">
            <div className="pkg-docs-head">
              <span className="pkg-label">Documentos evaluados</span>
            </div>
            <ul className="pkg-doc-list">
              {item.documents.map((d) => (
                <li key={d.evidence_id}>
                  <span className="pkg-doc-kind">{documentKind(d.documento)}</span>
                  <span className="pkg-doc-name" title={d.documento}>{documentTitle(d.documento)}</span>
                  {d.file_type && <span className="pkg-doc-type">{d.file_type}</span>}
                </li>
              ))}
              {(item.rubrica_lotaip?.documentos_faltantes || []).map((name) => (
                <li key={`missing-${name}`} className="missing">
                  <span className="pkg-doc-kind">{name}</span>
                  <span className="pkg-doc-name">No se encontró en el paquete</span>
                </li>
              ))}
            </ul>
            <div className="pkg-foot">
              <span className="pkg-note">El diccionario solo explica las variables; no recibe nota propia.</span>
              {!readOnly && (
                <button type="button" className="btn btn-sm btn-primary pkg-retry" onClick={() => onValidateOne(item.evidence_id)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></svg>
                  Volver a evaluar este literal
                </button>
              )}
            </div>
          </div>

          {extraObservations(item).length > 0 && (
            <div className="pkg-obs">
              <span className="pkg-label">Otras observaciones</span>
              <ul>
                {extraObservations(item).map((text, index) => {
                  const kind = observationKind(text);
                  return (
                    <li key={index} style={{ '--obs-color': kind.color }}>
                      <span className="pkg-obs-kind">{kind.label}</span>
                      <span>{cleanObservation(text)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/* Numerales LOTAIP de cada dimensión del ITI (familias CN-xx de backend/core/services/transparency_catalog.py;
   CN-22 corresponde al numeral 22). D6 no tiene numerales nacionales: se evalúa solo con indicadores internacionales. */
const LOTAIP_DIMENSIONS = [
  { code: 'D1', name: 'Gobierno e información institucional', numerals: [1] },
  { code: 'D2', name: 'Planificación, integridad y rendición de cuentas', numerals: [10, 12, 19, 21] },
  { code: 'D3', name: 'Personal y gestión de talento humano', numerals: [2, 3, 4, 15, 23] },
  { code: 'D4', name: 'Estudiantes, oferta y servicios universitarios', numerals: [5, 22] },
  { code: 'D5', name: 'Gestión económica, financiera y contratación', numerals: [6, 7, 8, 9, 11, 13, 18] },
  { code: 'D6', name: 'Resultados académicos, investigación y vinculación', numerals: [] },
  { code: 'D7', name: 'Participación, colaboración y acceso a la información', numerals: [14, 16, 17, 24] },
  { code: 'D8', name: 'Transparencia digital, accesibilidad y datos abiertos', numerals: [20] },
];

const average = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

export default function LotaipPanel({ packages, numerals, readOnly, canReview, onValidateOne, onSaved, emptyText }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dimensionFilter, setDimensionFilter] = useState(null);
  const [openKey, setOpenKey] = useState(null);

  const byNumeral = useMemo(() => {
    const groups = {};
    packages.forEach((item) => {
      const number = numeralOf(item.literal);
      (groups[number] ||= []).push(item);
    });
    return groups;
  }, [packages]);

  // Nota de cada dimensión = promedio de la nota SITA de sus numerales con resultados.
  const dimensions = useMemo(() => {
    const known = new Map((numerals || []).map((n) => [n.number, n]));
    return LOTAIP_DIMENSIONS.map((d) => {
      const rows = d.numerals.filter((number) => known.has(number)).map((number) => {
        const items = byNumeral[number] || [];
        return { ...known.get(number), items, score: average(items.map(packageScore).filter((v) => v != null)) };
      });
      const withItems = rows.filter((r) => r.items.length);
      return { ...d, rows, published: withItems.length, score: average(withItems.map((r) => r.score).filter((v) => v != null)) };
    });
  }, [numerals, byNumeral]);

  const describe = useMemo(() => {
    const byCode = Object.fromEntries(dimensions.map((d) => [d.code, d]));
    return (d) => {
      const info = byCode[d.code];
      if (!info?.rows.length) return { meta: 'Sin numerales LOTAIP en esta dimensión', emptyLabel: 'No aplica', emptyShort: '—', emptyColor: 'var(--text-subtle)' };
      return {
        meta: `${info.published}/${info.rows.length} numerales con resultados · ${info.rows.map((r) => r.number).join(', ')}`,
        emptyLabel: 'Sin resultados', emptyShort: '—', emptyColor: 'var(--text-subtle)',
      };
    };
  }, [dimensions]);

  // Siempre hay una dimensión activa: la elegida o, por defecto, la primera con literales.
  const firstWithItems = dimensions.find((d) => d.published)?.code ?? dimensions[0].code;
  const activeCode = dimensions.some((d) => d.code === dimensionFilter) ? dimensionFilter : firstWithItems;
  const activeDimension = dimensions.find((d) => d.code === activeCode);
  const dimensionItems = useMemo(() => activeDimension.rows.flatMap((r) => r.items), [activeDimension]);

  // Los contadores de estado se refieren a la dimensión activa.
  const counts = useMemo(() => {
    const c = { all: dimensionItems.length, CUMPLE: 0, parcial: 0, NO_CUMPLE: 0, pendiente: 0 };
    dimensionItems.forEach((item) => {
      const s = item.estado_cumplimiento;
      if (s === 'CUMPLE') c.CUMPLE += 1;
      else if (s === 'CUMPLE_PARCIALMENTE' || s === 'INCOMPLETO') c.parcial += 1;
      else if (s === 'NO_CUMPLE') c.NO_CUMPLE += 1;
      else c.pendiente += 1;
    });
    return c;
  }, [dimensionItems]);

  const matches = (item) => {
    const s = item.estado_cumplimiento;
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'parcial' ? ['CUMPLE_PARCIALMENTE', 'INCOMPLETO'].includes(s)
        : statusFilter === 'pendiente' ? !['CUMPLE', 'CUMPLE_PARCIALMENTE', 'INCOMPLETO', 'NO_CUMPLE'].includes(s)
          : s === statusFilter);
    const text = `${item.literal} ${item.literal_name}`.toLowerCase();
    return matchesStatus && text.includes(query.trim().toLowerCase());
  };
  const visibleCount = dimensionItems.filter(matches).length;

  if (!packages.length) {
    return (
      <div className="card"><div className="empty-state">
        <div className="empty-icon">📄</div>
        <h4>Sin resultados nacionales</h4>
        <p>{emptyText}</p>
      </div></div>
    );
  }

  return (
    <>
      <div className="card eval-section">
        <div className="eval-section-head">
          <div>
            <div className="eval-section-title">Resultado por dimensión</div>
            <div className="eval-section-sub">Cada dimensión agrupa sus numerales LOTAIP (promedio SITA). Pulsa una dimensión del gráfico o de la lista para ver sus literales debajo.</div>
          </div>
        </div>
        <DimensionRadar dimensions={dimensions} describe={describe}
          selected={activeCode} onSelect={(code) => { setDimensionFilter(code); setOpenKey(null); }} />
      </div>

      <div className="eval-toolbar">
        <input className="form-input" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar literal o requisito…" aria-label="Buscar literal" />
        <FilterChips value={statusFilter} onChange={setStatusFilter} options={[
          { value: 'all', label: 'Todos', count: counts.all },
          { value: 'CUMPLE', label: 'Cumple', count: counts.CUMPLE, color: 'var(--success)' },
          { value: 'parcial', label: 'Parcial', count: counts.parcial, color: 'var(--warning)' },
          { value: 'NO_CUMPLE', label: 'No cumple', count: counts.NO_CUMPLE, color: 'var(--danger)' },
          { value: 'pendiente', label: 'Pendiente', count: counts.pendiente, color: 'var(--text-subtle)' },
        ]} />
      </div>

      <section key={activeDimension.code}>
        <div className="eval-group-title">
          <h3>{activeDimension.code} · {activeDimension.name}</h3>
          <span className="tag">{visibleCount} de {dimensionItems.length} literales</span>
        </div>
        {!activeDimension.rows.length && (
          <div className="card"><div className="empty-state">
            <h4>Esta dimensión no tiene numerales LOTAIP</h4>
            <p>Se evalúa solo con indicadores internacionales (pestaña Internacional).</p>
          </div></div>
        )}
        {activeDimension.rows.map((row) => {
          const visible = row.items.filter(matches);
          if (row.items.length && !visible.length) return null;
          return (
            <div key={row.number} className="eval-numeral-group">
              <div className="eval-numeral-group-head">
                <span className="eval-numeral-number">Numeral {row.number}</span>
                <span className="eval-numeral-name">{row.name}</span>
                <span className="eval-numeral-score" style={{ color: row.items.length ? scoreInk(row.score) : 'var(--text-subtle)' }}>
                  {row.items.length ? (row.score == null ? 'Sin nota' : `SITA ${row.score.toFixed(1)}`) : 'No publicado'}
                </span>
              </div>
              <div className="eval-list">
                {visible.map((item) => (
                  <PackageCard key={item.packageKey} item={item} open={openKey === item.packageKey}
                    onToggle={() => setOpenKey(openKey === item.packageKey ? null : item.packageKey)}
                    readOnly={readOnly} canReview={canReview} onValidateOne={onValidateOne} onSaved={onSaved} />
                ))}
              </div>
            </div>
          );
        })}
        {activeDimension.rows.length > 0 && !visibleCount && dimensionItems.length > 0 && (
          <div className="card"><div className="empty-state"><h4>Ningún literal de {activeDimension.code} coincide con el filtro</h4></div></div>
        )}
      </section>
    </>
  );
}
