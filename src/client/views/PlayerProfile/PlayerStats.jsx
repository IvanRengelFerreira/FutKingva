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
      detail: stats?.xg != null ? `xG ${formatNumber(stats.xg, 1)}` : null,
      fill: clampGauge(stats?.goals, 25),
    },
    {
      label: 'Asistencias',
      value: formatNumber(stats?.assists),
      tone: 'gold',
      detail: formatRank(ranks?.assists),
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

  const items = isMobile ? mobileStats(stats) : desktopStats(stats, ranks);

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
