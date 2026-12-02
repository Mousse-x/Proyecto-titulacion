import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE } from '../api/client';
import { useToast } from '../context/FeedbackContext';

/*
 * Eliminación con «Deshacer» (H3.1, control y libertad del usuario).
 *
 * Al eliminar, los elementos se ocultan de inmediato y aparece un aviso con el
 * botón «Deshacer» durante UNDO_WINDOW_MS. Si el usuario no lo pulsa, se envía
 * la petición de borrado definitivo al servidor. Si sale de la página o la
 * cierra antes de que termine el plazo, el borrado se envía en ese momento
 * (con keepalive, para que la petición sobreviva al cierre de la pestaña).
 */
export const UNDO_WINDOW_MS = 10000;

function sendOnUnload({ method = 'DELETE', path, body }) {
  const token = sessionStorage.getItem('auth_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      keepalive: true,
    });
  } catch {
    // Sin conexión: el elemento simplemente no se borra.
  }
}

export default function useUndoableDelete() {
  const toast = useToast();
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const pending = useRef(new Map());
  const mounted = useRef(true);
  const seq = useRef(0);

  const setHidden = useCallback((ids, hidden) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (hidden ? next.add(id) : next.delete(id)));
      return next;
    });
  }, []);

  const commit = useCallback(async (key) => {
    const entry = pending.current.get(key);
    if (!entry) return;
    pending.current.delete(key);
    clearTimeout(entry.timer);
    try {
      await entry.run();
      if (mounted.current) await entry.onDone?.();
    } catch (err) {
      if (!mounted.current) return;
      toast.apiError(err, entry.errorMessage);
    } finally {
      if (mounted.current) setHidden(entry.ids, false);
    }
  }, [setHidden, toast]);

  /**
   * Programa un borrado que se puede deshacer.
   * @param {object} o
   * @param {Array}  o.ids           Identificadores a ocultar mientras dura el plazo.
   * @param {string} o.title         Título del aviso («Documento eliminado»).
   * @param {string} o.message       Detalle del aviso.
   * @param {Function} o.run         Ejecuta el borrado real (devuelve una promesa).
   * @param {object} o.unloadRequest {method, path, body} para enviar si se cierra la página.
   * @param {Function} [o.onDone]    Se llama tras borrar (p. ej. recargar la lista).
   * @param {string} [o.errorMessage]
   * @param {string} [o.restoredMessage] Texto del aviso al deshacer.
   */
  const scheduleDelete = useCallback(({
    ids, title, message, run, unloadRequest, onDone, errorMessage,
    restoredMessage = 'Lo eliminado vuelve a estar disponible.',
  }) => {
    const key = ++seq.current;
    setHidden(ids, true);
    const toastId = toast.success({
      title,
      message,
      duration: UNDO_WINDOW_MS,
      countdown: true,
      action: {
        label: 'Deshacer',
        onClick: () => {
          const entry = pending.current.get(key);
          if (!entry) return;
          clearTimeout(entry.timer);
          pending.current.delete(key);
          setHidden(ids, false);
          toast.info({ title: 'Eliminación deshecha', message: restoredMessage, duration: 3000 });
        },
      },
    });
    const timer = setTimeout(() => commit(key), UNDO_WINDOW_MS);
    pending.current.set(key, { ids, run, unloadRequest, onDone, errorMessage, timer, toastId });
  }, [commit, setHidden, toast]);

  // Si el usuario cierra o recarga la pestaña, el borrado se envía al instante.
  useEffect(() => {
    const onUnload = () => {
      pending.current.forEach((entry) => {
        clearTimeout(entry.timer);
        if (entry.unloadRequest) sendOnUnload(entry.unloadRequest);
      });
      pending.current.clear();
    };
    window.addEventListener('pagehide', onUnload);
    return () => window.removeEventListener('pagehide', onUnload);
  }, []);

  // Si el usuario navega a otra página de la aplicación, también se confirma.
  useEffect(() => {
    mounted.current = true;
    const entries = pending.current;
    return () => {
      mounted.current = false;
      Array.from(entries.keys()).forEach((key) => commit(key));
    };
  }, [commit]);

  const isHidden = useCallback((id) => hiddenIds.has(id), [hiddenIds]);

  return { scheduleDelete, isHidden };
}
