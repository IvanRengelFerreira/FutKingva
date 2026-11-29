import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ROLE_PANELS, useLogout } from '../../context/SessionContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import useDismiss from '../useDismiss.js';
import chevronDownIcon from '../../assets/icon-chevron-down.svg';

// Usuario de la navbar de escritorio (avatar + nombre + ▾) con su desplegable.
// Diseño del botón: Figma › Componentes de mockup › Cabecera › Sesión=Sí › Usuario.
// El desplegable no está en Figma: sigue el estilo del panel de notificaciones.
export default function UserMenu({ user }) {
  const logout = useLogout();
  const { desktopQuery } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const panel = ROLE_PANELS[user.role];

  const close = useCallback(() => setOpen(false), []);

  // Se cierra al pulsar fuera o con Esc.
  useDismiss(menuRef, open, close);

  // Mientras está abierto, se cierra también al pasar a móvil
  // (si no, al volver a escritorio aparecería abierto sin haberlo pulsado).
  useEffect(() => {
    if (!open) return;

    const desktop = window.matchMedia(desktopQuery);
    function handleBreakpoint(e) {
      if (!e.matches) setOpen(false);
    }

    desktop.addEventListener('change', handleBreakpoint);
    return () => desktop.removeEventListener('change', handleBreakpoint);
  }, [open, desktopQuery]);

  function handleLogout() {
    setOpen(false);
    logout();
  }

  return (
    <div className="user-menu navbar__desktop-only" ref={menuRef}>
      <button
        className="user-menu__button"
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="navbar__avatar">{user.initials}</span>
        <span className="user-menu__name">{user.name}</span>
        <img src={chevronDownIcon} alt="" width="14" height="14" />
      </button>

      {open && (
        <div className="user-menu__dropdown" role="menu">
          <Link className="user-menu__item" to="/perfil" role="menuitem" onClick={() => setOpen(false)}>
            Mi perfil
          </Link>
          {panel && (
            <Link className="user-menu__item" to={panel.path} role="menuitem" onClick={() => setOpen(false)}>
              {panel.label}
            </Link>
          )}
          <button
            className="user-menu__item user-menu__item--danger"
            type="button"
            role="menuitem"
            onClick={handleLogout}
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
