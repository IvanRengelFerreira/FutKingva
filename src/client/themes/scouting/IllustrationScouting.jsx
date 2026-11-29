import { useId } from 'react';
import { toKey } from '../../utils/text.js';

// Visualizaciones analíticas estilo StatsBomb / Opta para artículos sin fotografía:
//   Táctica → Mapa de amenaza esperada (xT) en rejilla de 18 zonas + red posicional + vectores progresivos
//   Crónica → Curva escalonada de xG acumulado (0'–90') con hitos de gol y marcador HUD
//   Previa  → Comparativa cara a cara de telemetría entre dos clubes de la API
//   Datos   → Distribución multibarra anotada con curva de media móvil y etiqueta de pico

const GEOMETRY = {
  card: { width: 436, height: 200, isThumb: false },
  thumb: { width: 96, height: 84, isThumb: true },
};

export default function IllustrationScouting({ type, size = 'card', className = '', ...props }) {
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

/* 1. Táctica: rejilla de 18 zonas con mapa de calor xT, envolvente de presión y pases progresivos */
const XT_MATRIX = [
  [0.02, 0.04, 0.08, 0.14, 0.24, 0.18],
  [0.04, 0.09, 0.18, 0.3, 0.44, 0.36],
  [0.02, 0.05, 0.12, 0.19, 0.26, 0.16],
];

function TacticsDrawing({ geo, uid, stat }) {
  if (geo.isThumb) {
    return (
      <>
        <rect className="illustration__pitch-bg" x="6" y="7" width="84" height="70" rx="2" />
        <rect x="48" y="30" width="21" height="24" fill="#3DDC97" fillOpacity="0.22" />
        <rect x="69" y="30" width="21" height="24" fill="#F5C542" fillOpacity="0.32" />
        <line className="illustration__grid" x1="34" y1="7" x2="34" y2="77" />
        <line className="illustration__grid" x1="62" y1="7" x2="62" y2="77" />
        <line className="illustration__grid" x1="6" y1="30" x2="90" y2="30" />
        <line className="illustration__grid" x1="6" y1="54" x2="90" y2="54" />
        <polygon
          points="20,62 36,24 62,22 68,48 44,64"
          fill="#3DDC97"
          fillOpacity="0.14"
          stroke="#3DDC97"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <path className="illustration__play" d="M20 62 L44 64 L68 48 L80 38" />
        {[
          [20, 62],
          [36, 24],
          [62, 22],
          [68, 48],
          [80, 38],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} className="illustration__node" cx={cx} cy={cy} r="2.6" />
        ))}
      </>
    );
  }

  const px = 18;
  const py = 24;
  const pw = 400;
  const ph = 158;
  const colW = pw / 6;
  const rowH = ph / 3;
  const arrowId = `arrow-${uid}`;
  const hullNodes = [
    [104, 146],
    [148, 66],
    [232, 54],
    [286, 98],
    [218, 152],
  ];

  return (
    <>
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#F5C542" />
        </marker>
      </defs>

      <text className="illustration__hud-tag" x="18" y="16">
        MODELO // xT 18 ZONAS + RED POSICIONAL
      </text>
      <text className="illustration__hud-meta" x="418" y="16" textAnchor="end">
        DIRECCIÓN ATAQUE →
      </text>

      {/* Celdas de calor xT */}
      {XT_MATRIX.map((row, rIdx) =>
        row.map((val, cIdx) => {
          const isHot = val >= 0.34;
          return (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={px + cIdx * colW}
              y={py + rIdx * rowH}
              width={colW}
              height={rowH}
              fill={isHot ? '#F5C542' : '#3DDC97'}
              fillOpacity={val}
            />
          );
        }),
      )}

      {/* Rejilla de 18 zonas */}
      {[1, 2, 3, 4, 5].map((c) => (
        <line
          key={`c-${c}`}
          className="illustration__grid"
          x1={px + c * colW}
          y1={py}
          x2={px + c * colW}
          y2={py + ph}
        />
      ))}
      {[1, 2].map((r) => (
        <line
          key={`r-${r}`}
          className="illustration__grid"
          x1={px}
          y1={py + r * rowH}
          x2={px + pw}
          y2={py + r * rowH}
        />
      ))}

      {/* Líneas reglamentarias del campo */}
      <rect className="illustration__line" x={px} y={py} width={pw} height={ph} rx="2" />
      <line className="illustration__line" x1={px + pw / 2} y1={py} x2={px + pw / 2} y2={py + ph} />
      <circle className="illustration__line" cx={px + pw / 2} cy={py + ph / 2} r="28" />
      <rect className="illustration__line" x={px} y={py + 36} width="56" height="86" />
      <rect className="illustration__line" x={px + pw - 56} y={py + 36} width="56" height="86" />

      {/* Envolvente convexa de estructura de presión y enlaces de pase */}
      <polygon className="illustration__hull" points={hullNodes.map(([x, y]) => `${x},${y}`).join(' ')} />
      <line className="illustration__link" x1="104" y1="146" x2="148" y2="66" />
      <line className="illustration__link" x1="148" y1="66" x2="232" y2="54" />
      <line className="illustration__link" x1="232" y1="54" x2="218" y2="152" />
      <line className="illustration__link" x1="148" y1="66" x2="286" y2="98" />

      {/* Vectores de progresión en zona 14 y área */}
      <path className="illustration__play" d="M 104 146 L 218 152 L 286 98" markerEnd={`url(#${arrowId})`} />
      <path
        className="illustration__play illustration__play--solid"
        d="M 286 98 L 372 78"
        markerEnd={`url(#${arrowId})`}
      />

      {[...hullNodes, [372, 78]].map(([cx, cy], idx) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={idx === 5 ? 6.5 : 5} fill={idx === 5 ? '#F5C542' : '#3DDC97'} fillOpacity="0.25" />
          <circle className={idx === 5 ? 'illustration__dot' : 'illustration__node'} cx={cx} cy={cy} r="3.4" />
        </g>
      ))}

      {/* Hexágono de indicador clave si viene stat (p. ej. 91 %) */}
      {stat ? (
        <g>
          <polygon
            points="366,46 404,68 404,112 366,134 328,112 328,68"
            fill="#050C09"
            fillOpacity="0.88"
            stroke="#F5C542"
            strokeWidth="1.6"
          />
          <polygon className="illustration__hexagon" points="366,51 399,70 399,110 366,129 333,110 333,70" />
          <text className="illustration__hexagon-text" x="366" y="91">
            {stat}
          </text>
        </g>
      ) : (
        <g>
          <rect
            x="336"
            y="156"
            width="76"
            height="18"
            rx="3"
            fill="#050C09"
            fillOpacity="0.85"
            stroke="#3DDC97"
            strokeOpacity="0.45"
          />
          <text className="illustration__hud-chip" x="374" y="166" textAnchor="middle">
            xT +0,48
          </text>
        </g>
      )}
    </>
  );
}

