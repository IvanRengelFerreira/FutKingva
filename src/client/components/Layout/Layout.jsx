import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import Navbar from '../Navbar/Navbar.jsx';
import Footer from '../Footer/Footer.jsx';
import ConnectionBanner from '../ConnectionBanner/ConnectionBanner.jsx';
import GlobalNotice from '../GlobalNotice/GlobalNotice.jsx';
import ErrorBoundary from '../ErrorBoundary/ErrorBoundary.jsx';
import { LogoutOnHome } from '../../context/SessionContext.jsx';
import { pageTitle } from './pageTitles.js';
import './Layout.css';

// Estructura común de todas las páginas: navbar arriba, la página en medio y el pie abajo.
// <Outlet /> es el hueco donde React Router pinta la vista de la ruta actual.
// Accesibilidad: enlace «Saltar al contenido», título de la pestaña por página y, al cambiar de página,
// el foco pasa al contenido (un lector de pantalla se entera del cambio, como al cargar una web normal).
export default function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const lastPath = useRef(null); // null = primera vez (con StrictMode el efecto se repite: se compara la ruta)

  useEffect(() => {
    document.title = pageTitle(pathname);
    // Al cambiar de página, volver arriba (si no, se mantiene el scroll de la anterior) y llevar el foco al contenido
    window.scrollTo(0, 0);
    if (lastPath.current !== null && lastPath.current !== pathname) mainRef.current?.focus({ preventScroll: true });
    lastPath.current = pathname;
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#contenido" onClick={skipToContent}>
        Saltar al contenido
      </a>
      <LogoutOnHome />
      <Navbar />
      <main id="contenido" className="content" ref={mainRef} tabIndex={-1}>
        {/* Un fallo al pintar una página no tumba la web; al cambiar de página se vuelve a intentar */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <ConnectionBanner />
      <GlobalNotice />
    </>
  );
}

// Con HashRouter, «#contenido» cambiaría la ruta: se mueve el foco a mano
function skipToContent(event) {
  event.preventDefault();
  document.getElementById('contenido')?.focus();
}
