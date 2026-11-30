// Título de la pestaña del navegador según la página (WCAG 2.4.2): «Clasificaciones · FutKingva».
// Las fichas (equipo, jugador, árbitro, artículo) tienen un título genérico: el nombre llega luego de la API.
const TITLES = [
  ['/', 'Inicio'],
  ['/equipos/', 'Ficha de equipo'],
  ['/equipos', 'Equipos y jugadores'],
  ['/jugadores/', 'Ficha de jugador'],
  ['/clasificaciones', 'Clasificaciones'],
  ['/arbitros/', 'Ficha de árbitro'],
  ['/arbitros', 'Árbitros'],
  ['/analisis/', 'Artículo'],
  ['/analisis', 'Análisis'],
  ['/comparador', 'Comparador'],
  ['/equipo-ideal', 'Mi equipo ideal'],
  ['/perfil', 'Mi perfil'],
  ['/buscar', 'Búsqueda'],
  ['/acceso', 'Acceso'],
  ['/sobre-nosotros', 'Sobre nosotros'],
  ['/contacto', 'Contacto'],
  ['/editor/articulo', 'Editor de artículo'],
  ['/editor/datos', 'Actualizar datos'],
  ['/editor', 'Panel de editor'],
  ['/admin', 'Administración'],
];

export const SITE_NAME = 'FutKingva';

/** «Clasificaciones · FutKingva» (o solo «FutKingva» si la ruta no está en la lista) */
export function pageTitle(pathname) {
  const match = TITLES.find(([path]) => (path === '/' ? pathname === '/' : pathname.startsWith(path)));
  return match ? `${match[1]} · ${SITE_NAME}` : SITE_NAME;
}
