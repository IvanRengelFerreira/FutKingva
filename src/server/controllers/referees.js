// Árbitros de LaLiga (RF11). Responsable: Angel.
//
// Listado (06 · Árbitros): cada árbitro con sus cifras de la temporada y la media de la liga.
//   GET /api/referees?season=2025&q=gil&sort=cardsPerMatch|matches|redCards|penalties|name&limit=10&offset=0
//
// Ficha (07 · Ficha de árbitro):
//   GET /api/referees/:id?season=2025
// Datos del árbitro, sus cifras de la temporada, la media de la liga, las temporadas en las que tiene cifras
// y sus partidos terminados con las tarjetas de cada uno.
//
// Temporada por defecto: NO es la actual, sino la última con estadísticas de árbitros (referee_season_stats),
// porque la temporada en juego puede tener partidos con árbitro pero todavía ninguna cifra; en cuanto las
// tenga, pasa a ser la de por defecto sin tocar nada. En la ficha, sin ?season, es la última en la que ese
// árbitro tiene cifras. La respuesta dice siempre de qué temporada es (season.label). Al pedir con ?season
// una temporada sin estadísticas, el listado llega vacío y la ficha con stats a null (no es un error).
//
// Las cifras de cada árbitro se calculan con los partidos terminados (no simulados) de la temporada:
// partidos, amarillas (appearances), rojas (match_events RED_CARD; la doble amarilla va aparte) y penaltis
// (PENALTY_GOAL + MISSED_PENALTY). Así cuadran siempre con la lista de partidos de la ficha, también cuando la
// temporada en juego tiene partidos nuevos que aún no están en referee_season_stats. En las temporadas cerradas
// partidos y amarillas coinciden con esa tabla; las rojas salen algo más altas en 39 de 308 filas (42 en total):
// la tabla resumen de Transfermarkt cuenta menos rojas que sus propias actas, y aquí mandan las actas.
// referee_season_stats solo decide qué temporadas tienen cifras.

import { prisma } from '../db.js';
import { AppError } from '../errors/AppError.js';
import { LALIGA, resolveSeason, seasonSummary } from '../utils/seasons.js';
import { MATCH_TEAMS, matchSummary } from '../utils/matches.js';
import { readId, readPagination } from '../utils/params.js';
import { readNameFilter, readSort, byName } from '../utils/search.js';

// Órdenes del listado (el primero, si no se pide ninguno)
const REFEREE_ORDERS = {
  cardsPerMatch: byStat('cardsPerMatch'),
  matches: byStat('matches'),
  redCards: byStat('redCards'),
  penalties: byStat('penalties'),
  name: byName,
};

export async function list(req, res) {
  const { limit, offset } = readPagination(req.query);
  const sort = readSort(req.query.sort, Object.keys(REFEREE_ORDERS));
  const matchesName = readNameFilter(req.query.q);
  const seasons = await findStatsSeasons();
  const { season, isCurrent } = await resolveRefereeSeason(req.query.season, seasons);

  const stats = await findSeasonStats(season.id);
  const rows = await prisma.referees.findMany({ where: { id: { in: [...stats.keys()] } } });
  const referees = rows
    .filter((referee) => matchesName(referee.name, referee.short_name))
    .map((referee) => ({ ...refereeSummary(referee), ...stats.get(referee.id) }))
    .sort(REFEREE_ORDERS[sort]);

  res.json({
    items: referees.slice(offset, offset + limit),
    total: referees.length,
    limit,
    offset,
    season: { ...seasonSummary(season), isCurrent },
    seasons,
    leagueCardsPerMatch: leagueAverage(stats),
  });
}

// De mayor a menor; si empatan, por tarjetas por partido y después por nombre e id (orden estable al paginar)
function byStat(field) {
  return (a, b) =>
    valueOf(b, field) - valueOf(a, field) ||
    valueOf(b, 'cardsPerMatch') - valueOf(a, 'cardsPerMatch') ||
    // Entre los que tienen pocos partidos (todos a -1), por su media real
    (b.cardsPerMatch ?? -1) - (a.cardsPerMatch ?? -1) ||
    byName(a, b);
}

// En el orden por tarjetas por partido, un árbitro con muy pocos partidos (1 partido con 6 tarjetas = 6,0) no
// sube arriba del todo: con menos de MIN_MATCHES_FOR_AVERAGE partidos va detrás de los demás
const MIN_MATCHES_FOR_AVERAGE = 3;

function valueOf(referee, field) {
  if (field === 'cardsPerMatch' && (referee.matches ?? 0) < MIN_MATCHES_FOR_AVERAGE) return -1;
  return referee[field] ?? -1;
}

export async function detail(req, res) {
  const id = readId(req.params.id, 'id del árbitro');
  const referee = await prisma.referees.findUnique({ where: { id } });
  if (!referee) throw AppError.notFound('No existe ese árbitro');

  const seasons = await findStatsSeasons(id);
  const defaultSeasons = seasons.length > 0 ? seasons : await findStatsSeasons();
  const { season, isCurrent } = await resolveRefereeSeason(req.query.season, defaultSeasons);

  const [stats, matches] = await Promise.all([findSeasonStats(season.id), findRefereeMatches(season.id, id)]);

  res.json({
    referee: refereeProfile(referee),
    season: { ...seasonSummary(season), isCurrent },
    seasons,
    stats: stats.get(id) ?? null,
    leagueCardsPerMatch: leagueAverage(stats),
    matches,
  });
}

