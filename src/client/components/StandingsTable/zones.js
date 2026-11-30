// Zonas de la clasificación de LaLiga: qué puestos pintan franja de color y qué dice la leyenda.
// La Conference League empezó en la temporada 2021/22: en las anteriores el 7.º no tiene zona.
const CONFERENCE_FIRST_YEAR = 2021;

const ZONES = [
  { id: 'champions', label: 'Champions League', from: 1, to: 4 },
  { id: 'europa', label: 'Europa League', from: 5, to: 6 },
  { id: 'conference', label: 'Conference League', from: 7, to: 7, since: CONFERENCE_FIRST_YEAR },
  { id: 'relegation', label: 'Descenso', from: 18, to: 20 },
];

/** Zonas de una temporada (año de inicio: 2024 = 2024/25). Sin año, las de ahora. */
export function standingsZones(seasonYear) {
  return ZONES.filter((zone) => !zone.since || seasonYear == null || seasonYear >= zone.since);
}

export function getStandingsZone(position, seasonYear) {
  return standingsZones(seasonYear).find((zone) => position >= zone.from && position <= zone.to);
}
