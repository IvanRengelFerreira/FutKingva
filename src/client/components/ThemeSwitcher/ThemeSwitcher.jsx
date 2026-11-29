import { useCallback, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import useDismiss from '../useDismiss.js';
import './ThemeSwitcher.css';

// Selector de diseño visual: permite alternar al instante entre el diseño clásico y las tres propuestas.
// - variant="dropdown" (por defecto): botón compacto en la cabecera con panel desplegable.
// - variant="inline": cuadrícula 2×2 pensada para el cajón del menú móvil.
export default function ThemeSwitcher({ variant = 'dropdown', floating = false, className = '' }) {
  const { theme, setTheme, themes, currentTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(containerRef, open, close);

  if (variant === 'inline') {
    return (
      <div className={`theme-switcher-inline ${className}`.trim()} role="radiogroup" aria-label="Diseño visual">
        {themes.map((item) => {
          const active = item.id === theme;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`theme-switcher-inline__btn${active ? ' theme-switcher-inline__btn--active' : ''}`}
              onClick={() => setTheme(item.id)}
            >
              <span className="theme-switcher-inline__top">
                <span className="theme-switcher__dots" aria-hidden="true">
                  {item.swatches.map((hex) => (
                    <span key={hex} className="theme-switcher__dot" style={{ backgroundColor: hex }} />
                  ))}
                </span>
                {active && (
                  <span className="theme-switcher__check" aria-hidden="true">
                    ✓
                  </span>
                )}
              </span>
              <span className="theme-switcher-inline__label">{item.shortName}</span>
            </button>
          );
        })}
      </div>
    );
  }

  function handleSelect(nextId) {
    setTheme(nextId);
    setOpen(false);
  }

  const wrapperClasses = ['theme-switcher', floating && 'theme-switcher--floating', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClasses} ref={containerRef}>
      <button
        type="button"
        className="theme-switcher__trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Cambiar diseño visual (actual: ${currentTheme.name})`}
        title={`Diseño: ${currentTheme.name}`}
      >
        <svg className="theme-switcher__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M10 2.5a7.5 7.5 0 0 0 0 15 1.75 1.75 0 0 0 1.3-2.92.95.95 0 0 1 .72-1.58h1.23A4.25 4.25 0 0 0 17.5 8.75C17.5 5.3 14.14 2.5 10 2.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="6.5" cy="8.5" r="1.1" fill="currentColor" />
          <circle cx="9.5" cy="6" r="1.1" fill="currentColor" />
          <circle cx="13" cy="7.5" r="1.1" fill="currentColor" />
        </svg>
        <span className="theme-switcher__dots" aria-hidden="true">
          {currentTheme.swatches.slice(1).map((hex) => (
            <span key={hex} className="theme-switcher__dot" style={{ backgroundColor: hex }} />
          ))}
        </span>
      </button>

      {open && (
        <div className="theme-switcher__popover" role="menu" aria-label="Elegir diseño visual">
          <p className="theme-switcher__header">Diseño visual</p>
          <div className="theme-switcher__list">
            {themes.map((item) => {
              const active = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={`theme-switcher__option${active ? ' theme-switcher__option--active' : ''}`}
                  onClick={() => handleSelect(item.id)}
                >
                  <span className="theme-switcher__swatches" aria-hidden="true">
                    {item.swatches.map((hex) => (
                      <span key={hex} className="theme-switcher__swatch" style={{ backgroundColor: hex }} />
                    ))}
                  </span>
                  <span className="theme-switcher__info">
                    <span className="theme-switcher__name">{item.name}</span>
                    <span className="theme-switcher__subtitle">{item.subtitle}</span>
                  </span>
                  {active && (
                    <span className="theme-switcher__check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
