import { useId } from 'react';
import { toKey } from '../../utils/text.js';

// Ilustraciones editoriales de revista (estilo Panenka / The Athletic / Opta Analyst):
//   Táctica → diagrama de pizarra con zona de presión tramada, pases progresivos curvos, dorsales y sello de dato
//   Crónica → cartel tipográfico de marcador con filetes de imprenta y marcas de registro
//   Previa  → duelo editorial de sellos/escudos de club con «vs.» en serif cursiva
//   Datos   → gráfico analítico estilo Tufte con línea de media, trayectoria y columna destacada
// Uso:
//   <Illustration type={article.category} {...coverProps(article)} />

const GEOMETRY = {
  card: { width: 436, height: 200, compact: false },
  thumb: { width: 96, height: 84, compact: true },
};

export default function IllustrationEditorial({ type, size = 'card', className = '', ...props }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const key = toKey(type);
  const Drawing = DRAWINGS[key] ?? TacticsDrawing;
  const geo = GEOMETRY[size] ?? GEOMETRY.card;

  return (
    <div className={`illustration illustration--${size} ${className}`.trim()} role="img" aria-label={label(key, props)}>
      <svg
        className="illustration__svg"
        viewBox={`0 0 ${geo.width} ${geo.height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <Drawing geo={geo} uid={uid} {...props} />
      </svg>
    </div>
  );
}

/* 1. TÁCTICA: pizarra de medios espacios, zona de superioridad tramada, flechas curvas y sello estadístico */
function TacticsDrawing({ geo, uid, stat }) {
  if (geo.compact) {
    return (
      <>
        <rect className="illustration__line" x="6" y="7" width="84" height="70" />
        <line className="illustration__line" x1="48" y1="7" x2="48" y2="77" />
        <circle className="illustration__line" cx="48" cy="42" r="14" />
        <polygon
          points="36,18 76,14 78,48 42,52"
          fill="#E5B94C"
          fillOpacity="0.12"
          stroke="#E5B94C"
          strokeOpacity="0.45"
          strokeWidth="0.8"
          strokeDasharray="2 2"
        />
        <path className="illustration__play" d="M 20 60 Q 34 32 54 34 T 76 22" strokeWidth="2" />
        <circle className="illustration__dot" cx="20" cy="60" r="3" />
        <circle className="illustration__dot" cx="54" cy="34" r="3" />
        <circle className="illustration__dot" cx="76" cy="22" r="3" />
      </>
    );
  }

  const hatchId = `hatch-${uid}`;
  const arrowId = `arrow-${uid}`;

  return (
    <>
      <defs>
        <pattern id={hatchId} width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#E5B94C" strokeOpacity="0.22" strokeWidth="1.2" />
        </pattern>
        <marker
          id={arrowId}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#E5B94C" />
        </marker>
      </defs>

      {/* Campo reglamentario + carriles interiores */}
      <rect className="illustration__line" x="20" y="14" width="396" height="172" />
      <line className="illustration__guide" x1="20" y1="68" x2="416" y2="68" />
      <line className="illustration__guide" x1="20" y1="132" x2="416" y2="132" />
      <line className="illustration__guide" x1="146" y1="14" x2="146" y2="186" />
      <line className="illustration__guide" x1="290" y1="14" x2="290" y2="186" />

      <line className="illustration__line" x1="218" y1="14" x2="218" y2="186" />
      <circle className="illustration__line" cx="218" cy="100" r="34" />
      <rect className="illustration__line" x="20" y="54" width="52" height="92" />
      <rect className="illustration__line" x="364" y="54" width="52" height="92" />
      <path className="illustration__line" d="M 72 80 A 24 24 0 0 1 72 120" />
      <path className="illustration__line" d="M 364 80 A 24 24 0 0 0 364 120" />

      {/* Zona de recepción entre líneas (interior / cuadrado táctico) */}
      <polygon
        points="166,38 296,30 308,108 176,116"
        fill={`url(#${hatchId})`}
        stroke="#E5B94C"
        strokeOpacity="0.5"
        strokeWidth="1"
        strokeDasharray="4 3"
      />

      {/* Rivales basculando (cruces de pizarra) */}
      {[
        [152, 92],
        [204, 62],
        [264, 96],
        [320, 78],
      ].map(([rx, ry], idx) => (
        <g key={idx} stroke="#F5F1E8" strokeOpacity="0.38" strokeWidth="1.5" strokeLinecap="round">
          <line x1={rx - 4} y1={ry - 4} x2={rx + 4} y2={ry + 4} />
          <line x1={rx + 4} y1={ry - 4} x2={rx - 4} y2={ry + 4} />
        </g>
      ))}

      {/* Secuencia de pase progresivo y tercer hombre */}
      <path
        className="illustration__play-secondary"
        d="M 86 146 C 122 142, 152 122, 182 88"
        markerEnd={`url(#${arrowId})`}
      />
      <path className="illustration__play" d="M 192 82 C 228 54, 266 52, 310 50" markerEnd={`url(#${arrowId})`} />
      <path className="illustration__play-run" d="M 244 134 C 272 114, 294 84, 316 58" />

      {/* Nodos de futbolistas con dorsal */}
      {[
        { x: 82, y: 148, n: '4', accent: false },
        { x: 186, y: 85, n: '8', accent: true },
        { x: 242, y: 136, n: '6', accent: false },
        { x: 322, y: 48, n: '10', accent: true },
      ].map((node) => (
        <g key={node.n}>
          <circle
            cx={node.x}
            cy={node.y}
            r="10"
            fill={node.accent ? '#E5B94C' : '#0D1914'}
            stroke={node.accent ? '#08110D' : '#E5B94C'}
            strokeWidth="1.6"
          />
          <text
            x={node.x}
            y={node.y + 0.5}
            fill={node.accent ? '#08110D' : '#F5F1E8'}
            fontSize="9.5"
            fontWeight="800"
            fontFamily="var(--font-sans)"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {node.n}
          </text>
        </g>
      ))}

      {/* Sello editorial para artículo destacado */}
      {stat && (
        <g>
          <rect x="314" y="118" width="90" height="54" rx="2" fill="#F2EDE2" stroke="#08110D" strokeWidth="1.5" />
          <rect
            x="317.5"
            y="121.5"
            width="83"
            height="47"
            fill="none"
            stroke="#0B3B2B"
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
          <text className="illustration__stamp-value" x="359" y="142">
            {stat}
          </text>
          <text className="illustration__stamp-label" x="359" y="160">
            DATO CLAVE
          </text>
        </g>
      )}
    </>
  );
}

/* 2. CRÓNICA: cartel tipográfico de marcador con filetes de imprenta */
function ChronicleDrawing({ geo, uid, score = '2 – 1', caption = 'FINAL' }) {
  if (geo.compact) {
    return (
      <>
        <line x1="12" y1="14" x2="84" y2="14" stroke="#F5F1E8" strokeOpacity="0.28" strokeWidth="1" />
        <text className="illustration__score" x="48" y="42" fontSize="28">
          {score}
        </text>
        <line x1="18" y1="61" x2="78" y2="61" stroke="#E5B94C" strokeOpacity="0.55" strokeWidth="1" />
        <text className="illustration__caption" x="48" y="72" fontSize="7.5">
          {caption}
        </text>
      </>
    );
  }

  const engraveId = `engrave-${uid}`;

  return (
    <>
      <defs>
        <pattern id={engraveId} width="8" height="8" patternTransform="rotate(-35)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#F5F1E8" strokeOpacity="0.045" strokeWidth="1" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="436" height="200" fill={`url(#${engraveId})`} />

      {/* Marco editorial con filete doble */}
      <line x1="28" y1="22" x2="408" y2="22" stroke="#F5F1E8" strokeOpacity="0.35" strokeWidth="2" />
      <line x1="28" y1="26" x2="408" y2="26" stroke="#F5F1E8" strokeOpacity="0.18" strokeWidth="0.8" />
      <line x1="28" y1="176" x2="408" y2="176" stroke="#F5F1E8" strokeOpacity="0.35" strokeWidth="1.5" />

      <text x="218" y="42" fill="#B7C0B8" fontSize="9.5" fontWeight="700" letterSpacing="2.4" textAnchor="middle">
        CRÓNICA DEL ENCUENTRO
      </text>

      <text className="illustration__score" x="218" y="102" fontSize="76">
        {score}
      </text>

      {/* Banda de cierre del acta */}
      <line x1="132" y1="146" x2="168" y2="146" stroke="#E5B94C" strokeOpacity="0.65" strokeWidth="1.2" />
      <text className="illustration__caption" x="218" y="150" fontSize="11">
        {caption}
      </text>
      <line x1="268" y1="146" x2="304" y2="146" stroke="#E5B94C" strokeOpacity="0.65" strokeWidth="1.2" />
    </>
  );
}

/* Sello editorial del club (emblema oficial enmarcado o monograma tipográfico con filete del club) */
function EditorialClubMonogram({ team, cx, cy, size }) {
  const color = team?.color ?? '#E5B94C';
  const code = team?.code ?? '?';
  const half = size / 2;
  const inset = Math.max(2.5, size * 0.08);
  const fontSize = Math.round(size * 0.29);

  return (
    <g>
      <rect
        x={cx - half}
        y={cy - half}
        width={size}
        height={size}
        rx="2"
        fill="#08110D"
        fillOpacity="0.9"
        stroke="#F5F1E8"
        strokeOpacity="0.34"
        strokeWidth="1"
      />
      <line
        x1={cx - half}
        y1={cy - half}
        x2={cx + half}
        y2={cy - half}
        stroke={color}
        strokeWidth={size > 40 ? '3.5' : '2'}
      />
      {team?.crestUrl ? (
        <image
          href={team.crestUrl}
          x={cx - half + inset * 1.6}
          y={cy - half + inset * 1.8}
          width={size - inset * 3.2}
          height={size - inset * 3.2}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        <>
          <rect
            x={cx - half + inset}
            y={cy - half + inset}
            width={size - inset * 2}
            height={size - inset * 2}
            fill={color}
            fillOpacity="0.16"
            stroke={color}
            strokeOpacity="0.55"
            strokeWidth="0.9"
          />
          <text
            x={cx}
            y={cy + 0.5}
            fill="#F5F1E8"
            fontFamily="var(--font-sans)"
            fontSize={fontSize}
            fontWeight="800"
            letterSpacing="0.02em"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {code}
          </text>
        </>
      )}
    </g>
  );
}

/* 3. PREVIA: duelo editorial de sellos de club con «vs.» en serif cursiva */
function PreviewDrawing({ geo, home = null, away = null }) {
  const homeTeam = typeof home === 'object' ? home : null;
  const awayTeam = typeof away === 'object' ? away : null;

  if (geo.compact) {
    return (
      <>
        <EditorialClubMonogram team={homeTeam} cx={22} cy={42} size={28} />
        <text className="illustration__vs" x={48} y={43} fontSize="12.5">
          vs.
        </text>
        <EditorialClubMonogram team={awayTeam} cx={74} cy={42} size={28} />
      </>
    );
  }

  return (
    <>
      {/* Arcos tácticos y divisoria diagonal de duelo */}
      <circle cx="218" cy="100" r="68" fill="none" stroke="#F5F1E8" strokeOpacity="0.1" strokeWidth="1" />
      <circle
        cx="218"
        cy="100"
        r="46"
        fill="none"
        stroke="#E5B94C"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <line x1="234" y1="22" x2="202" y2="178" stroke="#F5F1E8" strokeOpacity="0.2" strokeWidth="1" />
      <line x1="28" y1="20" x2="408" y2="20" stroke="#F5F1E8" strokeOpacity="0.22" strokeWidth="1" />
      <line x1="28" y1="180" x2="408" y2="180" stroke="#F5F1E8" strokeOpacity="0.22" strokeWidth="1" />

      <EditorialClubMonogram team={homeTeam} cx={124} cy={100} size={74} />

      <rect
        x="196"
        y="83"
        width="44"
        height="34"
        rx="2"
        fill="#08110D"
        fillOpacity="0.88"
        stroke="#E5B94C"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <text className="illustration__vs" x="218" y="100" fontSize="22">
        vs.
      </text>

      <EditorialClubMonogram team={awayTeam} cx={312} cy={100} size={74} />
    </>
  );
}

/* 4. DATOS: gráfico analítico estilo Tufte con línea base, media de liga y trayectoria */
const DEFAULT_BARS = [39, 58.5, 52, 78, 71.5, 97.5, 117];

function DataDrawing({ geo, values = DEFAULT_BARS }) {
  const max = Math.max(...values);

  if (geo.compact) {
    const step = 10.5;
    const base = 72;
    const maxH = 50;
    return (
      <>
        <line
          x1="8"
          y1="44"
          x2="88"
          y2="44"
          stroke="#E5B94C"
          strokeOpacity="0.5"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <line x1="8" y1={base} x2="88" y2={base} stroke="#F5F1E8" strokeOpacity="0.35" strokeWidth="1" />
        {values.map((v, i) => {
          const h = (v / max) * maxH;
          const last = i === values.length - 1;
          return (
            <rect
              key={i}
              className={`illustration__bar${last ? ' illustration__bar--highlight' : ''}`}
              x={12 + i * step}
              y={base - h}
              width="6.8"
              height={h}
            />
          );
        })}
      </>
    );
  }

  const startX = 56;
  const step = 48;
  const barW = 28;
  const base = 172;
  const maxH = 122;
  const avgY = base - maxH * 0.56;

  const points = values
    .map((v, i) => {
      const cx = startX + i * step + barW / 2;
      const cy = base - (v / max) * maxH;
      return `${cx},${cy}`;
    })
    .join(' ');

  return (
    <>
      {/* Guías horizontales de referencia */}
      {[0.25, 0.5, 0.75, 1].map((ratio) => {
        const y = base - maxH * ratio;
        return (
          <line key={ratio} x1="36" y1={y} x2="400" y2={y} stroke="#F5F1E8" strokeOpacity="0.09" strokeWidth="1" />
        );
      })}

      {/* Línea de referencia media */}
      <line
        x1="36"
        y1={avgY}
        x2="400"
        y2={avgY}
        stroke="#E5B94C"
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <text x="38" y={avgY - 5} fill="#E5B94C" fontSize="8.5" fontWeight="700" letterSpacing="1.2">
        MEDIA CAMPEONATO
      </text>

      {/* Columnas Tufte de arista viva */}
      {values.map((value, index) => {
        const h = (value / max) * maxH;
        const last = index === values.length - 1;
        const x = startX + index * step;
        const y = base - h;
        return (
          <g key={index}>
            <rect
              className={`illustration__bar${last ? ' illustration__bar--highlight' : ''}`}
              x={x}
              y={y}
              width={barW}
              height={h}
            />
            <line
              x1={x}
              y1={y}
              x2={x + barW}
              y2={y}
              stroke={last ? '#F5F1E8' : '#E5B94C'}
              strokeOpacity={last ? '0.9' : '0.45'}
              strokeWidth="1.5"
            />
          </g>
        );
      })}

      {/* Polilínea de progresión */}
      <polyline points={points} fill="none" stroke="#F5F1E8" strokeOpacity="0.42" strokeWidth="1.2" />

      {/* Eje base */}
      <line x1="36" y1={base} x2="400" y2={base} stroke="#F5F1E8" strokeOpacity="0.45" strokeWidth="1.5" />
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