/* 2. Crónica: curva escalonada de xG acumulado (Local vs Visitante) + eventos de gol + marcador */
function parseGoals(scoreText) {
  const nums = String(scoreText).match(/\d+/g);
  if (!nums || nums.length < 2) return [2, 1];
  return [Number(nums[0]), Number(nums[1])];
}

function buildXgSteps(goals, basePeak, x0, w, yBase, h, maxXg) {
  const peak = Math.max(basePeak, goals * 0.72 + 0.35);
  const checkpoints = [
    [0, 0],
    [14, peak * 0.16],
    [29, peak * 0.34],
    [45, peak * 0.48],
    [61, peak * 0.68],
    [76, peak * 0.86],
    [90, peak],
  ];
  let d = `M ${x0} ${yBase}`;
  let prevY = yBase;
  const pts = checkpoints.map(([min, xg]) => {
    const x = x0 + (min / 90) * w;
    const y = yBase - Math.min(xg / maxXg, 0.96) * h;
    return [x, y, min, xg];
  });
  pts.forEach(([x, y], i) => {
    if (i > 0) d += ` H ${x.toFixed(1)} V ${y.toFixed(1)}`;
    prevY = y;
  });
  const area = `${d} V ${yBase} H ${x0} Z`;
  const goalMinutes = [29, 61, 76, 88].slice(0, Math.min(goals, 4));
  const goalDots = goalMinutes.map((gm) => {
    const found = pts.find((p) => p[2] >= gm) ?? pts[pts.length - 1];
    return [x0 + (gm / 90) * w, found[1]];
  });
  return { line: d, area, endY: prevY, peak, goalDots };
}

