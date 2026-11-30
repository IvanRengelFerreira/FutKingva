// Búsquedas por nombre sin distinguir mayúsculas ni tildes, y ?sort= de los listados.
//   · readNameFilter: filtra en memoria (Equipos y artículos).
//   · toLikePattern + foldedLike: filtran en SQL con translate() (Jugadores y usuarios de Admin), porque Postgres
//     no ignora las tildes sin la extensión unaccent.
import { Prisma } from '../generated/prisma/client.ts';
import { AppError } from '../errors/AppError.js';

import { FOLD_FROM, FOLD_TO, foldText } from '../../shared/search.js';

// Caracteres con tilde o diacrítico que se pliegan en SQL en los dos lados de la búsqueda (src/shared/search.js,
// el mismo plegado que usa el cliente para resaltar): «odegaard» encuentra a Ødegaard.
export const ACCENTS_FROM = FOLD_FROM;
export const ACCENTS_TO = FOLD_TO;

// Caracteres de control (p. ej. el NUL de «%00»): PostgreSQL no los acepta en un texto y daría un 500
const CONTROL_CHARS = /\p{Cc}/gu;

/** «  Díaz » → «%Díaz%» con los comodines de LIKE escapados; sin texto, null */
export function toLikePattern(raw) {
  const text = String(raw ?? '')
    .replace(CONTROL_CHARS, '')
    .trim();
  if (!text) return null;
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

/** Condición SQL: la columna contiene el patrón sin distinguir mayúsculas ni tildes (column: Prisma.sql`p.name`) */
export function foldedLike(column, pattern) {
  return Prisma.sql`translate(lower(${column}), ${ACCENTS_FROM}, ${ACCENTS_TO})
    LIKE translate(lower(${pattern}), ${ACCENTS_FROM}, ${ACCENTS_TO}) ESCAPE '\\'`;
}

/** Sin tildes, mayúsculas ni espacios en los extremos («  Díaz » → «diaz», «Ødegaard» → «odegaard») */
function toSearchText(text) {
  return foldText(text).trim();
}

/** Valida ?q y devuelve una función que dice si algún nombre lo contiene (sin ?q, valen todos) */
export function readNameFilter(value = '') {
  if (typeof value !== 'string') {
    throw AppError.badRequest('La búsqueda no es válida', { q: 'Tiene que ser un texto' });
  }
  const text = toSearchText(value);
  return (...names) => names.some((name) => toSearchText(name ?? '').includes(text));
}

/** Valida ?sort contra los órdenes del listado; sin ?sort, el primero */
export function readSort(value, allowed) {
  if (value === undefined || value === '') return allowed[0];
  if (!allowed.includes(value)) {
    throw AppError.badRequest('El orden no es válido', { sort: `Tiene que ser uno de: ${allowed.join(', ')}` });
  }
  return value;
}

// Con el mismo nombre, por id: así el orden no cambia entre peticiones y al paginar no se repiten ni faltan filas
export function byName(a, b) {
  return a.name.localeCompare(b.name, 'es') || byId(a, b);
}

function byId(a, b) {
  return Number(a.id) - Number(b.id);
}
