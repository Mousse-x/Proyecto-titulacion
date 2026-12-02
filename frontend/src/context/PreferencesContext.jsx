import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

/*
 * Preferencias de visualización (H7.2, flexibilidad y eficiencia de uso).
 * Cada usuario puede adaptar la interfaz a sus necesidades; la elección se guarda
 * en este navegador y se vuelve a aplicar al iniciar sesión.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_PREFERENCES = {
  textSize: 'normal',   // normal | large | xlarge
  density: 'comfortable', // comfortable | compact
  contrast: 'normal',   // normal | high
  motion: 'normal',     // normal | reduced
};

const STORAGE_PREFIX = 'sistransp_prefs';
const storageKey = (userId) => `${STORAGE_PREFIX}:${userId ?? 'anon'}`;

function readPreferences(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId))
      || localStorage.getItem(`${STORAGE_PREFIX}:last`);
    return raw ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function applyToDocument(prefs) {
  const root = document.documentElement;
  root.dataset.textSize = prefs.textSize;
  root.dataset.density = prefs.density;
  root.dataset.contrast = prefs.contrast;
  root.dataset.motion = prefs.motion;
}

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [prefs, setPrefs] = useState(() => readPreferences(userId));

  // Al cambiar de usuario se cargan sus propias preferencias.
  useEffect(() => { setPrefs(readPreferences(userId)); }, [userId]);

  useEffect(() => { applyToDocument(prefs); }, [prefs]);

  const save = useCallback((next) => {
    try {
      const json = JSON.stringify(next);
      localStorage.setItem(storageKey(userId), json);
      localStorage.setItem(`${STORAGE_PREFIX}:last`, json);
    } catch {
      // Almacenamiento no disponible: la preferencia dura solo esta sesión.
    }
  }, [userId]);

  const setPreference = useCallback((key, value) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      save(next);
      return next;
    });
  }, [save]);

  const resetPreferences = useCallback(() => {
    setPrefs(DEFAULT_PREFERENCES);
    save(DEFAULT_PREFERENCES);
  }, [save]);

  const value = useMemo(() => ({ prefs, setPreference, resetPreferences }), [prefs, setPreference, resetPreferences]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences debe usarse dentro de PreferencesProvider');
  return ctx;
}
