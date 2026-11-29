// Avisos sueltos para el usuario cuando falla algo que no tiene sitio propio en la página
// (guardar un favorito, marcar avisos como leídos…). Los pinta <GlobalNotice /> (en Layout) unos segundos.
//
//   import { showNotice } from '../services/notice.js';
//   showNotice('No se ha podido guardar el favorito. Inténtalo de nuevo.');

const listeners = new Set();

/** Enseña un aviso abajo de la pantalla */
export function showNotice(message) {
  for (const listener of listeners) listener(message);
}

/** Lo usa GlobalNotice: devuelve la función que deja de escuchar */
export function onNotice(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
