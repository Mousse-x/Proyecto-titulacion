import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConfirm, useToast } from '../../context/FeedbackContext';
import ErrorNotice from '../../components/common/ErrorNotice';
import DataTable from '../../components/common/DataTable';
import Modal, { ConfirmModal } from '../../components/common/Modal';
import useUndoableDelete from '../../hooks/useUndoableDelete';
import '../../components/evaluation/evaluation.css';
import Badge from '../../components/common/Badge';
import { api, MEDIA_BASE } from '../../api/client';

/* Orden de las pestañas: indicadores del índice por dimensión y, al final, los documentos base LOTAIP. */
const TYPES = {
  NACIONAL: { label: 'Nacional', tab: 'Nacionales', desc: 'Exigidos por la LOTAIP', classification: 'NACIONAL', color: 'var(--primary)' },
  MIXTO: { label: 'Mixto', tab: 'Mixtos', desc: 'LOTAIP + requisito internacional', classification: 'MIXTO', color: 'var(--warning)' },
  COMPLEMENTARIO: { label: 'Complementario', tab: 'Complementarios', desc: 'Solo estándares internacionales', classification: 'INTERNACIONAL', color: 'var(--success)' },
  LOTAIP: { label: 'LOTAIP', tab: 'Documentos LOTAIP', desc: 'Documentos base con su plantilla', classification: null, color: 'var(--text-subtle)' },
};

const TAB_HINT = {
  NACIONAL: 'Indicadores que exige la LOTAIP (art. 19) dentro del índice. Agrupados por dimensión. Son fijos por ley: no se crean ni eliminan aquí.',
  LOTAIP: 'Documentos que exige la LOTAIP. Cada uno puede tener una plantilla base para validar lo que suben las universidades.',
  MIXTO: 'Parten de la LOTAIP y se completan con un requisito internacional. Agrupados por dimensión.',
  COMPLEMENTARIO: 'Estándares internacionales que no exige la LOTAIP. Agrupados por dimensión.',
};

const EMPTY = { type: 'MIXTO', code: '', name: '', dimension_id: '', weight: 0, is_active: true };
const typeFromClassification = (value) => {
  if (value === 'NACIONAL') return 'NACIONAL';
  return value === 'MIXTO' ? 'MIXTO' : 'COMPLEMENTARIO';
};
const templateHref = (url) => url?.startsWith('http') ? url : `${MEDIA_BASE}${url || ''}`;
const codeStyle = { fontFamily: 'monospace', background: 'var(--bg-tertiary)', padding: '3px 8px', borderRadius: 5, fontSize: '0.8125rem', color: 'var(--primary)' };

