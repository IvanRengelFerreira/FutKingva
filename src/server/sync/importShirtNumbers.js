// Importador de dorsales de futbolistas (`players.shirt_number`, 1–99) desde FotMob.
// Orden de prioridad para asignar el dorsal de cada jugador:
//   1. Plantilla actual del club en FotMob (`/api/data/teams`) si coincide con su `players.team_id` vigente.
//   2. Última convocatoria oficial en acta de partido (`/api/data/matchDetails`, titulares y suplentes),
//      recorriendo de la jornada más reciente a la más antigua (cubre canteranos, cedidos e históricos).
//
// Uso (desde src/server):
//   npm run import:shirts:dry                 → simulación (plantillas actuales + actas 2026/27)
//   npm run import:shirts                     → importa plantillas actuales + actas de la temporada actual
//   node sync/importShirtNumbers.js --all-seasons → completa también dorsales del histórico (2017/18–2026/27)

import { pathToFileURL } from 'node:url';
import { prisma } from '../db.js';
import { resolveSeason } from '../utils/seasons.js';
import { fetchFotmobMatchShirtNumbers, fetchFotmobSeasonFixtures, fetchFotmobTeamSquad } from './fotmobClient.js';
import { buildTeamMaps, createPlayerMatcher } from './playerMatcher.js';

const FOTMOB_SOURCE = 'FOTMOB';
const RESOURCE_NAME = 'player_shirts';
const MIN_FOTMOB_YEAR = 2017;
const SQUAD_CONCURRENCY = 6;
const MATCH_CONCURRENCY = 12;
const MAX_FETCH_RETRIES = 2;
const RETRY_BASE_MS = 500;
const MAX_SMALLINT = 32767;
const SHIRT_TX_TIMEOUT_MS = 120000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseCliArgs(argv) {
  const dryRun = argv.includes('--dry-run');
  const allSeasons = argv.includes('--all-seasons');
  const seasonArg = argv.find((arg) => arg.startsWith('--season='))?.split('=')[1];
  return { dryRun, allSeasons, seasonArg };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

async function fetchWithRetry(task, failures) {
  for (let attempt = 0; attempt <= MAX_FETCH_RETRIES; attempt++) {
    try {
      const value = await task();
      return { value, requests: attempt + 1 };
    } catch {
      if (attempt < MAX_FETCH_RETRIES) await sleep(RETRY_BASE_MS * (attempt + 1));
    }
  }
  failures.count++;
  return { value: null, requests: MAX_FETCH_RETRIES + 1 };
}

async function loadReferenceData() {
  const [teams, players, statsClubs, appClubs] = await Promise.all([
    prisma.teams.findMany({ select: { id: true, fd_id: true, tm_id: true, fm_id: true } }),
    prisma.players.findMany({
      select: {
        id: true,
        name: true,
        first_name: true,
        last_name: true,
        date_of_birth: true,
        team_id: true,
        fm_id: true,
        shirt_number: true,
      },
    }),
    prisma.player_season_stats.findMany({
      select: { player_id: true, team_id: true },
      distinct: ['player_id', 'team_id'],
    }),
    prisma.appearances.findMany({
      select: { player_id: true, team_id: true },
      distinct: ['player_id', 'team_id'],
    }),
  ]);

  const clubHistory = new Map();
  for (const row of [...statsClubs, ...appClubs]) {
    const set = clubHistory.get(row.player_id) ?? new Set();
    set.add(row.team_id);
    clubHistory.set(row.player_id, set);
  }

  return {
    teams,
    players,
    playerById: new Map(players.map((p) => [p.id, p])),
    byFmId: new Map(players.filter((p) => p.fm_id != null).map((p) => [Number(p.fm_id), p.id])),
    clubHistory: new Map([...clubHistory.entries()].map(([id, set]) => [id, [...set]])),
  };
}

// Prioridad 1: dorsal registrado hoy en la plantilla actual del club donde milita el jugador
async function collectCurrentSquadNumbers(teamMaps, matcher, byFmId, playerById, failures) {
  const fmTeamIds = [...teamMaps.teamIdByFmId.keys()];
  const loaded = await mapWithConcurrency(fmTeamIds, SQUAD_CONCURRENCY, (fmTeamId) =>
    fetchWithRetry(() => fetchFotmobTeamSquad(fmTeamId), failures),
  );

  const assigned = new Map();
  let requests = 0;

  for (let i = 0; i < fmTeamIds.length; i++) {
    requests += loaded[i].requests;
    const members = loaded[i].value;
    const teamId = teamMaps.teamIdByFmId.get(fmTeamIds[i]);
    if (!members || !teamId) continue;

    for (const member of members) {
      if (member.shirtNumber == null) continue;
      const playerId =
        byFmId.get(member.fmPlayerId) ??
        matcher.match({ fmPlayerId: member.fmPlayerId, name: member.name, teamId, bornYear: member.bornYear });
      const player = playerId ? playerById.get(playerId) : null;
      if (!player || assigned.has(playerId)) continue;
      // Solo aplicamos el dorsal de plantilla actual si ese club es efectivamente su club vigente (o no tiene club)
      if (player.team_id != null && player.team_id !== teamId) continue;
      assigned.set(playerId, member.shirtNumber);
    }
  }

  return { assigned, requests };
}

// Prioridad 2: último dorsal con el que fue convocado en un partido oficial (del más reciente al más antiguo)
async function collectSeasonMatchNumbers(season, assigned, ctx, failures) {
  const { fixtures, requests: overviewReq } = await fetchFotmobSeasonFixtures(season.start_year);
  const sortedFixtures = [...fixtures].sort((a, b) => (b.utcDate?.getTime() ?? 0) - (a.utcDate?.getTime() ?? 0));

  const fetched = await mapWithConcurrency(sortedFixtures, MATCH_CONCURRENCY, (fix) =>
    fetchWithRetry(() => fetchFotmobMatchShirtNumbers(fix.fmMatchId), failures),
  );

  let detailReqs = 0;
  let foundInSeason = 0;

  for (const res of fetched) {
    detailReqs += res.requests;
    if (!res.value) continue;

    for (const entry of res.value) {
      const teamId = ctx.teamIdByFmId.get(entry.fmTeamId);
      if (!teamId) continue;
      const playerId =
        ctx.byFmId.get(entry.fmPlayerId) ??
        ctx.matcher.match({ fmPlayerId: entry.fmPlayerId, name: entry.name, teamId });
      if (!playerId || assigned.has(playerId)) continue;
      assigned.set(playerId, entry.shirtNumber);
      foundInSeason++;
    }
  }

  return { foundInSeason, requests: overviewReq + detailReqs };
}

async function persistShirtUpdates(updates) {
  if (updates.length === 0) return;
  const ids = updates.map((u) => Number(u.id));
  const numbers = updates.map((u) => u.shirtNumber);

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`
        UPDATE players AS p
        SET shirt_number = v.shirt_number, updated_at = now()
        FROM unnest(${ids}::bigint[], ${numbers}::smallint[]) AS v(id, shirt_number)
        WHERE p.id = v.id
      `;
    },
    { timeout: SHIRT_TX_TIMEOUT_MS },
  );
}

