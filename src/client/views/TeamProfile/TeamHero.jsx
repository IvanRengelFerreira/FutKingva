import { useLocation } from 'react-router';
import Crest from '../../components/Crest/Crest.jsx';
import FormGuide from '../../components/FormGuide/FormGuide.jsx';
import Button from '../../components/Button/Button.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useSession } from '../../context/SessionContext.jsx';
import { useUserData } from '../../context/UserDataContext.jsx';
import starIcon from '../../assets/icon-star.svg';
import { seasonQuery } from '../../utils/season.js';

// Cabecera de la ficha de equipo: escudo grande, liga y puesto, nombre, estadio · entrenador · fundación,
// forma y los botones «Seguir equipo» y «Ver clasificación».
export default function TeamHero({ team, row, table, season }) {
  const { theme } = useTheme();
  const { user } = useSession();
  const { pathname, search } = useLocation();
  const { favoriteTeams, toggleFavoriteTeam } = useUserData();
  const following = Boolean(user) && favoriteTeams.includes(team.id);

  const competition = season && !season.isCurrent ? `${team.competition} ${season.label}` : team.competition;
  // Sin fila en una clasificación con equipos, el equipo no jugó LaLiga esa temporada (p. ej. estaba en Segunda).
  // Con la tabla aún vacía (antes de la primera jornada) no se sabe: solo la competición
  const eyebrow = row
    ? `${competition} · ${row.position}.º`
    : table?.length
      ? `No juega ${team.competition}${season ? ` en ${season.label}` : ''}`
      : competition;
  const coachSurname = team.coach?.split(' ').at(-1);
  const meta = [
    team.venue,
    team.coach && `Entrenador: ${team.coach}`,
    team.founded && `Fundado en ${team.founded}`,
  ].filter(Boolean);
  const metaShort = [team.venue, coachSurname].filter(Boolean);

  const followProps = user
    ? { onClick: () => toggleFavoriteTeam(team.id), 'aria-pressed': following }
    : { to: '/acceso', state: { from: pathname + search } };

  const isBroadcast = theme === 'broadcast';
  const heroStyle =
    isBroadcast && team.color ? { '--team-color': team.color, '--team-primary': team.color } : undefined;

  return (
    <header className="team-hero" style={heroStyle}>
      {isBroadcast && (
        <span className="team-hero__watermark" aria-hidden="true">
          {team.founded ? `${team.code} · ${team.founded}` : team.code}
        </span>
      )}

      <Crest team={team} size={isBroadcast ? 124 : 128} className="team-hero__crest team-hero__crest--desktop" />
      <Crest team={team} size={isBroadcast ? 90 : 92} className="team-hero__crest team-hero__crest--mobile" />

      <div className="team-hero__text">
        <p className="team-hero__eyebrow">{eyebrow}</p>
        <h1 className="team-hero__name">{team.name}</h1>
        {meta.length > 0 && (
          <p className="team-hero__meta">
            <span className="team-profile__desktop">{meta.join('  ·  ')}</span>
            <span className="team-profile__mobile">{metaShort.join(' · ')}</span>
          </p>
        )}
        {row && (
          <div className="team-hero__form">
            <span className="team-hero__form-label">Forma</span>
            <FormGuide form={row.form} size={24} className="team-profile__desktop" />
            <FormGuide form={row.form} size={20} className="team-profile__mobile" />
          </div>
        )}
      </div>

      <div className="team-hero__actions">
        <Button variant="secondary" className="team-hero__button" {...followProps}>
          <img src={starIcon} alt="" width="16" height="16" />
          <span className="team-profile__desktop">{following ? 'Siguiendo' : 'Seguir equipo'}</span>
          <span className="team-profile__mobile">{following ? 'Siguiendo' : 'Seguir'}</span>
        </Button>
        <Button to={`/clasificaciones${seasonQuery(season)}`} className="team-hero__button">
          <span className="team-profile__desktop">Ver clasificación</span>
          <span className="team-profile__mobile">Clasificación</span>
        </Button>
      </div>
    </header>
  );
}
