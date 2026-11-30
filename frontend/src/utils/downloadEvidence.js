import { api, MEDIA_BASE } from '../api/client';

const KNOWN_EXT = ['.csv', '.xlsx', '.xls', '.pdf', '.docx', '.doc', '.txt'];

/** Nombre de descarga: título legible + extensión real (siempre .csv para los literales CSV). */
export function evidenceFileName(doc) {
  const base = (doc.title || 'documento')
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 150) || 'documento';

  let ext = '.csv';
  if (doc.file_type !== 'CSV') {
    const path = decodeURIComponent((doc.file_url || '').split('?')[0]);
    const m = path.match(/\.[a-z0-9]{2,5}$/i);
    if (m && KNOWN_EXT.includes(m[0].toLowerCase())) ext = m[0].toLowerCase();
  }
  return base.toLowerCase().endsWith(ext) ? base : `${base}${ext}`;
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Descarga una evidencia. Los enlaces (file_type URL) se abren en otra pestaña;
 * los archivos se bajan como blob para que el navegador respete el nombre
 * (el atributo download se ignora si los archivos vienen de otro origen).
 */
export async function downloadEvidence(doc) {
  if (doc.file_type === 'URL') {
    const res = await api.evidences.download(doc.id);
    window.open(res.data.redirect_url, '_blank', 'noopener');
    return;
  }
  const href = `${MEDIA_BASE}${doc.file_url}`;
  const name = evidenceFileName(doc);
  try {
    const resp = await fetch(href);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    let blob = await resp.blob();
    if (name.endsWith('.csv')) blob = new Blob([blob], { type: 'text/csv;charset=utf-8' });
    saveBlob(blob, name);
  } catch {
    // Si no se pudo leer como blob (p. ej. CORS), se usa el enlace directo.
    const a = document.createElement('a');
    a.href = href; a.download = name; a.target = '_blank'; a.rel = 'noopener';
    a.click();
  }
}