function ChronicleDrawing({ geo, score = '2 – 1', caption = 'FINAL' }) {
  const [hGoals, aGoals] = parseGoals(score);

  if (geo.isThumb) {
    return (
      <>
        <line className="illustration__grid" x1="8" y1="68" x2="88" y2="68" />
        <path d="M 8 68 H 28 V 54 H 52 V 36 H 74 V 22 H 88" fill="none" stroke="#3DDC97" strokeWidth="1.8" />
        <path
          d="M 8 68 H 36 V 60 H 66 V 50 H 88"
          fill="none"
          stroke="#5CB8FF"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <rect x="14" y="14" width="68" height="34" rx="3" fill="#050C09" fillOpacity="0.82" stroke="#1C382C" />
        <text className="illustration__score" x="48" y="31" fontSize="19">
          {score}
        </text>
        <text className="illustration__caption" x="48" y="61" fontSize="7.5">
          {caption}
        </text>
      </>
    );
  }

  const x0 = 36;
  const w = 378;
  const yTop = 34;
  const yBase = 170;
  const h = yBase - yTop;
  const maxXg = Math.max(3.2, hGoals * 0.8 + 0.6, aGoals * 0.8 + 0.6);

  const homeCurve = buildXgSteps(hGoals, 2.15, x0, w, yBase, h, maxXg);
  const awayCurve = buildXgSteps(aGoals, 0.85, x0, w, yBase, h, maxXg);

  return (
    <>
      <text className="illustration__hud-tag" x="36" y="18">
        TELEMETRÍA // CURVA xG ACUMULADO (0'–90')
      </text>
      <text className="illustration__hud-meta" x="414" y="18" textAnchor="end">
        {caption}
      </text>

      {/* Guías horizontales y marcas de minuto */}
      {[0, 0.33, 0.66, 1].map((t) => {
        const y = yBase - t * h;
        return <line key={t} className="illustration__grid" x1={x0} y1={y} x2={x0 + w} y2={y} />;
      })}
      {[0, 15, 30, 45, 60, 75, 90].map((m) => {
        const x = x0 + (m / 90) * w;
        return (
          <g key={m}>
            <line className="illustration__grid-v" x1={x} y1={yTop} x2={x} y2={yBase} />
            <text className="illustration__axis-text" x={x} y="186" textAnchor="middle">
              {m}'
            </text>
          </g>
        );
      })}

      {/* Áreas y curvas escalonadas xG */}
      <path d={awayCurve.area} fill="#5CB8FF" fillOpacity="0.1" />
      <path d={homeCurve.area} fill="#3DDC97" fillOpacity="0.16" />
      <path d={awayCurve.line} fill="none" stroke="#5CB8FF" strokeWidth="2" />
      <path d={homeCurve.line} fill="none" stroke="#3DDC97" strokeWidth="2.5" />

      {/* Hitos de gol */}
      {homeCurve.goalDots.map(([gx, gy], idx) => (
        <g key={`hg-${idx}`}>
          <line x1={gx} y1={gy} x2={gx} y2={yBase} stroke="#F5C542" strokeOpacity="0.45" strokeDasharray="2 3" />
          <circle cx={gx} cy={gy} r="6" fill="#F5C542" fillOpacity="0.28" />
          <circle cx={gx} cy={gy} r="3.4" fill="#F5C542" />
        </g>
      ))}
      {awayCurve.goalDots.map(([gx, gy], idx) => (
        <g key={`ag-${idx}`}>
          <circle cx={gx} cy={gy} r="3.2" fill="#5CB8FF" />
        </g>
      ))}

      {/* Placa HUD con el marcador final */}
      <rect
        x="48"
        y="40"
        width="138"
        height="62"
        rx="4"
        fill="#050C09"
        fillOpacity="0.88"
        stroke="#3DDC97"
        strokeOpacity="0.38"
      />
      <text className="illustration__score" x="117" y="68" fontSize="32">
        {score}
      </text>
      <text
        className="illustration__caption"
        x="117"
        y="92"
        fontSize="9"
      >{`xG ${homeCurve.peak.toFixed(2).replace('.', ',')} vs ${awayCurve.peak.toFixed(2).replace('.', ',')}`}</text>
    </>
  );
}

