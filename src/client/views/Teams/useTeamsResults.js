import { useState } from 'react';
import { useApi } from '../../services/useApi.js';
import { listTeams } from '../../services/teams.js';
import { listPlayers } from '../../services/players.js';
import useIsMobile from '../../hooks/useIsMobile.js';

// Resultados de 02 · Equipos y jugadores, pedidos a la API por tramos.
//   Escritorio: la página `page` (offset = páginas anteriores).
//   Móvil: cada «Cargar más» pide el tramo siguiente y lo añade a los ya cargados.
// Al cambiar de pestaña, temporada, búsqueda u orden se vuelve a la primera página.

// /api/teams busca con ?q= y /api/players (de Ivan) con ?search=
const REQUESTS = {
  teams: ({ scope: _scope, ...query }, options) => listTeams(query, options),
  players: ({ q, ...query }, options) => listPlayers({ ...query, search: q }, options),
};
const PER_PAGE = { teams: 12, players: 10 };
const MOBILE_STEP = 7;
const START = { page: 1, loaded: [] }; // loaded: tramos de móvil anteriores al que se está pidiendo

// scope: 'all' busca jugadores de cualquier temporada (13 · Búsqueda); sin él, la plantilla de la temporada (02)
export function useTeamsResults({ tab, season, search, sort, scope }) {
  const isMobile = useIsMobile();
  const [{ page, loaded }, setPosition] = useState(START);

  // Se vuelve al principio en el mismo render: así no se llega a pedir la página anterior con los filtros nuevos
  const filters = JSON.stringify([tab, season, search, sort, scope]);
  const [previousFilters, setPreviousFilters] = useState(filters);
  if (filters !== previousFilters) {
    setPreviousFilters(filters);
    setPosition(START);
  }

  const limit = isMobile ? MOBILE_STEP : PER_PAGE[tab];
  const previousItems = isMobile ? loaded : [];
  const offset = isMobile ? previousItems.length : (page - 1) * limit;

  const { data, error, loading, reload } = useApi(
    async (signal) => {
      const result = await REQUESTS[tab]({ q: search, season, sort, scope, limit, offset }, { signal });
      return { ...result, tab, search };
    },
    [tab, season, search, sort, scope, limit, offset],
  );

  // Mientras llega otra respuesta se siguen viendo los datos anteriores, pero nunca los de la otra pestaña
  const current = data?.tab === tab ? data : null;
  // En móvil solo se añade el tramo que toca (si no, se repetiría el anterior mientras llega)
  const isNextChunk = !isMobile || current?.offset === offset;
  const items = [...previousItems, ...((isNextChunk && current?.items) || [])];

  return {
    data: current,
    // Temporadas del desplegable: de la última respuesta, sea de la pestaña que sea (son las mismas en las dos),
    // para que al cambiar de pestaña no se quede un instante sin opciones
    seasons: data?.seasons ?? [],
    shownSeason: data?.season,
    items,
    error,
    loading,
    reload,
    page,
    totalPages: current ? Math.ceil(current.total / PER_PAGE[tab]) : 0,
    setPage: (value) => setPosition({ page: value, loaded: [] }),
    hasMore: Boolean(current) && items.length < current.total,
    loadMore: () => setPosition({ page: 1, loaded: items }),
  };
}
