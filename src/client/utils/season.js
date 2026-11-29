// Ayudas para las páginas que van por temporadas (?season=2024): 02, 03, 04, 05, 06 y 07.

/** «?season=2024» si la temporada no es la actual; '' si lo es (o si no se sabe) */
export function seasonQuery(season) {
  return season && !season.isCurrent && season.year != null ? `?season=${season.year}` : '';
}

/** ¿El error de la API es por la temporada (?season=abc o un año sin datos) y no por el equipo/jugador/árbitro? */
export function isSeasonError(error) {
  return Boolean(error?.fields?.season);
}
