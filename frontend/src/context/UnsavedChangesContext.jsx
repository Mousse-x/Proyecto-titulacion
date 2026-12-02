import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { useConfirm } from './FeedbackContext';

/*
 * Protección de cambios sin guardar (H5.3, prevención de errores).
 *
 * Cada formulario o proceso registra si tiene cambios pendientes con
 * useUnsavedChanges(dirty, mensaje). Mientras haya alguno:
 *  - al cerrar o recargar la pestaña, el navegador muestra su aviso nativo;
 *  - al cambiar de pantalla dentro de la aplicación (menú, migas, «Volver»,
 *    búsqueda rápida, botón atrás del navegador) se pide confirmación.
 */
const UnsavedChangesContext = createContext(null);

const DEFAULT_MESSAGE = 'Hay cambios sin guardar. Si sales ahora se perderán.';

export function UnsavedChangesProvider({ children }) {
  const [sources, setSources] = useState({});
  const confirm = useConfirm();
  const asking = useRef(false);
  const bypass = useRef(false);

  const register = useCallback((id, message) => {
    setSources((prev) => (prev[id] === message ? prev : { ...prev, [id]: message }));
  }, []);
  const unregister = useCallback((id) => {
    setSources((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const messages = Object.values(sources);
  const hasUnsaved = messages.length > 0;

  // Cierre o recarga de la pestaña.
  useEffect(() => {
    if (!hasUnsaved) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsaved]);

  // Navegación dentro de la aplicación.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (bypass.current) {
      bypass.current = false;
      return false;
    }
    return hasUnsaved && currentLocation.pathname !== nextLocation.pathname;
  });

  /** Deja pasar la próxima navegación sin preguntar (p. ej. tras confirmar el cierre de sesión). */
  const discardAll = useCallback(() => {
    bypass.current = true;
    setSources({});
  }, []);

  useEffect(() => {
    if (blocker.state !== 'blocked' || asking.current) return;
    asking.current = true;
    confirm({
      title: 'Salir sin guardar',
      message: messages[0] || DEFAULT_MESSAGE,
      confirmLabel: 'Salir sin guardar',
      cancelLabel: 'Seguir editando',
      danger: true,
    }).then((ok) => {
      asking.current = false;
      if (ok) {
        setSources({});
        blocker.proceed();
      } else {
        blocker.reset();
      }
    });
  }, [blocker, confirm, messages]);

  const value = useMemo(() => ({ register, unregister, hasUnsaved, discardAll }), [register, unregister, hasUnsaved, discardAll]);

  return <UnsavedChangesContext.Provider value={value}>{children}</UnsavedChangesContext.Provider>;
}

/**
 * Marca la pantalla como «con cambios sin guardar» mientras `dirty` sea verdadero.
 * @param {boolean} dirty
 * @param {string} [message] Texto que se muestra al intentar salir.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useUnsavedChanges(dirty, message = DEFAULT_MESSAGE) {
  const ctx = useContext(UnsavedChangesContext);
  const id = useId();
  const register = ctx?.register;
  const unregister = ctx?.unregister;

  useEffect(() => {
    if (!register) return undefined;
    if (dirty) register(id, message);
    else unregister(id);
    return () => unregister(id);
  }, [dirty, message, id, register, unregister]);
}

/** Estado global: si hay cambios sin guardar y cómo descartarlos todos. */
// eslint-disable-next-line react-refresh/only-export-components
export function useUnsavedChangesState() {
  const ctx = useContext(UnsavedChangesContext);
  return { hasUnsaved: ctx?.hasUnsaved ?? false, discardAll: ctx?.discardAll ?? (() => {}) };
}
