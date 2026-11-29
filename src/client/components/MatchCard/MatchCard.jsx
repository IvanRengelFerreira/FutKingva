import Crest from '../Crest/Crest.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import './MatchCard.css';

// Tarjeta de un partido en juego: competición, minuto, escudos, marcador y barra de progreso
// (con escala de telemetría 0'/45'/90' en Scouting Lab y colores de club en Broadcast Matchday).
const SHORT_COMPETITIONS = { 'Premier League': 'Premier' };
const MATCH_MINUTES = 90;
const HALFTIME_MINUTE = 45;
const PAUSED_LABEL = 'Descanso';
const LIVE_LABEL = 'En juego';
const MINUTE_TICKS = [16.67, 33.33, 50, 66.67, 83.33]; // 15', 30', 45', 60', 75'
const UNKNOWN_TEAM = { name: 'Equipo desconocido', shortName: '?' }; // Si la API no trae el equipo

function minuteText(match) {
  if (match.status === 'PAUSED') {
    return { label: PAUSED_LABEL, aria: PAUSED_LABEL.toLowerCase(), minute: match.minute ?? HALFTIME_MINUTE };
  }
  if (match.minute != null) {
    return { label: `${match.minute}'`, aria: `minuto ${match.minute}`, minute: match.minute };
  }
  return { label: LIVE_LABEL, aria: LIVE_LABEL.toLowerCase(), minute: 0 };
}

export default function MatchCard({ match, className = '' }) {
  const { theme } = useTheme();
  const home = match.homeTeam ?? UNKNOWN_TEAM;
  const away = match.awayTeam ?? UNKNOWN_TEAM;
  const [homeGoals, awayGoals] = match.score ?? [0, 0];
  const { label: minuteLabel, aria: minuteAria, minute } = minuteText(match);
  const progress = Math.min(100, (minute / MATCH_MINUTES) * 100);
  const shortCompetition = SHORT_COMPETITIONS[match.competition];

  const cardStyle =
    theme === 'broadcast'
      ? {
          '--home-color': home.color ?? '#14B87A',
          '--away-color': away.color ?? '#F5C542',
        }
      : undefined;

  return (
    <article
      className={`match-card ${className}`.trim()}
      style={cardStyle}
      aria-label={`${home.name} ${homeGoals}, ${away.name} ${awayGoals}. ${match.competition}, ${minuteAria}`}
    >
      <div className="match-card__top">
        <span className="match-card__competition">
          {shortCompetition ? (
            <>
              <span className="match-card__long">{match.competition}</span>
              <span className="match-card__short">{shortCompetition}</span>
            </>
          ) : (
            match.competition
          )}
        </span>
        <span className="match-card__minute">
          <span className="match-card__dot" aria-hidden="true" />
          {minuteLabel}
        </span>
      </div>

      <div className="match-card__score-row" aria-hidden="true">
        <span className={theme === 'broadcast' ? 'match-card__team match-card__team--home' : 'match-card__team'}>
          <Crest team={match.homeTeam} size={40} className="match-card__crest" />
          <span className="match-card__team-name">{home.shortName}</span>
        </span>
        <span className="match-card__score">
          {homeGoals} – {awayGoals}
        </span>
        <span className={theme === 'broadcast' ? 'match-card__team match-card__team--away' : 'match-card__team'}>
          <Crest team={match.awayTeam} size={40} className="match-card__crest" />
          <span className="match-card__team-name">{away.shortName}</span>
        </span>
      </div>

      {theme === 'scouting' ? (
        <div className="match-card__telemetry" aria-hidden="true">
          <div className="match-card__progress" style={{ '--progress': `${progress}%` }}>
            <span className="match-card__progress-fill" />
            {MINUTE_TICKS.map((tick) => (
              <span
                key={tick}
                className={`match-card__tick${tick === 50 ? ' match-card__tick--half' : ''}`}
                style={{ left: `${tick}%` }}
              />
            ))}
          </div>
          <div className="match-card__scale">
            <span>0&apos;</span>
            <span>45&apos;</span>
            <span>90&apos;</span>
          </div>
        </div>
      ) : (
        <div className="match-card__progress" style={{ '--progress': `${progress}%` }} aria-hidden="true">
          <span className="match-card__progress-fill" />
        </div>
      )}
    </article>
  );
}
