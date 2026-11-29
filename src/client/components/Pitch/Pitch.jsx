import Avatar from '../Avatar/Avatar.jsx';
import Rating from '../Rating/Rating.jsx';
import plusIcon from '../../assets/icon-plus.svg';
import { useTheme } from '../../context/ThemeContext.jsx';
import { DEFAULT_FORMATION, FORMATIONS, POSITION_NAMES, slotPosition } from '../../../shared/formations.js';
import './Pitch.css';

// Campo de fútbol con el once colocado según la formación (equipo ideal), adaptado al diseño activo:
// césped clásico, focos nocturnos (Broadcast), pizarra de cal (Editorial) o carriles de posición (Scouting).
export default function Pitch({
  formation = DEFAULT_FORMATION,
  players = [],
  activeSlot,
  onSlotClick,
  className = '',
}) {
  const { theme } = useTheme();
  const layout = FORMATIONS[formation] ?? FORMATIONS[DEFAULT_FORMATION];
  const playerBySlot = Object.fromEntries(players.map((entry) => [entry.slot, entry.player ?? null]));

  return (
    <div className={`pitch ${className}`.trim()}>
      <PitchSurface theme={theme} formation={formation} />

      <ul className="pitch__slots" aria-label={`Once ideal en ${formation}`}>
        {Object.entries(layout).map(([slot, [x, y]]) => (
          <li key={slot} className="pitch__slot" style={{ '--x': `${x}%`, '--y': `${y}%` }}>
            <PitchSlot
              theme={theme}
              slot={slot}
              player={playerBySlot[slot]}
              active={slot === activeSlot}
              onClick={onSlotClick && (() => onSlotClick(slot))}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PitchSurface({ theme, formation }) {
  if (theme === 'broadcast') {
    return (
      <svg className="pitch__lines" viewBox="0 0 860 680" preserveAspectRatio="none" aria-hidden="true">
        <rect className="pitch__net" x="376" y="4" width="108" height="14" rx="2" />
        <rect className="pitch__net" x="376" y="662" width="108" height="14" rx="2" />
        <rect className="pitch__stroke" x="18" y="18" width="824" height="644" rx="3" />
        <line className="pitch__stroke" x1="18" y1="340" x2="842" y2="340" />
        <circle className="pitch__stroke" cx="430" cy="340" r="74" />
        <circle className="pitch__spot" cx="430" cy="340" r="3.5" />
        <rect className="pitch__stroke" x="266" y="18" width="328" height="102" />
        <rect className="pitch__stroke" x="352" y="18" width="156" height="40" />
        <circle className="pitch__spot" cx="430" cy="90" r="3" />
        <path className="pitch__stroke" d="M 378 120 A 64 54 0 0 0 482 120" />
        <rect className="pitch__stroke" x="266" y="560" width="328" height="102" />
        <rect className="pitch__stroke" x="352" y="622" width="156" height="40" />
        <circle className="pitch__spot" cx="430" cy="590" r="3" />
        <path className="pitch__stroke" d="M 378 560 A 64 54 0 0 1 482 560" />
        <path className="pitch__stroke" d="M 18 32 A 14 14 0 0 0 32 18" />
        <path className="pitch__stroke" d="M 828 18 A 14 14 0 0 0 842 32" />
        <path className="pitch__stroke" d="M 18 648 A 14 14 0 0 1 32 662" />
        <path className="pitch__stroke" d="M 828 662 A 14 14 0 0 1 842 648" />
      </svg>
    );
  }

  if (theme === 'editorial') {
    return (
      <svg className="pitch__diagram" viewBox="0 0 860 680" preserveAspectRatio="none" aria-hidden="true">
        <line x1="232" y1="20" x2="232" y2="660" className="pitch__guide" />
        <line x1="628" y1="20" x2="628" y2="660" className="pitch__guide" />
        <line x1="22" y1="233" x2="838" y2="233" className="pitch__guide" />
        <line x1="22" y1="447" x2="838" y2="447" className="pitch__guide" />
        <rect x="22" y="20" width="816" height="640" className="pitch__chalk" />
        <line x1="22" y1="340" x2="838" y2="340" className="pitch__chalk" />
        <circle cx="430" cy="340" r="76" className="pitch__chalk" />
        <circle cx="430" cy="340" r="3.5" className="pitch__chalk-spot" />
        <rect x="256" y="20" width="348" height="104" className="pitch__chalk" />
        <rect x="348" y="20" width="164" height="38" className="pitch__chalk" />
        <rect x="392" y="12" width="76" height="8" className="pitch__chalk-goal" />
        <circle cx="430" cy="94" r="3" className="pitch__chalk-spot" />
        <path d="M 374 124 A 66 66 0 0 0 486 124" className="pitch__chalk" />
        <rect x="256" y="556" width="348" height="104" className="pitch__chalk" />
        <rect x="348" y="622" width="164" height="38" className="pitch__chalk" />
        <rect x="392" y="660" width="76" height="8" className="pitch__chalk-goal" />
        <circle cx="430" cy="586" r="3" className="pitch__chalk-spot" />
        <path d="M 374 556 A 66 66 0 0 1 486 556" className="pitch__chalk" />
        <path d="M 22 36 A 16 16 0 0 0 38 20" className="pitch__chalk" />
        <path d="M 822 20 A 16 16 0 0 0 838 36" className="pitch__chalk" />
        <path d="M 38 660 A 16 16 0 0 0 22 644" className="pitch__chalk" />
        <path d="M 838 644 A 16 16 0 0 0 822 660" className="pitch__chalk" />
      </svg>
    );
  }

  if (theme === 'scouting') {
    return (
      <div className="pitch__lines" aria-hidden="true">
        <svg className="pitch__blueprint" viewBox="0 0 860 680" preserveAspectRatio="none">
          <line className="pitch__corridor" x1="184" y1="16" x2="184" y2="664" />
          <line className="pitch__corridor" x1="326" y1="16" x2="326" y2="664" />
          <line className="pitch__corridor" x1="534" y1="16" x2="534" y2="664" />
          <line className="pitch__corridor" x1="676" y1="16" x2="676" y2="664" />
          <line className="pitch__zone-line" x1="18" y1="232" x2="842" y2="232" />
          <line className="pitch__zone-line" x1="18" y1="448" x2="842" y2="448" />
          <rect className="pitch__stroke" x="18" y="16" width="824" height="648" rx="3" />
          <line className="pitch__stroke" x1="18" y1="340" x2="842" y2="340" />
          <circle className="pitch__stroke" cx="430" cy="340" r="74" />
          <circle className="pitch__spot" cx="430" cy="340" r="3.5" />
          <rect className="pitch__stroke" x="268" y="16" width="324" height="106" />
          <rect className="pitch__stroke" x="354" y="16" width="152" height="40" />
          <circle className="pitch__spot" cx="430" cy="88" r="3" />
          <path className="pitch__stroke" d="M 378 122 A 58 58 0 0 0 482 122" />
          <rect className="pitch__stroke" x="268" y="558" width="324" height="106" />
          <rect className="pitch__stroke" x="354" y="624" width="152" height="40" />
          <circle className="pitch__spot" cx="430" cy="592" r="3" />
          <path className="pitch__stroke" d="M 378 558 A 58 58 0 0 1 482 558" />
          <path className="pitch__stroke" d="M 18 30 A 14 14 0 0 0 32 16" />
          <path className="pitch__stroke" d="M 828 16 A 14 14 0 0 0 842 30" />
          <path className="pitch__stroke" d="M 18 650 A 14 14 0 0 1 32 664" />
          <path className="pitch__stroke" d="M 828 664 A 14 14 0 0 1 842 650" />
          <text className="pitch__annotation" x="30" y="34">
            ZONA 3 // FINALIZACIÓN
          </text>
          <text className="pitch__annotation" x="30" y="250">
            ZONA 2 // PROGRESIÓN
          </text>
          <text className="pitch__annotation" x="30" y="466">
            ZONA 1 // INICIO
          </text>
          <text className="pitch__annotation pitch__annotation--right" x="830" y="34">{`SISTEMA // ${formation}`}</text>
          <text className="pitch__lane-tag" x="255" y="654">
            PASILLO INT.
          </text>
          <text className="pitch__lane-tag" x="430" y="654">
            EJE CENTRAL
          </text>
          <text className="pitch__lane-tag" x="605" y="654">
            PASILLO INT.
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="pitch__lines" aria-hidden="true">
      <span className="pitch__halfway" />
      <span className="pitch__circle" />
      <span className="pitch__box pitch__box--top" />
      <span className="pitch__box pitch__box--bottom" />
      <span className="pitch__goal-area pitch__goal-area--top" />
      <span className="pitch__goal-area pitch__goal-area--bottom" />
    </div>
  );
}

function PitchSlot({ theme, slot, player, active, onClick }) {
  const position = slotPosition(slot);
  const positionName = `${POSITION_NAMES[position] ?? position} (${position})`;
  const teamColor = player?.team?.color;
  const Tag = onClick ? 'button' : 'div';
  const classes = `pitch__player ${player ? '' : 'pitch__player--empty'} ${active ? 'pitch__player--active' : ''}`;

  const isClassic = theme === 'classic';
  const avatarSize = isClassic ? 58 : 56;
  const plusSize = isClassic ? 24 : theme === 'scouting' ? 20 : 22;

  return (
    <Tag
      className={classes.replace(/\s+/g, ' ').trim()}
      {...(onClick && { type: 'button', onClick, 'aria-pressed': active })}
      aria-label={player ? `${positionName}: ${player.name}` : `${positionName}: vacía, añadir jugador`}
      style={teamColor ? { '--team-color': teamColor } : undefined}
    >
      {player ? (
        <span className="pitch__token">
          <Avatar
            name={player.name}
            src={player.photoUrl}
            size={avatarSize}
            color={isClassic ? undefined : teamColor}
            className="pitch__avatar"
          />
          {theme === 'scouting' && player.number != null && (
            <span className="pitch__dorsal" aria-hidden="true">
              #{player.number}
            </span>
          )}
          <Rating value={player.rating} size="sm" className="pitch__rating" />
        </span>
      ) : (
        <span className="pitch__token pitch__add">
          <img src={plusIcon} alt="" width={plusSize} height={plusSize} />
        </span>
      )}
      {theme === 'broadcast' ? (
        <span className="pitch__plate">
          <span className="pitch__name">{player ? (player.shortName ?? player.name) : 'Añadir'}</span>
          <span className="pitch__position">{position}</span>
        </span>
      ) : (
        <>
          <span className="pitch__name">{player ? player.name : 'Añadir'}</span>
          <span className="pitch__position">{position}</span>
        </>
      )}
    </Tag>
  );
}
