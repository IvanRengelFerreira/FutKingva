// Ayudas comunes para comparar textos sin tildes ni mayúsculas (búsquedas, colores por categoría…).
import { foldText } from '../../shared/search.js';

/** Quita las tildes: «Vinícius» → «Vinicius» (NFD separa la letra de su tilde, y luego se borran las tildes) */
export function removeAccents(text = '') {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Clave sin tildes ni mayúsculas: «Crónica» → «cronica», «Ødegaard» → «odegaard». Mismo plegado que el servidor
 * (src/shared/search.js) y letra por letra, así que sirve para resaltar lo buscado en el nombre original.
 */
export function toKey(text = '') {
  return foldText(text);
}

/** Texto para buscar: sin tildes, sin mayúsculas y sin espacios en los extremos («  Díaz » → «diaz») */
export function toSearchText(text = '') {
  return toKey(text).trim();
}

/** Primera letra en mayúscula: «martes» → «Martes» */
export function capitalize(text = '') {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}
