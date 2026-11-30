import { useTheme } from '../../context/ThemeContext.jsx';
import { MISSING, formatNumber, formatPercent, formatRank } from './format.js';

function clampGauge(value, max) {
  if (value == null || !max || value <= 0) return 0;
  return Math.min(100, Math.max(8, Math.round((value / max) * 100)));
}

// Indicadores de la temporada: los del mockup (con micro-barra de telemetría en Scouting Lab).
function desktopStats(stats, ranks) {
  const cards = totalCards(stats);
  return [
    {
      label: 'Partidos',
      value: formatNumber(stats?.played),
      detail: stats?.minutes != null ? `${formatNumber(stats.minutes)} minutos` : null,
      fill: clampGauge(stats?.played, 38),
    },
    {
      label: 'Goles',
      value: formatNumber(stats?.goals),
      detail: goalsDetail(stats),
      fill: clampGauge(stats?.goals, 25),
    },
    {
      label: 'Asistencias',
      value: formatNumber(stats?.assists),
      tone: 'gold',
      detail: formatRank(ranks?.assists, 'asistencias'),
      fill: clampGauge(stats?.assists, 15),
    },
    {
      label: 'Precisión pase',
      value: formatPercent(stats?.passAccuracy),
      tone: 'win',
      detail: null,
      fill: clampGauge(stats?.passAccuracy, 100),
    },
    {
      label: 'Pases clave',
      value: formatNumber(stats?.keyPasses),
      detail: null,
      fill: clampGauge(stats?.keyPasses, 60),
    },
    {
      label: 'Tarjetas',
      value: formatNumber(cards),
      detail: cardsDetail(stats),
      fill: clampGauge(cards, 10),
    },
  ];
}

// «xG 15,5 · 34 tiros a puerta» (lo que haya de los dos)
function goalsDetail(stats) {
  const parts = [];
  if (stats?.xg != null) parts.push(`xG ${formatNumber(stats.xg, 1)}`);
  if (stats?.shotsOnTarget != null) parts.push(`${formatNumber(stats.shotsOnTarget)} tiros a puerta`);
  return parts.length ? parts.join(' · ') : null;
}

// Porteros: goles, asistencias y xG casi siempre son 0, así que se enseña lo que sí dice algo de ellos.
// La BD no tiene paradas ni goles encajados por jugador.
function goalkeeperStats(stats, ranks) {
  const cards = totalCards(stats);
  return [
    { label: 'Partidos', value: formatNumber(stats?.played), detail: null, fill: clampGauge(stats?.played, 38) },
    {
      label: 'Titularidades',
      value: formatNumber(stats?.starts),
      detail: null,
      fill: clampGauge(stats?.starts, 38),
    },
    {
      label: 'Minutos',
      value: formatNumber(stats?.minutes),
      detail: null,
      fill: clampGauge(stats?.minutes, 3420),
    },
    {
      label: 'Precisión pase',
      value: formatPercent(stats?.passAccuracy),
      tone: 'win',
      detail: null,
      fill: clampGauge(stats?.passAccuracy, 100),
    },
    {
      label: 'Valoración',
      value: formatNumber(stats?.rating, 1),
      tone: 'gold',
      detail: formatRank(ranks?.rating, 'valoración'),
      fill: clampGauge(stats?.rating, 10),
    },
    { label: 'Tarjetas', value: formatNumber(cards), detail: cardsDetail(stats), fill: clampGauge(cards, 10) },
  ];
}

function totalCards(stats) {
  if (stats?.yellowCards == null && stats?.redCards == null) return null;
  return (stats.yellowCards ?? 0) + (stats.redCards ?? 0);
}

function cardsDetail(stats) {
  if (totalCards(stats) == null) return null;
  const yellow = stats.yellowCards ?? 0;
  const red = stats.redCards ?? 0;
  return `${yellow} ${yellow === 1 ? 'amarilla' : 'amarillas'} · ${red} ${red === 1 ? 'roja' : 'rojas'}`;
}

function mobileStats(stats) {
  return [
    { label: 'Partidos', value: formatNumber(stats?.played), fill: clampGauge(stats?.played, 38) },
    { label: 'Goles', value: formatNumber(stats?.goals), fill: clampGauge(stats?.goals, 25) },
    { label: 'Asist.', value: formatNumber(stats?.assists), tone: 'gold', fill: clampGauge(stats?.assists, 15) },
    { label: 'Minutos', value: formatNumber(stats?.minutes), fill: clampGauge(stats?.minutes, 3420) },
    { label: 'xG', value: formatNumber(stats?.xg, 1), fill: clampGauge(stats?.xg, 20) },
    {
      label: 'Pase',
      value: formatPercent(stats?.passAccuracy),
      tone: 'win',
      fill: clampGauge(stats?.passAccuracy, 100),
    },
  ];
}

export default function PlayerStats({ player, season, stats, ranks, isMobile }) {
  const { theme } = useTheme();

  if (!stats) {
    return (
      <div className="player-card">
        <p className="player-card__empty">
          No hay estadísticas de {player.name} en la temporada {season.label}.
        </p>
      </div>
    );
  }

  const isGoalkeeper = player.positionGroup === 'GOALKEEPER';
  const desktopItems = isGoalkeeper ? goalkeeperStats(stats, ranks) : desktopStats(stats, ranks);
  const items = isMobile ? (isGoalkeeper ? goalkeeperStats(stats, ranks) : mobileStats(stats)) : desktopItems;

  return (
    <ul className="player-stats" aria-label="Indicadores de la temporada">
      {items.map((stat) => (
        <li key={stat.label} className={`player-stat player-stat--${stat.tone ?? 'default'}`}>
          <span className="player-stat__value">{stat.value}</span>
          <span className="player-stat__label">{stat.label}</span>
          {!isMobile && <span className="player-stat__detail">{stat.detail ?? MISSING}</span>}
          {theme === 'scouting' && (
            <span className="player-stat__meter" aria-hidden="true">
              <span style={{ width: `${stat.fill}%` }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
