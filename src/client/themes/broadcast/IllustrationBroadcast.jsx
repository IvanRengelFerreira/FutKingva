import { useId } from 'react';
import { toKey } from '../../utils/text.js';

// Grafismo dibujado en SVG para los artículos (Broadcast Matchday):
//   Táctica → pizarra televisiva en perspectiva con red de pases y placa de telemetría
//   Crónica → videomarcador de estadio nocturno con haces de focos y pastilla de estado
//   Previa  → duelo diagonal dividido con colores de club, placas o escudos de la API y barra VS
//   Datos   → telemetría televisiva con rejilla, barras graduadas y curva de tendencia
const GEOMETRY = {
  card: { width: 436, height: 200, isCard: true },
  thumb: { width: 96, height: 84, isCard: false },
};

export default function IllustrationBroadcast({ type, size = 'card', className = '', ...props }) {
  const key = toKey(type);
  const Drawing = DRAWINGS[key] ?? TacticsDrawing;
  const geo = GEOMETRY[size] ?? GEOMETRY.card;

  return (
    <div
      className={`illustration illustration--${size} illustration--${key} ${className}`.trim()}
      role="img"
      aria-label={label(key, props)}
    >
      <svg
        className="illustration__svg"
        viewBox={`0 0 ${geo.width} ${geo.height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <Drawing geo={geo} {...props} />
      </svg>
    </div>
  );
}

/* Táctica: pizarra televisiva en perspectiva con red de pases, radar de foco y marcador de dato */
function TacticsDrawing({ geo, stat }) {
  const uid = useId().replace(/:/g, '');
  if (!geo.isCard) {
    return (
      <>
        <rect x="6" y="7" width="84" height="70" rx="2" className="illustration__pitch-frame" />
        <line x1="48" y1="7" x2="48" y2="77" className="illustration__pitch-line" />
        <circle cx="48" cy="42" r="14" className="illustration__pitch-line" />
        <line x1="34" y1="7" x2="34" y2="77" className="illustration__zone-grid" />
        <line x1="62" y1="7" x2="62" y2="77" className="illustration__zone-grid" />
        <path d="M18 62 L38 44 L56 50 L76 22" className="illustration__pass-net" />
        <circle cx="38" cy="44" r="7" className="illustration__spotlight-ring" />
        <circle cx="18" cy="62" r="3" className="illustration__node" />
        <circle cx="38" cy="44" r="3.5" className="illustration__node illustration__node--gold" />
        <circle cx="56" cy="50" r="3" className="illustration__node" />
        <circle cx="76" cy="22" r="3.5" className="illustration__node illustration__node--gold" />
      </>
    );
  }

  return (
    <>
      <defs>
        <radialGradient id={`tac-glow-${uid}`} cx="50%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#14B87A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#070A0D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="436" height="200" fill={`url(#tac-glow-${uid})`} />

      {/* Campo en perspectiva isométrica de análisis TV */}
      <polygon points="48,24 388,24 418,182 18,182" className="illustration__pitch-surface" />
      <polygon points="48,24 388,24 418,182 18,182" className="illustration__pitch-frame" />

      {/* Rejilla de carriles y zonas tácticas */}
      <line x1="161" y1="24" x2="151" y2="182" className="illustration__zone-grid" />
      <line x1="275" y1="24" x2="285" y2="182" className="illustration__zone-grid" />
      <line x1="38" y1="76" x2="398" y2="76" className="illustration__zone-grid" />
      <line x1="28" y1="129" x2="408" y2="129" className="illustration__zone-grid" />

      {/* Medio campo, círculo central y áreas */}
      <line x1="218" y1="24" x2="218" y2="182" className="illustration__pitch-line" />
      <ellipse cx="218" cy="103" rx="44" ry="26" className="illustration__pitch-line" />
      <polygon points="40,64 96,64 90,142 25,142" className="illustration__pitch-line" />
      <polygon points="396,64 340,64 346,142 411,142" className="illustration__pitch-line" />

      {/* Red de pases secundaria */}
      <path d="M82 146 L154 96 L208 134 L154 96 L246 72 L208 134" className="illustration__pass-secondary" />

      {/* Vector principal progresivo iluminado */}
      <path d="M82 146 L154 96 L246 72 L334 52" className="illustration__pass-net" />
      <polygon points="340,50 327,48 331,59" fill="#F5C542" />

      {/* Anillo de foco sobre el organizador */}
      <ellipse cx="154" cy="96" rx="24" ry="14" className="illustration__spotlight-pulse" />
      <ellipse cx="154" cy="96" rx="14" ry="8.5" className="illustration__spotlight-ring" />

      {/* Nodos de jugadores */}
      {[
        [82, 146, false],
        [154, 96, true],
        [208, 134, false],
        [246, 72, true],
        [334, 52, true],
      ].map(([cx, cy, keyNode]) => (
        <g key={`${cx}-${cy}`}>
          <circle
            cx={cx}
            cy={cy}
            r={keyNode ? 6.5 : 5}
            className={`illustration__node${keyNode ? ' illustration__node--gold' : ''}`}
          />
          <circle cx={cx} cy={cy} r="2.2" fill="#070A0D" />
        </g>
      ))}

      {/* Placa televisiva de estadística destacada */}
      {stat && (
        <g transform="translate(302, 108)">
          <polygon points="8,0 116,0 108,62 0,62" className="illustration__stat-bug" />
          <polygon points="8,0 116,0 114,16 6,16" fill="#F5C542" />
          <text x="61" y="8.5" className="illustration__stat-bug-label">
            TELEMETRÍA
          </text>
          <text x="58" y="40" className="illustration__stat-bug-value">
            {stat}
          </text>
        </g>
      )}
    </>
  );
}

/* Crónica: videomarcador de estadio nocturno con haces de focos y barra FT */
function ChronicleDrawing({ geo, score = '2 – 1', caption = 'FINAL' }) {
  const uid = useId().replace(/:/g, '');
  if (!geo.isCard) {
    return (
      <>
        <polygon points="0,0 38,0 60,84 18,84" fill="#14B87A" fillOpacity="0.14" />
        <polygon points="96,0 58,0 36,84 78,84" fill="#F5C542" fillOpacity="0.12" />
        <rect x="8" y="16" width="80" height="40" rx="3" className="illustration__jumbotron" />
        <text className="illustration__score" x="48" y="37" fontSize="24">
          {score}
        </text>
        <text className="illustration__caption" x="48" y="70" fontSize="7.5">
          {caption}
        </text>
      </>
    );
  }

  return (
    <>
      <defs>
        <linearGradient id={`beam-a-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14B87A" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#14B87A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`beam-b-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5C542" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F5C542" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Haces de luz de los focos del estadio */}
      <polygon points="36,0 112,0 196,200 78,200" fill={`url(#beam-a-${uid})`} />
      <polygon points="400,0 324,0 240,200 358,200" fill={`url(#beam-b-${uid})`} />
      <line x1="0" y1="176" x2="436" y2="176" stroke="#14B87A" strokeOpacity="0.28" strokeWidth="1.5" />

      {/* Marco del videomarcador TV */}
      <polygon points="74,30 370,30 360,136 64,136" className="illustration__jumbotron" />
      <polygon points="74,30 370,30 368,48 72,48" fill="#0E6245" fillOpacity="0.7" />
      <text x="221" y="39.5" className="illustration__jumbotron-kicker">
        MARCADOR OFICIAL · FT
      </text>

      <text className="illustration__score" x="218" y="94" fontSize="64">
        {score}
      </text>

      {/* Pastilla inferior del estado del partido */}
      <polygon points="142,148 298,148 293,170 137,170" className="illustration__status-pill" />
      <text className="illustration__caption" x="218" y="159.5" fontSize="11">
        {caption}
      </text>
    </>
  );
}

/* Placa televisiva de equipo (scorebug limpio con color del club, escudo oficial o siglas) */
function DuelPlacard({ team, x, y, width, height }) {
  const color = team?.color ?? '#14B87A';
  const code = team?.code ?? '?';
  const skew = Math.round(height * 0.14);
  const halfW = width / 2;
  const halfH = height / 2;
  const x1 = x - halfW + skew;
  const x2 = x + halfW + skew;
  const x3 = x + halfW - skew;
  const x4 = x - halfW - skew;
  const yTop = y - halfH;
  const yBot = y + halfH;
  const stripeH = Math.max(3, Math.round(height * 0.14));

  return (
    <g>
      <polygon
        points={`${x1},${yTop} ${x2},${yTop} ${x3},${yBot} ${x4},${yBot}`}
        fill="#090E13"
        fillOpacity="0.92"
        stroke="rgba(230, 242, 238, 0.24)"
        strokeWidth="1.4"
      />
      <polygon
        points={`${x1},${yTop} ${x2},${yTop} ${x2 - 2},${yTop + stripeH} ${x1 - 2},${yTop + stripeH}`}
        fill={color}
      />
      {team?.crestUrl ? (
        <image
          href={team.crestUrl}
          x={x - height * 0.28}
          y={y - height * 0.22}
          width={height * 0.56}
          height={height * 0.56}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        <text x={x} y={y + stripeH * 0.35} className="illustration__shield-code" fontSize={Math.round(height * 0.44)}>
          {code}
        </text>
      )}
    </g>
  );
}

/* Previa: duelo diagonal dividido con colores de club, placas de marcador TV y barra VS */
function PreviewDrawing({ geo, home = null, away = null }) {
  const homeTeam = typeof home === 'object' ? home : null;
  const awayTeam = typeof away === 'object' ? away : null;
  const homeColor = homeTeam?.color ?? '#0E6245';
  const awayColor = awayTeam?.color ?? '#A50044';

  if (!geo.isCard) {
    return (
      <>
        <polygon points="0,0 54,0 42,84 0,84" fill={homeColor} fillOpacity="0.28" />
        <polygon points="54,0 96,0 96,84 42,84" fill={awayColor} fillOpacity="0.28" />
        <line x1="54" y1="0" x2="42" y2="84" stroke="#F5C542" strokeWidth="2" />
        <DuelPlacard team={homeTeam} x={23} y={42} width={30} height={26} />
        <DuelPlacard team={awayTeam} x={73} y={42} width={30} height={26} />
        <polygon points="40,34 57,34 55,50 38,50" fill="#070A0D" stroke="#F5C542" strokeWidth="1" />
        <text className="illustration__vs" x="48" y="42.5" fontSize="9.5">
          VS
        </text>
      </>
    );
  }

  return (
    <>
      {/* Mitades diagonales teñidas con los colores de cada club */}
      <polygon points="0,0 236,0 200,200 0,200" fill={homeColor} fillOpacity="0.26" />
      <polygon points="236,0 436,0 436,200 200,200" fill={awayColor} fillOpacity="0.26" />

      {/* Líneas diagonales cinéticas */}
      <line x1="28" y1="0" x2="-8" y2="200" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="14" />
      <line x1="418" y1="0" x2="382" y2="200" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="14" />

      {/* Divisor diagonal relámpago en oro */}
      <line x1="236" y1="0" x2="200" y2="200" stroke="#F5C542" strokeWidth="3" />

      <DuelPlacard team={homeTeam} x={114} y={100} width={118} height={74} />
      <DuelPlacard team={awayTeam} x={322} y={100} width={118} height={74} />

      {/* Placa central VS */}
      <polygon points="196,80 244,80 238,120 190,120" fill="#070A0D" stroke="#F5C542" strokeWidth="2" />
      <text className="illustration__vs" x="217" y="100.5" fontSize="22">
        VS
      </text>
    </>
  );
}

/* Datos: telemetría televisiva con rejilla, barras graduadas y curva de tendencia */
const DEFAULT_BARS = [39, 58.5, 52, 78, 71.5, 97.5, 117];

function DataDrawing({ geo, values = DEFAULT_BARS }) {
  const max = Math.max(...values, 1);

  if (!geo.isCard) {
    const step = 10.6;
    const base = 72;
    const maxH = 48;
    const pts = values.map((v, i) => `${14.8 + i * step},${base - (v / max) * maxH}`).join(' ');
    return (
      <>
        <line x1="8" y1="24" x2="88" y2="24" className="illustration__grid-line" />
        <line x1="8" y1="48" x2="88" y2="48" className="illustration__grid-line" />
        <line x1="8" y1="72" x2="88" y2="72" className="illustration__grid-line" />
        {values.map((value, index) => {
          const h = (value / max) * maxH;
          const last = index === values.length - 1;
          return (
            <rect
              key={index}
              className={`illustration__bar${last ? ' illustration__bar--highlight' : ''}`}
              x={11.5 + index * step}
              y={base - h}
              width="6.6"
              height={h}
              rx="1.5"
            />
          );
        })}
        <polyline points={pts} className="illustration__trend" />
      </>
    );
  }

  const startX = 52;
  const step = 48;
  const barW = 30;
  const base = 172;
  const maxH = 116;

  const linePoints = values.map((value, index) => {
    const cx = startX + index * step + barW / 2;
    const cy = base - (value / max) * maxH - 8;
    return [cx, cy];
  });

  const lastPoint = linePoints.at(-1) ?? [355, 48];

  return (
    <>
      {/* Rejilla de telemetría */}
      {[56, 95, 134, 172].map((y) => (
        <line key={y} x1="34" y1={y} x2="402" y2={y} className="illustration__grid-line" />
      ))}

      {/* Barras con remate luminoso superior */}
      {values.map((value, index) => {
        const h = (value / max) * maxH;
        const x = startX + index * step;
        const y = base - h;
        const last = index === values.length - 1;
        return (
          <g key={index}>
            <rect
              className={`illustration__bar${last ? ' illustration__bar--highlight' : ''}`}
              x={x}
              y={y}
              width={barW}
              height={h}
              rx="2"
            />
            <rect
              x={x}
              y={y}
              width={barW}
              height="3"
              fill={last ? '#FFF3B0' : '#38BDF8'}
              fillOpacity={last ? '1' : '0.85'}
            />
          </g>
        );
      })}

      {/* Línea de tendencia superpuesta */}
      <polyline points={linePoints.map(([x, y]) => `${x},${y}`).join(' ')} className="illustration__trend" />
      {linePoints.map(([cx, cy], index) => {
        const last = index === linePoints.length - 1;
        return (
          <circle
            key={index}
            cx={cx}
            cy={cy}
            r={last ? 5 : 3.2}
            fill={last ? '#F5C542' : '#38BDF8'}
            stroke="#070A0D"
            strokeWidth="1.5"
          />
        );
      })}

      {/* Etiqueta del pico máximo */}
      <g transform={`translate(${lastPoint[0] - 28}, ${Math.max(14, lastPoint[1] - 28)})`}>
        <polygon points="3,0 56,0 53,18 0,18" fill="#F5C542" />
        <text x="28" y="9.5" className="illustration__peak-tag">
          MÁX
        </text>
      </g>
    </>
  );
}

const DRAWINGS = {
  tactica: TacticsDrawing,
  cronica: ChronicleDrawing,
  previa: PreviewDrawing,
  datos: DataDrawing,
};

function label(key, { score, home, away }) {
  if (key === 'cronica') return `Ilustración: marcador ${score ?? ''}`.trim();
  if (key === 'previa') return `Ilustración: ${teamName(home)} contra ${teamName(away)}`;
  if (key === 'datos') return 'Ilustración: gráfico de barras';
  return 'Ilustración: jugada dibujada sobre el campo';
}

function teamName(team) {
  return team?.name ?? 'equipo por decidir';
}
