import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME, isValidTheme, THEME_MAP, THEME_STORAGE_KEY, THEMES } from '../themes/themes.js';
import { getThemeAssets } from '../themes/themeAssets.js';

// Contexto del diseño visual activo («classic», «broadcast», «editorial» o «scouting»).
// Sincroniza el atributo data-theme en <html>, inyecta las tipografías de Google Fonts bajo demanda
// y recuerda la preferencia del usuario en localStorage.

const ThemeContext = createContext(null);

function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidTheme(saved)) return saved;
  } catch {
    // En modo privado estricto o file:// sin almacenamiento disponible cae al diseño clásico
  }
  return DEFAULT_THEME;
}

export function ensureThemeFonts(themeId) {
  if (typeof document === 'undefined') return;
  const meta = THEME_MAP[themeId];
  if (!meta?.fontsUrl) return;
  if (document.querySelector(`link[data-theme-font="${themeId}"]`)) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = meta.fontsUrl;
  link.dataset.themeFont = themeId;
  document.head.appendChild(link);
}

export function applyDocumentTheme(themeId) {
  if (typeof document === 'undefined') return;
  const valid = isValidTheme(themeId) ? themeId : DEFAULT_THEME;
  document.documentElement.dataset.theme = valid;
  ensureThemeFonts(valid);
}

// Se llama en main.jsx antes del primer renderizado para evitar parpadeos de estilo
export function initTheme() {
  const initial = readStoredTheme();
  applyDocumentTheme(initial);
  return initial;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme);

  const setTheme = useCallback((nextTheme) => {
    if (!isValidTheme(nextTheme)) return;
    setThemeState(nextTheme);
    applyDocumentTheme(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignorar fallos de cuota o almacenamiento bloqueado
    }
  }, []);

  useEffect(() => {
    applyDocumentTheme(theme);
  }, [theme]);

  const value = useMemo(() => {
    const currentTheme = THEME_MAP[theme] ?? THEME_MAP[DEFAULT_THEME];
    const min = currentTheme.desktopMinWidth;
    return {
      theme,
      setTheme,
      themes: THEMES,
      currentTheme,
      assets: getThemeAssets(theme),
      desktopQuery: `(min-width: ${min}px)`,
      mobileMaxQuery: `(max-width: ${min - 1}px)`,
    };
  }, [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    const fallback = THEME_MAP[DEFAULT_THEME];
    return {
      theme: DEFAULT_THEME,
      setTheme: () => {},
      themes: THEMES,
      currentTheme: fallback,
      assets: getThemeAssets(DEFAULT_THEME),
      desktopQuery: `(min-width: ${fallback.desktopMinWidth}px)`,
      mobileMaxQuery: `(max-width: ${fallback.desktopMinWidth - 1}px)`,
    };
  }
  return ctx;
}
