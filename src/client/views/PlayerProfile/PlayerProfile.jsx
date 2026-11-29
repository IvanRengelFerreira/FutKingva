import { useParams, useSearchParams } from 'react-router';
import Breadcrumbs from '../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../components/Button/Button.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import { useApi } from '../../services/useApi.js';
import { getPlayer } from '../../services/players.js';
import PlayerHero from './PlayerHero.jsx';
import PlayerStats from './PlayerStats.jsx';
import PerformanceChart from './PerformanceChart.jsx';
import LastMatches from './LastMatches.jsx';
import useIsMobile from '../../hooks/useIsMobile.js';
import './PlayerProfile.css';
import SeasonNotFound from '../../components/SeasonNotFound/SeasonNotFound.jsx';
import { isSeasonError, seasonQuery } from '../../utils/season.js';

// 04 · Ficha de jugador: cabecera con valoración, indicadores de la temporada, gráfico de
// rendimiento por jornada y últimos partidos. Pública. El jugador sale del id de la dirección
// (/jugadores/2354) y sus datos, de la API (GET /api/players/2354).
// Diseño: Figma › Mockups › 04 · Ficha de jugador
// https://www.figma.com/design/jxq2ktu8XWk06sm5n6F8CP?node-id=45-221

// key={playerId}: al pasar de un jugador a otro, la página empieza de cero.
// La temporada va en la dirección (?season=2024), como en Árbitros: así 02 · Equipos y jugadores abre la ficha en
// la temporada que se está viendo; sin ?season, la actual.
export default function PlayerProfile() {
  const { playerId } = useParams();
  return <PlayerPage key={playerId} playerId={playerId} />;
}

function PlayerPage({ playerId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const season = searchParams.get('season') ?? ''; // '' = temporada actual (la elige el servidor)
  const { data, error, loading, reload } = useApi(
    (signal) => getPlayer(playerId, { query: { season }, signal }),
    [playerId, season],
  );

  // Solo la primera carga: al cambiar de temporada se sigue viendo la ficha hasta que llegan los datos nuevos
  if (loading && !data) return <LoadingState label="Cargando jugador…" />;
  // 400 (dirección sin número) o 404 (no existe): la página de «no encontrado», no el aviso de error
  // ?season=abc o un año sin datos: la ficha existe, lo que falla es la temporada
  if (isSeasonError(error)) return <SeasonNotFound to={`/jugadores/${playerId}`} />;
  if ([400, 404].includes(error?.status)) return <PlayerNotFound playerId={playerId} />;
  if (error) return <ErrorState error={error} title="No se ha podido cargar el jugador" onRetry={reload} />;
  const changeSeason = (year) => setSearchParams({ season: year }, { replace: true });
  return <PlayerContent data={data} onSeasonChange={changeSeason} />;
}

function PlayerContent({ data, onSeasonChange }) {
  const isMobile = useIsMobile();
  const { player, team, season, seasons, stats, ranks, lastMatches } = data;

  const breadcrumbs = [
    { label: 'Equipos y jugadores', shortLabel: 'Equipos', to: '/equipos' },
    ...(team ? [{ label: team.name, to: `/equipos/${team.id}${seasonQuery(season)}` }] : []),
    { label: player.name },
  ];

  return (
    <section className="page player-profile">
      <Breadcrumbs items={breadcrumbs} />
      <PlayerHero player={player} team={team} stats={stats} ranks={ranks} isMobile={isMobile} />
      <PlayerStats player={player} season={season} stats={stats} ranks={ranks} isMobile={isMobile} />
      <div className="player-profile__columns">
        <PerformanceChart
          player={player}
          season={season}
          seasons={seasons}
          lastMatches={lastMatches}
          onSeasonChange={onSeasonChange}
          isMobile={isMobile}
        />
        <LastMatches team={team} season={season} lastMatches={lastMatches} isMobile={isMobile} />
      </div>
    </section>
  );
}

function PlayerNotFound({ playerId }) {
  return (
    <section className="page player-profile">
      <Breadcrumbs
        items={[
          { label: 'Equipos y jugadores', shortLabel: 'Equipos', to: '/equipos' },
          { label: 'Jugador no encontrado' },
        ]}
      />
      <div className="player-missing">
        <h1 className="player-missing__title">Jugador no encontrado</h1>
        <p className="player-missing__text">No tenemos ningún jugador con la dirección «{playerId}».</p>
        <Button to="/equipos">Volver a Equipos y jugadores</Button>
      </div>
    </section>
  );
}