async function resolveTargetSeasons(seasonArg, allSeasons) {
  if (!allSeasons) {
    const { season } = await resolveSeason(seasonArg);
    return [season];
  }
  return prisma.seasons.findMany({
    where: { start_year: { gte: MIN_FOTMOB_YEAR } },
    orderBy: { start_year: 'desc' },
  });
}

export async function importShirtNumbers({ dryRun = false, allSeasons = false, seasonArg } = {}) {
  const startedAt = new Date();
  const [{ season: currentSeason }, seasons, refData] = await Promise.all([
    resolveSeason(),
    resolveTargetSeasons(seasonArg, allSeasons),
    loadReferenceData(),
  ]);

  const teamMaps = buildTeamMaps(refData.teams);
  const matcher = createPlayerMatcher(refData.players, refData.clubHistory);
  const failures = { count: 0 };

  const squadRes = await collectCurrentSquadNumbers(teamMaps, matcher, refData.byFmId, refData.playerById, failures);
  const assigned = new Map(squadRes.assigned);
  let totalRequests = squadRes.requests;

  const ctx = { teamIdByFmId: teamMaps.teamIdByFmId, byFmId: refData.byFmId, matcher };
  for (const season of seasons) {
    const res = await collectSeasonMatchNumbers(season, assigned, ctx, failures);
    totalRequests += res.requests;
  }

  const updates = [];
  for (const [playerId, shirtNumber] of assigned.entries()) {
    const existing = refData.playerById.get(playerId);
    if (existing && existing.shirt_number !== shirtNumber) {
      updates.push({ id: playerId, shirtNumber });
    }
  }

  if (!dryRun) {
    await persistShirtUpdates(updates);
    await prisma.sync_runs.create({
      data: {
        source: FOTMOB_SOURCE,
        resource: RESOURCE_NAME,
        season_id: currentSeason.id,
        status: 'OK',
        records: updates.length,
        requests: Math.min(totalRequests, MAX_SMALLINT),
        error: failures.count > 0 ? `${failures.count} peticiones a FotMob han fallado` : null,
        started_at: startedAt,
        finished_at: new Date(Math.max(Date.now(), startedAt.getTime())),
      },
    });
  }

  return {
    fromSquads: squadRes.assigned.size,
    totalAssigned: assigned.size,
    updated: updates.length,
    requests: totalRequests,
    failedRequests: failures.count,
  };
}

async function runCli() {
  const { dryRun, allSeasons, seasonArg } = parseCliArgs(process.argv.slice(2));
  try {
    const s = await importShirtNumbers({ dryRun, allSeasons, seasonArg });
    const mode = dryRun ? '[DRY-RUN]' : '[OK]';
    console.log(
      `${mode} player_shirts: ${s.updated} dorsales guardados (${s.totalAssigned} resueltos, ` +
        `${s.fromSquads} de plantillas actuales, ${s.requests} peticiones, ${s.failedRequests} fallidas)`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli();
}
