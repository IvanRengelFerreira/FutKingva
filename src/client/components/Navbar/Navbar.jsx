import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import './Navbar.css';
import MobileMenu from '../MobileMenu/MobileMenu.jsx';
import UserMenu from './UserMenu.jsx';
import Notifications from '../Notifications/Notifications.jsx';
import ThemeSwitcher from '../ThemeSwitcher/ThemeSwitcher.jsx';
import { MAIN_LINKS, MY_ZONE_LINKS, navLinkClass } from '../navigation.js';
import { useSession } from '../../context/SessionContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import searchIcon from '../../assets/icon-search.svg';
import searchIconLight from '../../assets/icon-search-light.svg';
import menuIcon from '../../assets/icon-menu.svg';

// Tope del buscador: una búsqueda enorme no tiene sentido y la dirección dejaría de caber (431)
const SEARCH_MAX_LENGTH = 100;

// Enlaces del menú principal: los mismos que en el MobileMenu (ver navigation.js).
const LINKS = [...MAIN_LINKS, ...MY_ZONE_LINKS];

// Navbar: versión de escritorio y versión móvil con ☰ según el breakpoint del diseño activo.
export default function Navbar() {
  const navigate = useNavigate();
  const { user } = useSession();
  const { assets, desktopQuery, mobileMaxQuery } = useTheme();
  const { pathname, search } = useLocation();
  const searchedText = pathname === '/buscar' ? (new URLSearchParams(search).get('q') ?? '') : '';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia(desktopQuery);
    function handleChange(e) {
      if (e.matches) setMenuOpen(false);
    }
    desktop.addEventListener('change', handleChange);
    return () => desktop.removeEventListener('change', handleChange);
  }, [desktopQuery]);

  function handleSearch(e) {
    e.preventDefault();
    const query = e.currentTarget.elements.q.value.trim();
    // Sin texto, a la página de Búsqueda (explica qué se puede buscar) en vez de no hacer nada
    navigate(query ? `/buscar?q=${encodeURIComponent(query)}` : '/buscar');
  }

  return (
    <header className="navbar">
      {/* Solo en móvil: abre el menú lateral */}
      <button
        ref={menuButtonRef}
        className="navbar__menu-button"
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label="Abrir menú"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
      >
        <img src={menuIcon} alt="" width="22" height="22" />
      </button>

      <Link className="navbar__brand" to="/" aria-label="FutKingva, ir a Inicio">
        {/* En móvil el logo es el de 30 px */}
        <picture>
          <source media={mobileMaxQuery} srcSet={assets.logoMobile} />
          <img className="navbar__logo" src={assets.logo} alt="" width="36" height="36" />
        </picture>
        <span className="navbar__name">
          <span className="navbar__title">FUTKINGVA</span>
          <span className="navbar__subtitle">FOOTBALL STATS</span>
        </span>
      </Link>

      <nav className="navbar__menu" aria-label="Menú principal">
        {LINKS.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === '/'}
            className={navLinkClass('navbar__link', link, pathname)}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="navbar__actions">
        <form
          className={user ? 'navbar__search navbar__search--wide' : 'navbar__search'}
          role="search"
          onSubmit={handleSearch}
        >
          <img src={searchIcon} alt="" width="18" height="18" />
          <input
            key={searchedText}
            type="search"
            name="q"
            maxLength={SEARCH_MAX_LENGTH}
            defaultValue={searchedText}
            placeholder="Buscar…"
            aria-label="Buscar equipos y jugadores"
          />
        </form>

        {/* Solo en móvil: lupa (lleva a Resultados de búsqueda) */}
        <Link className="navbar__search-link" to="/buscar" aria-label="Buscar">
          <img src={searchIconLight} alt="" width="18" height="18" />
        </Link>

        <ThemeSwitcher />

        {user ? (
          <>
            <Notifications />
            <UserMenu user={user} />
            {/* Solo en móvil: el avatar lleva a Mi perfil */}
            <Link className="navbar__avatar navbar__mobile-only" to="/perfil" aria-label="Mi perfil">
              {user.initials}
            </Link>
          </>
        ) : (
          <>
            <Link className="navbar__button navbar__button--secondary navbar__desktop-only" to="/acceso">
              Iniciar sesión
            </Link>
            <Link className="navbar__button navbar__button--primary navbar__desktop-only" to="/acceso?registro">
              Registrarse
            </Link>
            {/* Solo en móvil */}
            <Link className="navbar__button navbar__button--secondary navbar__mobile-only" to="/acceso">
              Entrar
            </Link>
          </>
        )}
      </div>

      <MobileMenu open={menuOpen} onClose={closeMenu} user={user} />
    </header>
  );
}