/* 3. Previa: duelo cara a cara con placas técnicas de club y barras divergentes de telemetría */
const H2H_METRICS = [
  { label: 'xG / 90', left: 0.82, right: 0.64 },
  { label: 'POSESIÓN', left: 0.58, right: 0.42 },
  { label: 'PPDA', left: 0.74, right: 0.68 },
  { label: 'CAMPO RIVAL', left: 0.78, right: 0.54 },
];

function TeamSvgBadge({ team, size = 36 }) {
  const color = team?.color ?? '#2B4C3E';
  const code = team?.code ?? '?';
  if (team?.crestUrl) {
    return <image href={team.crestUrl} x="0" y="0" width={size} height={size} preserveAspectRatio="xMidYMid meet" />;
  }
  const rx = Math.max(4, Math.round(size * 0.1));
  const fs = Math.round(size * 0.31);
  return (
    <>
      <rect x="0" y="0" width={size} height={size} rx={rx} fill="#050C09" stroke={color} strokeWidth="1.6" />
      <rect
        x="1.5"
        y="1.5"
        width={size - 3}
        height={size - 3}
        rx={Math.max(2, rx - 1)}
        fill={color}
        fillOpacity="0.16"
      />
      <text className="illustration__crest-code" x={size / 2} y={size / 2 + 0.5} fontSize={fs}>
        {code}
      </text>
    </>
  );
}

function PreviewDrawing({ geo, home = null, away = null }) {
  const homeTeam = typeof home === 'object' ? home : null;
  const awayTeam = typeof away === 'object' ? away : null;
  const homeLabel = homeTeam?.shortName ?? homeTeam?.name ?? (typeof home === 'string' ? home : 'Por decidir');
  const awayLabel = awayTeam?.shortName ?? awayTeam?.name ?? (typeof away === 'string' ? away : 'Por decidir');

  if (geo.isThumb) {
    return (
      <>
        <g transform="translate(8, 25)">
          <TeamSvgBadge team={homeTeam} size={34} />
        </g>
        <text className="illustration__vs" x="48" y="42" fontSize="9.5">
          VS
        </text>
        <g transform="translate(54, 25)">
          <TeamSvgBadge team={awayTeam} size={34} />
        </g>
      </>
    );
  }

  const center = 218;
  const maxBar = 58;

  return (
    <>
      <text className="illustration__hud-tag" x="20" y="18">
        PREVIA // COMPARATIVA H2H
      </text>
      <text
        className="illustration__hud-meta"
        x="416"
        y="18"
        textAnchor="end"
      >{`${homeTeam?.code ?? 'LOC'} vs ${awayTeam?.code ?? 'VIS'}`}</text>

      {/* Insignia técnica Local */}
      <g transform="translate(38, 56)">
        <TeamSvgBadge team={homeTeam} size={66} />
      </g>
      <text className="illustration__team-label" x="71" y="146" textAnchor="middle">
        {homeLabel}
      </text>

      {/* Panel central de barras divergentes H2H */}
      <rect x="132" y="34" width="172" height="142" rx="4" fill="#050C09" fillOpacity="0.68" stroke="#1C382C" />
      <text className="illustration__vs" x={center} y="52" fontSize="13">
        VS // ÍNDICES
      </text>
      <line x1={center} y1="64" x2={center} y2="166" stroke="#1C382C" strokeWidth="1" />

      {H2H_METRICS.map((m, i) => {
        const y = 74 + i * 24;
        const lw = m.left * maxBar;
        const rw = m.right * maxBar;
        return (
          <g key={m.label}>
            <text className="illustration__metric-label" x={center} y={y - 4} textAnchor="middle">
              {m.label}
            </text>
            <rect x={center - lw - 2} y={y} width={lw} height="6" rx="1.5" fill="#F5C542" />
            <rect x={center + 2} y={y} width={rw} height="6" rx="1.5" fill="#5CB8FF" />
          </g>
        );
      })}

      {/* Insignia técnica Visitante */}
      <g transform="translate(332, 56)">
        <TeamSvgBadge team={awayTeam} size={66} />
      </g>
      <text className="illustration__team-label" x="365" y="146" textAnchor="middle">
        {awayLabel}
      </text>
    </>
  );
}

