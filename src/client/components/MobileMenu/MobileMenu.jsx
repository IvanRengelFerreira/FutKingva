import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ROLE_PANELS, useLogout } from '../../context/SessionContext.jsx';
import { MAIN_LINKS, MY_ZONE_LINKS, navLinkClass } from '../navigation.js';
import { useNotifications } from '../../context/NotificationsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import ThemeSwitcher from '../ThemeSwitcher/ThemeSwitcher.jsx';
import './MobileMenu.css';
import closeIcon from '../../assets/icon-close.svg';
import chevronIcon from '../../assets/icon-chevron-right.svg';
import homeIcon from '../../assets/icon-home.svg';
import usersIcon from '../../assets/icon-users.svg';
import tableIcon from '../../assets/icon-table.svg';
import whistleIcon from '../../assets/icon-whistle.svg';
import docIcon from '../../assets/icon-doc.svg';
import compareIcon from '../../assets/icon-compare.svg';
import pitchIcon from '../../assets/icon-pitch.svg';
import userIcon from '../../assets/icon-user.svg';
import logoutIcon from '../../assets/icon-logout.svg';
import editIcon from '../../assets/icon-edit.svg';
import shieldIcon from '../../assets/icon-shield.svg';

const LINK_ICONS = {
  '/': homeIcon,
  '/equipos': usersIcon,
  '/clasificaciones': tableIcon,
  '/arbitros': whistleIcon,
  '/analisis': docIcon,
  '/comparador': compareIcon,
  '/equipo-ideal': pitchIcon,
};

const withIcon = (link) => ({ ...link, icon: LINK_ICONS[link.path] });
const PANEL_ICONS = { editor: editIcon, admin: shieldIcon };

// Cajón lateral que se abre con ☰ en móvil.
export default function MobileMenu({ open, onClose, user = null }) {
  const { pathname } = useLocation();
  const { unreadCount } = useNotifications();
  const { assets } = useTheme();
  const logout = useLogout();
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') keepFocusInside(e);
    }

    // aria-modal: el Tab da la vuelta dentro del cajón en vez de irse a la página de detrás
    function keepFocusInside(e) {
      const drawer = document.getElementById('mobile-menu');
      const focusable = drawer?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      // Foco fuera del cajón (p. ej. en body tras un clic en una zona vacía): vuelve dentro
      if (!drawer.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    closeButtonRef.current.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleLogout() {
    onClose();
    logout();
  }

  function renderLink(link, badge) {
    return (
      <NavLink
        key={link.path}
        to={link.path}
        end={link.path === '/'}
        onClick={onClose}
        className={navLinkClass('mobile-menu__link', link, pathname)}
      >
        <span className="mobile-menu__icon" style={{ '--icon': `url("${link.icon}")` }} aria-hidden="true" />
        <span className="mobile-menu__label">{link.label}</span>
        {badge ? (
          <span className="mobile-menu__badge" aria-label={`${badge} avisos nuevos`}>
            {badge}
          </span>
        ) : (
          <img src={chevronIcon} alt="" width="14" height="14" />
        )}
      </NavLink>
    );
  }

  return (
    <div className="mobile-menu">
      <div className="mobile-menu__overlay" onClick={onClose} />

      <div className="mobile-menu__drawer" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menú">
        <div className="mobile-menu__header">
          <Link className="mobile-menu__brand" to="/" onClick={onClose} aria-label="FutKingva, ir a Inicio">
            <img src={assets.logoMobile} alt="" width="30" height="30" />
            <span className="mobile-menu__title">FUTKINGVA</span>
          </Link>
          <button
            ref={closeButtonRef}
            className="mobile-menu__close"
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
          >
            <img src={closeIcon} alt="" width="22" height="22" />
          </button>
        </div>

        {user && (
          <Link className="mobile-menu__profile" to="/perfil" onClick={onClose}>
            <span className="mobile-menu__avatar">{user.initials}</span>
            <span className="mobile-menu__user">
              <span className="mobile-menu__user-name">{user.name}</span>
              <span className="mobile-menu__user-link">Ver mi perfil</span>
            </span>
          </Link>
        )}

        <nav className="mobile-menu__nav" aria-label="Menú principal">
          <div className="mobile-menu__group">{MAIN_LINKS.map((link) => renderLink(withIcon(link)))}</div>

          <p className="mobile-menu__heading">MI ZONA</p>
          <div className="mobile-menu__group mobile-menu__group--my-zone">
            {MY_ZONE_LINKS.map((link) => renderLink(withIcon(link)))}
            {user && renderLink({ label: 'Mi perfil', path: '/perfil', icon: userIcon }, unreadCount)}
            {user && ROLE_PANELS[user.role] && renderLink({ ...ROLE_PANELS[user.role], icon: PANEL_ICONS[user.role] })}
          </div>

          <p className="mobile-menu__heading">DISEÑO</p>
          <ThemeSwitcher variant="inline" />
        </nav>

        <div className="mobile-menu__footer">
          {user && (
            <button className="mobile-menu__logout" type="button" onClick={handleLogout}>
              <img src={logoutIcon} alt="" width="18" height="18" />
              Cerrar sesión
            </button>
          )}
          <div className="mobile-menu__extra-links">
            <Link className="mobile-menu__extra-link" to="/sobre-nosotros" onClick={onClose}>
              Sobre nosotros
            </Link>
            <Link className="mobile-menu__extra-link" to="/contacto" onClick={onClose}>
              Contacto
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
