import { useState, useEffect, useCallback } from 'react';
import DataTable from '../../components/common/DataTable';
import Modal, { ConfirmModal } from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import { ScoreCard } from '../../components/common/StatCard';
import { api } from '../../api/client';
import { getUniversityLogo } from '../../data/universityLogos';
import ErrorNotice from '../../components/common/ErrorNotice';
import { useToast } from '../../context/FeedbackContext';
import useUndoableDelete from '../../hooks/useUndoableDelete';

const normalizeUniversityType = (value = 'Pública') => String(value)
  .replaceAll('PÃºblica', 'Pública')
  .replaceAll('Publica', 'Pública');

const URL_RE = /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i;
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function validateUniversity(form, others) {
  const errors = {};
  const acronym = (form.name || '').trim();
  if (!acronym) errors.name = 'Las siglas son obligatorias.';
  else if (acronym.length > 20) errors.name = 'Usa como máximo 20 caracteres (ej.: ESPOCH).';
  else if (others.some((u) => String(u.name).trim().toLowerCase() === acronym.toLowerCase())) errors.name = 'Ya existe otra universidad con estas siglas.';
  if (!(form.full_name || '').trim()) errors.full_name = 'El nombre completo es obligatorio.';
  if (form.website && !URL_RE.test(form.website.trim())) errors.website = 'Formato inválido. Debe empezar con http:// o https:// (ej.: https://www.espoch.edu.ec).';
  if (form.dpe_entity_id && !/^\d+$/.test(String(form.dpe_entity_id))) errors.dpe_entity_id = 'El ID DPE solo admite números (ej.: 1365).';
  if (form.logo_file) {
    if (!LOGO_TYPES.includes(form.logo_file.type)) errors.logo_file = 'Formato no permitido. Usa PNG, JPG o WEBP.';
    else if (form.logo_file.size > 2 * 1024 * 1024) errors.logo_file = 'El logo no debe superar 2 MB.';
  }
  return errors;
}

const EMPTY = { name: '', full_name: '', city: '', province: '', type: 'Pública', website: '', dpe_entity_id: '', logo_file: null, logo_url: '', is_active: true };