/* 4. Datos: distribución multibarra anotada + curva de media móvil + llamada de pico */
const DEFAULT_BARS = [39, 58.5, 52, 78, 71.5, 97.5, 117];

function DataDrawing({ geo, values = DEFAULT_BARS }) {
  const safeValues = values?.length ? values : DEFAULT_BARS;
  const max = Math.max(...safeValues, 1);
  const avg = safeValues.reduce((a, b) => a + b, 0) / safeValues.length;

  if (geo.isThumb) {
    const step = 10.6;
    const base = 73;
    const maxH = 50;
    const trendPts = safeValues
      .map((v, i) => `${(14.8 + i * step).toFixed(1)},${(base - (v / max) * maxH - 3).toFixed(1)}`)
      .join(' ');
    return (
      <>
        <line className="illustration__grid" x1="8" y1={base} x2="88" y2={base} />
        {safeValues.map((v, i) => {
          const h = (v / max) * maxH;
          const isPeak = v === max;
          return (
            <rect
              key={i}
              className={`illustration__bar${isPeak ? ' illustration__bar--highlight' : ''}`}
              x={11.5 + i * step}
              y={base - h}
              width="6.8"
              height={h}
              rx="1.5"
            />
          );
        })}
        <polyline points={trendPts} fill="none" stroke="#3DDC97" strokeWidth="1.5" />
      </>
    );
  }

  const xStart = 58;
  const plotW = 344;
  const base = 170;
  const maxH = 114;
  const step = plotW / safeValues.length;
  const barW = Math.min(28, step * 0.58);
  const peakIdx = safeValues.indexOf(max);

  const movingAvgPts = safeValues.map((v, i) => {
    const prev = safeValues[Math.max(0, i - 1)];
    const ma = (prev + v) / 2;
    const cx = xStart + i * step + barW / 2;
    const cy = base - (ma / max) * maxH;
    return [cx, cy];
  });

  return (
    <>
      <text className="illustration__hud-tag" x="20" y="18">
        DATOS // DISTRIBUCIÓN + MEDIA MÓVIL
      </text>
      <text className="illustration__hud-meta" x="416" y="18" textAnchor="end">
        SERIE J01–J0{safeValues.length}
      </text>

      {/* Guías horizontales y escala Y */}
      {[0.25, 0.5, 0.75, 1].map((t) => {
        const y = base - t * maxH;
        return (
          <g key={t}>
            <line className="illustration__grid" x1="46" y1={y} x2="414" y2={y} />
            <text className="illustration__axis-text" x="38" y={y + 3} textAnchor="end">
              {Math.round(t * 100)}
            </text>
          </g>
        );
      })}
      <line className="illustration__line" x1="46" y1={base} x2="414" y2={base} />

      {/* Barras con diferenciación por umbral de media y pico */}
      {safeValues.map((value, index) => {
        const h = (value / max) * maxH;
        const x = xStart + index * step;
        const isPeak = index === peakIdx;
        const aboveAvg = value >= avg;
        const cls = isPeak
          ? 'illustration__bar illustration__bar--highlight'
          : aboveAvg
            ? 'illustration__bar illustration__bar--above'
            : 'illustration__bar';
        return (
          <g key={index}>
            <rect className={cls} x={x} y={base - h} width={barW} height={h} rx="2" />
            <text className="illustration__axis-text" x={x + barW / 2} y="186" textAnchor="middle">
              J0{index + 1}
            </text>
          </g>
        );
      })}

      {/* Curva de media móvil */}
      <polyline
        points={movingAvgPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
        fill="none"
        stroke="#5CB8FF"
        strokeWidth="2.2"
      />
      {movingAvgPts.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3" fill="#050C09" stroke="#5CB8FF" strokeWidth="1.8" />
      ))}

      {/* Etiqueta de pico máximo */}
      {peakIdx >= 0 && (
        <g transform={`translate(${xStart + peakIdx * step + barW / 2}, ${base - maxH - 18})`}>
          <rect x="-28" y="-9" width="56" height="16" rx="3" fill="#050C09" stroke="#F5C542" strokeWidth="1" />
          <text className="illustration__peak-tag" x="0" y="0" textAnchor="middle" dominantBaseline="central">
            PICO MÁX
          </text>
        </g>
      )}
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