export default function IndicatorsCatalogPage({ readOnly = false }) {
  const [indicators, setIndicators] = useState([]);
  const [dimensions, setDimensions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('NACIONAL');
  const [query, setQuery] = useState('');
  const [openDims, setOpenDims] = useState({});
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, indicator: null });
  const [templateIndicator, setTemplateIndicator] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [templateUploading, setTemplateUploading] = useState(false);
  const fileRef = useRef(null);

  const fetchIndicators = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lotaipResponse, integratedResponse] = await Promise.all([
        api.indicators.list(),
        api.transparencyModel.get(),
      ]);
      const modelDimensions = integratedResponse.data?.dimensions || [];
      const lotaipRows = (lotaipResponse.data || []).map((indicator) => ({
        ...indicator,
        backend_id: indicator.id,
        id: `lotaip-${indicator.id}`,
        source: 'lotaip',
        type: 'LOTAIP',
      }));
      const integratedRows = modelDimensions.flatMap((dimension) =>
        (dimension.indicators || [])
          .map((indicator) => ({
            ...indicator,
            backend_id: indicator.id,
            id: `integrated-${indicator.id}`,
            source: 'integrated',
            type: typeFromClassification(indicator.classification),
            name: indicator.statement,
            dimension_id: dimension.id,
          })),
      );
      setDimensions(modelDimensions);
      setIndicators([...lotaipRows, ...integratedRows]);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchIndicators(); }, [fetchIndicators]);

  const toast = useToast();
  const confirmAction = useConfirm();
  const { scheduleDelete, isHidden } = useUndoableDelete();
  const visibleIndicators = useMemo(() => indicators.filter((indicator) => !isHidden(indicator.id)), [indicators, isHidden]);

  const counts = useMemo(() => Object.keys(TYPES).reduce((result, type) => ({
    ...result,
    [type]: visibleIndicators.filter((indicator) => indicator.type === type).length,
  }), {}), [visibleIndicators]);

  const lotaipRows = useMemo(() => visibleIndicators.filter((indicator) => indicator.type === 'LOTAIP'), [visibleIndicators]);
  const withTemplate = lotaipRows.filter((indicator) => indicator.template_url).length;

  /* Mixtos y complementarios agrupados por dimensión, filtrados por el texto de búsqueda. */
  const groups = useMemo(() => {
    if (tab === 'LOTAIP') return [];
    const term = query.trim().toLowerCase();
    return dimensions.map((dimension) => ({
      dimension,
      items: visibleIndicators.filter((indicator) => indicator.type === tab
        && indicator.dimension_id === dimension.id
        && (!term || `${indicator.code} ${indicator.name}`.toLowerCase().includes(term))),
    })).filter((group) => group.items.length > 0);
  }, [dimensions, visibleIndicators, query, tab]);

  const changeTab = (next) => {
    setTab(next);
    setQuery('');
  };

  const openCreate = () => {
    setForm({ ...EMPTY, type: tab, dimension_id: dimensions[0]?.id ? String(dimensions[0].id) : '' });
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      toast.warning({ title: 'Revisa el formulario', message: 'El código y el nombre del indicador son obligatorios.' });
      return;
    }
    if (form.type !== 'LOTAIP' && !form.dimension_id) {
      toast.warning({ title: 'Revisa el formulario', message: 'Selecciona la dimensión (D1–D8) a la que pertenece el indicador.' });
      return;
    }
    setSaving(true);
    try {
      if (form.type === 'LOTAIP') {
        await api.indicators.create({
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          description: '',
          weight: 0,
          is_active: form.is_active,
        });
      } else {
        await api.transparencyModel.createIndicator({
          code: form.code.trim().toUpperCase(),
          statement: form.name.trim(),
          classification: TYPES[form.type].classification,
          dimension_id: Number(form.dimension_id),
          weight: Number(form.weight || 0),
          is_active: form.is_active,
        });
      }
      setModal(false);
      setTab(form.type);
      toast.success({ title: 'Indicador guardado', message: `${form.code.trim().toUpperCase()} se registró correctamente.` });
      await fetchIndicators();
    } catch (err) {
      toast.apiError(err, 'No se pudo guardar el indicador. Tus datos siguen en el formulario.');
    } finally {
      setSaving(false);
    }
  };

  // Eliminación con «Deshacer» durante 10 segundos (H3.1).
  const handleDelete = () => {
    const indicator = confirm.indicator;
    if (!indicator) return;
    const isLotaip = indicator.source === 'lotaip';
    const path = isLotaip
      ? `/indicators/${indicator.backend_id}/`
      : `/transparency-model/indicators/${indicator.backend_id}/`;
    scheduleDelete({
      ids: [indicator.id],
      title: 'Indicador eliminado',
      message: indicator.code,
      run: () => (isLotaip
        ? api.indicators.remove(indicator.backend_id)
        : api.transparencyModel.deleteIndicator(indicator.backend_id)),
      unloadRequest: { method: 'DELETE', path },
      onDone: fetchIndicators,
      errorMessage: 'No se pudo eliminar el indicador.',
      restoredMessage: `El indicador ${indicator.code} sigue disponible.`,
    });
  };

  const handleTemplateUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !templateIndicator) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'xlsx', 'xls', 'docx', 'doc', 'csv'].includes(ext)) {
      toast.error({ title: 'Formato no permitido', message: 'La plantilla debe ser PDF, XLSX, XLS, DOCX, DOC o CSV.' });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error({ title: 'Archivo demasiado grande', message: 'La plantilla no debe superar 50 MB.' });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    const payload = new FormData();
    payload.append('file', file);
    setTemplateUploading(true);
    try {
      const response = await api.indicators.uploadTemplate(templateIndicator.backend_id, payload);
      setTemplateIndicator((current) => ({
        ...current,
        template_url: response.data.url,
        template_name: response.data.name,
      }));
      toast.success({ title: 'Plantilla cargada', message: file.name });
      await fetchIndicators();
    } catch (err) {
      toast.apiError(err, 'No se pudo subir la plantilla LOTAIP.');
    } finally {
      setTemplateUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleTemplateDelete = async () => {
    if (!templateIndicator) return;
    const ok = await confirmAction({
      title: 'Eliminar plantilla',
      message: `¿Eliminar la plantilla base de ${templateIndicator.code || ''}? Podrás subir otra en cualquier momento.`,
      confirmLabel: 'Eliminar plantilla',
      danger: true,
    });
    if (!ok) return;
    setTemplateUploading(true);
    try {
      await api.indicators.deleteTemplate(templateIndicator.backend_id);
      setTemplateIndicator((current) => ({ ...current, template_url: null, template_name: null }));
      toast.success({ title: 'Plantilla eliminada' });
      await fetchIndicators();
    } catch (err) {
      toast.apiError(err, 'No se pudo eliminar la plantilla LOTAIP.');
    } finally {
      setTemplateUploading(false);
    }
  };

  const lotaipColumns = [
    { key: 'code', label: 'Código', render: (value) => <span style={codeStyle}>{value}</span> },
    {
      key: 'name', label: 'Documento',
      render: (value) => <div style={{ minWidth: 260, maxWidth: 620, fontWeight: 650, color: 'var(--text)', fontSize: '0.875rem', lineHeight: 1.4 }}>{value}</div>,
    },
    {
      key: 'template_url', label: 'Plantilla base',
      render: (value, row) => (
        readOnly && !value ? (
          <span className="ind-template missing" style={{ cursor: 'default' }}><span className="ind-template-dot" aria-hidden="true" />Sin plantilla</span>
        ) : (
          <button type="button" className={`ind-template ${value ? 'ok' : 'missing'}`} onClick={() => setTemplateIndicator(row)}
            title={readOnly ? 'Ver o descargar la plantilla' : value ? 'Ver, descargar o reemplazar la plantilla' : 'Subir la plantilla base'}>
            <span className="ind-template-dot" aria-hidden="true" />
            {value ? (row.template_name || 'Disponible') : 'Sin plantilla · Subir'}
          </button>
        )
      ),
    },
    { key: 'is_active', label: 'Estado', render: (value) => <Badge status={value ? 'Activo' : 'Inactivo'} /> },
    ...(readOnly ? [] : [{
      key: 'id', label: 'Acciones', sortable: false,
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-danger btn-sm" title={`Eliminar ${row.code}`} onClick={() => setConfirm({ open: true, indicator: row })}>Eliminar</button>
        </div>
      ),
    }]),
  ];

  const total = indicators.length;

  return (
    <div style={{ animation: 'slideIn 0.3s ease' }}>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Indicadores de transparencia</h1>
          <p>{loading ? 'Cargando...' : `${total} indicadores en total`}</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={fetchIndicators} disabled={loading}>Actualizar</button>
          {!readOnly && tab !== 'NACIONAL' && <button className="btn btn-primary" onClick={openCreate}>+ Nuevo {tab === 'LOTAIP' ? 'documento' : 'indicador'}</button>}
        </div>
      </div>

      {/* Mismas viñetas con contador que los filtros de la evaluación (H4.1). */}
      <div className="eval-chips ind-chips" role="tablist" aria-label="Tipo de indicador">
        {Object.entries(TYPES).map(([key, config]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} title={config.desc}
            className={`eval-chip${tab === key ? ' active' : ''}`} onClick={() => changeTab(key)}>
            <span className="eval-chip-dot" style={{ background: config.color }} />
            {config.tab}
            <span className="eval-chip-count">{counts[key] || 0}</span>
          </button>
        ))}
      </div>
      <p className="ind-hint">{TAB_HINT[tab]}</p>

      {loading ? (
        <div className="card"><div style={{ padding: 48, textAlign: 'center', color: 'var(--text-subtle)' }}><div className="spinner" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />Cargando indicadores...</div></div>
      ) : error ? (
        <div className="card"><ErrorNotice error={error} fallback="No se pudieron cargar los indicadores." onRetry={fetchIndicators} style={{ margin: 24 }} /></div>
      ) : tab === 'LOTAIP' ? (
        <div className="card">
          <div className={`ind-template-summary${withTemplate === lotaipRows.length ? ' complete' : ''}`}>
            <span className="ind-template-dot" aria-hidden="true" />
            <strong>{withTemplate}/{lotaipRows.length}</strong> con plantilla base
          </div>
          {lotaipRows.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><h4>No hay documentos LOTAIP</h4><p>Agrega el primero con «+ Nuevo documento».</p></div>
          ) : (
            <DataTable columns={lotaipColumns} data={lotaipRows} searchKeys={['code', 'name']} />
          )}
        </div>
      ) : (
        <>
          <div className="search-bar" style={{ marginBottom: 14 }}>
            <input className="form-input" style={{ maxWidth: 360 }} value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por código o enunciado…" aria-label="Buscar indicador" />
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>
              {groups.reduce((sum, group) => sum + group.items.length, 0)} indicadores en {groups.length} dimensiones
            </span>
          </div>
          {groups.length === 0 ? (
            <div className="card"><div className="empty-state"><div className="empty-icon">🔎</div><h4>Sin resultados</h4><p>{query ? 'Prueba con otro código o palabra.' : 'No hay indicadores de este tipo.'}</p></div></div>
          ) : (
            <div className="ind-dims">
              {groups.map(({ dimension, items }) => {
                const open = query ? true : (openDims[dimension.id] ?? false);
                return (
                  <section key={dimension.id} className={`ind-dim${open ? ' open' : ''}`}>
                    <button type="button" className="ind-dim-head" aria-expanded={open}
                      onClick={() => setOpenDims((current) => ({ ...current, [dimension.id]: !open }))}>
                      <span className="ind-dim-code">{dimension.code}</span>
                      <span className="ind-dim-name">{dimension.name}</span>
                      <span className="ind-dim-count">{items.length} indicador{items.length > 1 ? 'es' : ''}</span>
                      <svg className="ind-dim-chevron" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                        strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                    </button>
                    {open && (
                      <ul className="ind-list">
                        {items.map((indicator) => (
                          <li key={indicator.id} className="ind-row">
                            <span style={codeStyle}>{indicator.code}</span>
                            <div className="ind-row-main">
                              <div className="ind-row-text">{indicator.name}</div>
                              {indicator.family_name && <div className="ind-row-meta">{indicator.family_code} · {indicator.family_name}</div>}
                            </div>
                            <Badge status={indicator.is_active ? 'Activo' : 'Inactivo'} />
                            {!readOnly && indicator.type !== 'NACIONAL' && <button className="btn btn-danger btn-sm" title={`Eliminar ${indicator.code}`}
                              onClick={() => setConfirm({ open: true, indicator })}>Eliminar</button>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={modal}
        onClose={() => setModal(false)}
        dirty={!!(form.code.trim() || form.name.trim())}
        busy={saving}
        title={form.type === 'LOTAIP' ? 'Nuevo documento LOTAIP' : 'Nuevo indicador'}
        footer={<><button className="btn btn-secondary" onClick={() => setModal(false)} disabled={saving}>Cancelar</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button></>}
        size="lg"
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Tipo *</label>
            <select className="form-input" value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value, weight: 0 }))}>
              {Object.entries(TYPES).filter(([value]) => value !== 'NACIONAL').map(([value, config]) => <option key={value} value={value}>{config.tab}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Código *</label>
            <input className="form-input" value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} placeholder={form.type === 'LOTAIP' ? 'Ej: LOTAIP-25' : 'Ej: CI-59'} />
          </div>
          {form.type !== 'LOTAIP' && (
            <>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Dimensión *</label>
                <select className="form-input" value={form.dimension_id} onChange={(event) => setForm((current) => ({ ...current, dimension_id: event.target.value }))}>
                  <option value="">Selecciona una dimensión</option>
                  {dimensions.map((dimension) => <option key={dimension.id} value={dimension.id}>{dimension.code} · {dimension.name}</option>)}
                </select>
              </div>
            </>
          )}
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">{form.type === 'LOTAIP' ? 'Nombre del documento *' : 'Enunciado del indicador *'}</label>
            <textarea className="form-input" rows={4} value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, gridColumn: '1 / -1' }}>
            <input type="checkbox" id="indicator-active" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} />
            <label htmlFor="indicator-active" style={{ color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.875rem' }}>Activo</label>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!templateIndicator}
        onClose={() => !templateUploading && setTemplateIndicator(null)}
        title={`Plantilla LOTAIP · ${templateIndicator?.code || ''}`}
        footer={<button className="btn btn-secondary" onClick={() => setTemplateIndicator(null)} disabled={templateUploading}>Cerrar</button>}
      >
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.55 }}>
          Esta plantilla sirve como documento base para validar la estructura de las evidencias asociadas.
        </p>
        {templateIndicator?.template_url ? (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 9, border: '1px solid var(--border)', background: 'var(--bg-tertiary)' }}>
              <span style={{ fontSize: '1.5rem' }}>📊</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {templateIndicator.template_name || 'Plantilla base'}
                </div>
                <div style={{ marginTop: 3, color: 'var(--success)', fontSize: '0.75rem' }}>Plantilla disponible</div>
              </div>
              <a className="btn btn-secondary btn-sm" href={templateHref(templateIndicator.template_url)} target="_blank" rel="noopener noreferrer">Descargar</a>
            </div>
            {!readOnly && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => fileRef.current?.click()} disabled={templateUploading}>
                {templateUploading ? 'Subiendo...' : 'Reemplazar plantilla'}
              </button>
              <button className="btn btn-danger" onClick={handleTemplateDelete} disabled={templateUploading}>Eliminar plantilla</button>
            </div>}
          </div>
        ) : (
          <div style={{ padding: 22, borderRadius: 9, border: '1px dashed var(--border)', background: 'var(--bg-tertiary)', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>📄</div>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Sin plantilla base</div>
            <p style={{ margin: '0 0 16px', color: 'var(--text-subtle)', fontSize: '0.8rem' }}>Sube un archivo XLSX, XLS o CSV para este documento.</p>
            <button className="btn btn-primary" onClick={() => fileRef.current?.click()} disabled={templateUploading}>
              {templateUploading ? 'Subiendo...' : 'Subir plantilla'}
            </button>
          </div>
        )}
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleTemplateUpload} style={{ display: 'none' }} />
      </Modal>

      <ConfirmModal
        isOpen={confirm.open}
        onClose={() => setConfirm({ open: false, indicator: null })}
        onConfirm={handleDelete}
        title="Eliminar indicador"
        message={confirm.indicator?.source === 'integrated'
          ? `¿Eliminar ${confirm.indicator?.code}? También se eliminarán sus resultados de evaluación asociados.`
          : `¿Eliminar ${confirm.indicator?.code}?`}
        danger
        undoable
      />
    </div>
  );
}