export default function UniversitiesPage() {
  const [univs, setUnivs]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [selected, setSelected] = useState(null);
  const [modal, setModal]       = useState(false);
  const [confirm, setConfirm]   = useState({ open: false, id: null });
  const [form, setForm]         = useState(EMPTY);
  const [detailView, setDetail] = useState(null);
  const [saving, setSaving]     = useState(false);
  const [dpeHelpOpen, setDpeHelpOpen] = useState(false);
  const [initialForm, setInitialForm] = useState(EMPTY);
  const [touched, setTouched] = useState(false);
  const toast = useToast();
  const { scheduleDelete, isHidden } = useUndoableDelete();

  const fetchUnivs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.universities.list({ include_inactive: 1 });
      setUnivs(res.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUnivs(); }, [fetchUnivs]);

  const openCreate = () => { setSelected(null); setForm(EMPTY); setInitialForm(EMPTY); setTouched(false); setModal(true); };
  const openEdit   = (u)  => {
    const next = { name: u.name, full_name: u.full_name, city: u.city || '', province: u.province || '', type: normalizeUniversityType(u.type || 'Pública'), website: u.website || '', dpe_entity_id: u.dpe_entity_id || '', logo_file: null, logo_url: u.logo_url || '', is_active: u.is_active };
    setSelected(u); setForm(next); setInitialForm(next); setTouched(false); setModal(true);
  };

  const others = univs.filter((u) => u.id !== selected?.id);
  const fieldErrors = validateUniversity(form, others);
  const hasErrors = Object.keys(fieldErrors).length > 0;
  const isDirty = JSON.stringify({ ...form, logo_file: form.logo_file?.name || null }) !== JSON.stringify({ ...initialForm, logo_file: initialForm.logo_file?.name || null });
  const showError = (key) => (touched || (form[key] && form[key] !== initialForm[key])) && fieldErrors[key];

  const extractDpeId = (value = '') => {
    const match = String(value).match(/(?:entidades\/)?(\d+)/);
    return match ? match[1] : String(value).trim();
  };

  const handleSave = async () => {
    setTouched(true);
    if (hasErrors) {
      toast.warning({ title: 'Revisa el formulario', message: 'Hay campos obligatorios vacíos o con formato inválido; están marcados en rojo.' });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), full_name: form.full_name.trim(), website: (form.website || '').trim() };
      if (selected) {
        await api.universities.update(selected.id, payload);
      } else {
        await api.universities.create(payload);
      }
      setModal(false);
      toast.success({ title: selected ? 'Universidad actualizada' : 'Universidad registrada', message: `${payload.name} — ${payload.full_name} se guardó correctamente.` });
      await fetchUnivs();
    } catch (err) {
      toast.apiError(err, 'No se pudo guardar la universidad. Tus datos siguen en el formulario.');
    } finally {
      setSaving(false);
    }
  };

  // Eliminación con «Deshacer» durante 10 segundos (H3.1).
  const handleDelete = (id) => {
    const target = univs.find((u) => u.id === id);
    const name = target?.name || 'La universidad';
    scheduleDelete({
      ids: [id],
      title: 'Universidad eliminada',
      message: `${name} y sus datos asociados se eliminarán.`,
      run: () => api.universities.remove(id),
      unloadRequest: { method: 'DELETE', path: `/universities/${id}/` },
      onDone: fetchUnivs,
      errorMessage: 'No se pudo eliminar la universidad.',
      restoredMessage: `${name} y sus datos siguen disponibles.`,
    });
  };

  const columns = [
    { key: 'name', label: 'Institución', render: (v, row) => {
      const logo = getUniversityLogo(row);
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 8, background: logo ? '#fff' : `${row.color}22`, border: logo ? '1px solid var(--border)' : `1px solid ${row.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6875rem', fontWeight: 800, color: row.color, flexShrink: 0, padding: logo ? 4 : 0 }}>
            {logo ? <img src={logo} alt={`Logo ${row.full_name || row.name}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : row.logo_initials}
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text)' }}>{v}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>{row.city}{row.province ? `, ${row.province}` : ''}</div>
          </div>
        </div>
      );
    }},
    { key: 'type', label: 'Tipo', render: (v) => <Badge status={normalizeUniversityType(v)} /> },
    { key: 'transparency_score', label: 'Índice', sortable: true,
      render: (v) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ScoreCard score={v} size={44} />
        </div>
      )
    },
    { key: 'is_active', label: 'Estado', render: (v) => <Badge status={v ? 'Activo' : 'Inactivo'} /> },
    { key: 'id', label: 'Acciones', sortable: false, render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => setDetail(row)} title={`Ver detalle de ${row.name}`}>Ver</button>
        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)} title={`Editar ${row.name}`}>Editar</button>
        <button className="btn btn-danger btn-sm" onClick={() => setConfirm({ open: true, id: row.id })} title={`Eliminar ${row.name}`}>Eliminar</button>
      </div>
    )},
  ];

  return (
    <div style={{ animation: 'slideIn 0.3s ease' }}>
      <div className="page-header">
        <div className="page-header-info">
          <h1>Universidades</h1>
          <p>{loading ? 'Cargando...' : `${univs.length} instituciones registradas en el sistema`}</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={fetchUnivs} disabled={loading}>↻ Actualizar</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Agregar universidad</button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-subtle)' }}>
            <div className="spinner" style={{ width: 32, height: 32, margin: '0 auto 12px' }} />
            Cargando universidades...
          </div>
        ) : error ? (
          <ErrorNotice error={error} fallback="No se pudieron cargar las universidades." onRetry={fetchUnivs} style={{ margin: 24 }} />
        ) : univs.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-subtle)' }}>
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>🏛️</div>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>No hay universidades registradas</div>
            <div style={{ fontSize: '0.875rem' }}>Agrega la primera institución con el botón «+ Agregar universidad».</div>
          </div>
        ) : (
          <DataTable columns={columns} data={univs.filter((u) => !isHidden(u.id))} searchKeys={['name', 'full_name', 'city', 'province']} searchPlaceholder="Buscar por siglas, nombre, ciudad o provincia" emptyMessage="No hay universidades registradas" />
        )}
      </div>

      {/* Detail modal */}
      {detailView && (
        <Modal isOpen={!!detailView} onClose={() => setDetail(null)} title={`Universidad ${detailView.full_name || detailView.name}`} size="lg">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              ['Siglas', detailView.name],
              ['Nombre completo', detailView.full_name],
              ['Tipo', normalizeUniversityType(detailView.type)],
              ['Ciudad', detailView.city],
              ['Provincia', detailView.province],
              ['Sitio web', detailView.website],
              ['ID DPE', detailView.dpe_entity_id],
              ['URL DPE', detailView.transparency_url],
            ].map(([k, v]) => (
              <div key={k} style={{ background: 'var(--bg-tertiary)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
                <div style={{ fontSize: '0.6875rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{k}</div>
                <div style={{ fontWeight: 600, color: 'var(--text)' }}>{v || '-'}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 20, padding: '16px', background: 'var(--primary-subtle)', borderRadius: 'var(--radius)', border: '1px solid rgba(99,102,241,0.2)', textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Índice de Transparencia (nacional, %)</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--primary-light)', letterSpacing: '-0.04em' }}>{detailView.transparency_score ?? 0}</div>
          </div>
        </Modal>
      )}

      {/* Edit/Create modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} dirty={isDirty} busy={saving}
        title={selected ? `Editar universidad · ${selected.name}` : 'Nueva universidad'}
        footer={<><button className="btn btn-secondary" onClick={() => setModal(false)} disabled={saving}>Cancelar</button><button className="btn btn-primary" onClick={handleSave} disabled={saving || (selected && !isDirty)} title={selected && !isDirty ? 'No hay cambios por guardar' : undefined}>{saving ? 'Guardando...' : selected ? 'Guardar cambios' : 'Registrar universidad'}</button></>}
        size="lg"
      >
        <p className="form-legend">Los campos marcados con <span className="required-mark">*</span> son obligatorios.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          {[
            ['name', 'Siglas', 'text', true, 'Ej.: ESPOCH'],
            ['full_name', 'Nombre completo', 'text', true, 'Ej.: Escuela Superior Politécnica de Chimborazo'],
            ['city', 'Ciudad', 'text', false, 'Ej.: Riobamba'],
            ['province', 'Provincia', 'text', false, 'Ej.: Chimborazo'],
            ['website', 'Sitio web', 'url', false, 'https://www.institucion.edu.ec'],
          ].map(([k, l, t, req, ph]) => (
            <div className="form-group" key={k}>
              <label className="form-label" htmlFor={`univ-${k}`}>{l}{req && <span className="required-mark" aria-hidden="true">*</span>}</label>
              <input id={`univ-${k}`} className={`form-input${showError(k) ? ' is-invalid' : ''}`} type={t} value={form[k] || ''}
                placeholder={ph} required={req} aria-invalid={!!showError(k)} aria-describedby={showError(k) ? `univ-${k}-err` : undefined}
                onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} />
              {showError(k) && <div className="field-error" id={`univ-${k}-err`}>{fieldErrors[k]}</div>}
            </div>
          ))}
          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <label className="form-label" htmlFor="univ-dpe-id">ID DPE Transparencia</label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDpeHelpOpen(true)}>
                Ayuda
              </button>
            </div>
            <input
              id="univ-dpe-id"
              className={`form-input${showError('dpe_entity_id') ? ' is-invalid' : ''}`}
              type="text"
              placeholder="Ej: 1365 o https://transparencia.dpe.gob.ec/entidades/1365"
              value={form.dpe_entity_id || ''}
              onChange={e => setForm(p => ({ ...p, dpe_entity_id: extractDpeId(e.target.value) }))}
            />
            <div style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--text-subtle)', lineHeight: 1.4 }}>
              Puedes pegar el enlace completo del portal DPE; el sistema tomará solo el número.
            </div>
            {showError('dpe_entity_id') && <div className="field-error">{fieldErrors.dpe_entity_id}</div>}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="univ-logo">Logo de la universidad</label>
            <input
              id="univ-logo"
              className={`form-input${fieldErrors.logo_file ? ' is-invalid' : ''}`}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={e => {
                const file = e.target.files?.[0] || null;
                setForm(p => ({ ...p, logo_file: file }));
              }}
            />
            {(form.logo_file || form.logo_url) && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 52, height: 52, borderRadius: 8, background: '#fff', border: '1px solid var(--border)', padding: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src={form.logo_file ? URL.createObjectURL(form.logo_file) : form.logo_url} alt="Vista previa del logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                  {form.logo_file ? form.logo_file.name : 'Logo actual'}
                </span>
              </div>
            )}
            {fieldErrors.logo_file
              ? <div className="field-error">{fieldErrors.logo_file}</div>
              : <div className="field-hint">PNG, JPG o WEBP · máximo 2 MB.</div>}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="univ-type">Tipo</label>
            <select id="univ-type" className="form-input" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
              <option>Pública</option>
              <option>Particular cofinanciada</option>
              <option>Particular autofinanciada</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 24 }}>
            <input type="checkbox" id="univ-active" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} />
            <label htmlFor="univ-active" style={{ fontSize: '0.875rem', color: 'var(--text-muted)', cursor: 'pointer' }}>Universidad activa</label>
          </div>
        </div>
      </Modal>

      <Modal isOpen={dpeHelpOpen} onClose={() => setDpeHelpOpen(false)} title="Cómo encontrar el ID DPE" size="lg">
        <div style={{ display: 'grid', gap: 16, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          <p>
            El ID DPE es el número que aparece al final de la página de transparencia de cada institución en el portal de la Defensoría del Pueblo.
          </p>
          <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>Pasos</div>
            <ol style={{ margin: 0, paddingLeft: 20 }}>
              <li>Ingresa al portal de transparencia DPE.</li>
              <li>Busca la universidad o institución.</li>
              <li>Abre su ficha de transparencia.</li>
              <li>Copia el número que está después de <strong>/entidades/</strong> en la URL.</li>
            </ol>
          </div>
          <div style={{ background: 'var(--primary-subtle)', border: '1px solid rgba(99,102,241,0.24)', borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>Ejemplo</div>
            <div style={{ fontFamily: 'monospace', overflowWrap: 'anywhere', color: 'var(--text)' }}>
              https://transparencia.dpe.gob.ec/entidades/1365
            </div>
            <div style={{ marginTop: 8 }}>
              En este caso, el ID que debes ingresar es <strong style={{ color: 'var(--primary-light)' }}>1365</strong>.
            </div>
          </div>
          <a className="btn btn-primary" href="https://transparencia.dpe.gob.ec/entidades/" target="_blank" rel="noreferrer" style={{ justifySelf: 'start', textDecoration: 'none' }}>
            Abrir portal DPE
          </a>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={confirm.open} onClose={() => setConfirm({ open: false, id: null })}
        onConfirm={() => handleDelete(confirm.id)}
        title="Eliminar universidad" confirmLabel="Eliminar universidad"
        message={`¿Eliminar ${univs.find((u) => u.id === confirm.id)?.full_name || 'esta universidad'}? También se eliminarán todos sus documentos, evaluaciones y archivos asociados. Si solo quieres ocultarla, edítala y desmarca «Universidad activa».`} danger undoable
      />
    </div>
  );
}