/** Temporadas de LaLiga con cifras de árbitros (o solo las de ese árbitro), de la más reciente a la más antigua */
async function findStatsSeasons(refereeId) {
  const seasons = await prisma.seasons.findMany({
    where: {
      competitions_seasons_competition_idTocompetitions: { name: LALIGA },
      referee_season_stats: { some: { referee_id: refereeId } },
    },
    orderBy: { start_year: 'desc' },
  });
  return seasons.map(seasonSummary);
}

/** La temporada de ?season o, sin él, la primera de la lista (si la lista está vacía, la actual) */
function resolveRefereeSeason(seasonParam, seasons) {
  return resolveSeason(seasonParam || seasons[0]?.year);
}

function refereeSummary(referee) {
  return {
    id: referee.id,
    name: referee.name,
    shortName: referee.short_name ?? referee.name,
    photoUrl: referee.photo_url ?? null,
    committee: referee.committee,
    fifa: referee.is_fifa,
  };
}

function refereeProfile(referee) {
  return { ...refereeSummary(referee), nationality: referee.nationality, firstSeason: referee.first_season };
}

/**
 * Cifras de la temporada de cada árbitro, calculadas con sus partidos terminados (Map referee_id → cifras):
 * { matches, yellowCards, redCards, penalties, cardsPerMatch }
 */
async function findSeasonStats(seasonId) {
  const rows = await prisma.$queryRaw`
    SELECT m.referee_id,
           COUNT(*)::int                       AS matches,
           COALESCE(SUM(y.yellow_cards), 0)::int AS yellow_cards,
           COALESCE(SUM(e.red_cards), 0)::int    AS red_cards,
           COALESCE(SUM(e.penalties), 0)::int    AS penalties
    FROM matches m
    LEFT JOIN (
      SELECT match_id, SUM(yellow_cards) AS yellow_cards FROM appearances GROUP BY match_id
    ) y ON y.match_id = m.id
    LEFT JOIN (
      SELECT match_id,
             COUNT(*) FILTER (WHERE type = 'RED_CARD')                           AS red_cards,
             COUNT(*) FILTER (WHERE type IN ('PENALTY_GOAL', 'MISSED_PENALTY')) AS penalties
      FROM match_events GROUP BY match_id
    ) e ON e.match_id = m.id
    WHERE m.season_id = ${seasonId}
      AND m.referee_id IS NOT NULL
      AND m.status = 'FINISHED'
      AND NOT m.is_simulated
    GROUP BY m.referee_id
  `;
  return new Map(
    rows.map((row) => [
      row.referee_id,
      {
        matches: row.matches,
        yellowCards: row.yellow_cards,
        redCards: row.red_cards,
        penalties: row.penalties,
        cardsPerMatch: cardsPerMatch(row.yellow_cards + row.red_cards, row.matches),
      },
    ]),
  );
}

function cardsPerMatch(cards, matches) {
  return matches > 0 ? cards / matches : null;
}

/** Media de la liga: todas las tarjetas de la temporada entre todos los partidos arbitrados */
function leagueAverage(stats) {
  let cards = 0;
  let matches = 0;
  for (const row of stats.values()) {
    cards += row.yellowCards + row.redCards;
    matches += row.matches;
  }
  return cardsPerMatch(cards, matches);
}

/** Partidos terminados que pitó esa temporada, del más reciente al más antiguo, con sus tarjetas */
async function findRefereeMatches(seasonId, refereeId) {
  const matches = await prisma.matches.findMany({
    where: { season_id: seasonId, referee_id: refereeId, status: 'FINISHED', is_simulated: false },
    orderBy: [{ utc_date: 'desc' }, { id: 'desc' }],
    include: MATCH_TEAMS,
  });
  const ids = matches.map((match) => match.id);
  const [yellows, reds] = await Promise.all([
    prisma.appearances.groupBy({ by: ['match_id'], where: { match_id: { in: ids } }, _sum: { yellow_cards: true } }),
    prisma.match_events.groupBy({ by: ['match_id'], where: { match_id: { in: ids }, type: 'RED_CARD' }, _count: true }),
  ]);
  const yellowsByMatch = new Map(yellows.map((row) => [row.match_id, row._sum.yellow_cards]));
  const redsByMatch = new Map(reds.map((row) => [row.match_id, row._count]));
  return matches.map((match) => refereeMatch(match, yellowsByMatch.get(match.id), redsByMatch.get(match.id) ?? 0));
}

// Sin alineaciones del partido no se sabe cuántas tarjetas hubo: null, no cero
function refereeMatch(match, yellowCards, redCards) {
  const { id, date, round, homeTeam, awayTeam, score } = matchSummary(match);
  return {
    id,
    date,
    round,
    homeTeam,
    awayTeam,
    score,
    yellowCards: yellowCards ?? null,
    redCards: yellowCards == null ? null : redCards,
  };
}
