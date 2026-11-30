import { useTheme } from '../../context/ThemeContext.jsx';
import './Radar.css';

// Gráfico radar hexagonal: un área de color por jugador (--series-1 a --series-4).
const SIZE = 400;
const CENTER = SIZE / 2;
const RINGS = 4;

function pointAt(index, count, distance) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return [CENTER + distance * Math.cos(angle), CENTER + distance * Math.sin(angle)];
}

// Lo que lee un lector de pantalla para cada eje (un dato que falta no es un cero)
const axisValueLabel = (value) => (value == null ? 'sin dato' : value.toLocaleString('es-ES'));

const toPoints = (points) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

export default function Radar({ axes, series, label, className = '' }) {
  const { theme } = useTheme();
  const isScouting = theme === 'scouting';
  const radius = isScouting ? 134 : 136;
  const labelRadius = isScouting ? 160 : 158;
  const count = axes.length;

  const rings = Array.from({ length: RINGS }, (_, i) => (radius * (RINGS - i)) / RINGS);

  const areas = series.map((player) =>
    axes.map((axis, i) => {
      const min = axis.min ?? 0;
      const span = axis.max - min || 1;
      const ratio = Math.min(Math.max(((player.values[axis.id] ?? min) - min) / span, 0), 1);
      return pointAt(i, count, radius * ratio);
    }),
  );

  const summary = [
    label,
    ...series.map(
      (player) =>
        `${player.name}: ${axes.map((axis) => `${axis.label} ${axisValueLabel(player.values[axis.id])}`).join(', ')}`,
    ),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <figure className={`radar ${className}`.trim()}>
      <svg className="radar__chart" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={summary}>
        {rings.map((distance, i) => (
          <polygon
            key={distance}
            className={`radar__ring${i === 0 ? ' radar__ring--outer' : isScouting ? ' radar__ring--inner' : ''}`}
            points={toPoints(axes.map((_, axisIndex) => pointAt(axisIndex, count, distance)))}
          />
        ))}
        {axes.map((axis, i) => {
          const [x, y] = pointAt(i, count, isScouting ? radius + 5 : radius);
          return <line key={axis.id} className="radar__axis" x1={CENTER} y1={CENTER} x2={x} y2={y} />;
        })}
        {isScouting && <circle className="radar__origin" cx={CENTER} cy={CENTER} r="3" />}

        {axes.map((axis, i) => {
          const [x, y] = pointAt(i, count, labelRadius);
          return (
            <text key={axis.id} className="radar__label" x={x} y={y}>
              {axis.label}
            </text>
          );
        })}

        {areas.map((points, i) => (
          <g key={`${i}-${series[i].name}`} className={`radar__series radar__series--${i + 1}`}>
            <polygon className="radar__area" points={toPoints(points)} />
            {points.map(([x, y], axisIndex) =>
              isScouting ? (
                <g key={axes[axisIndex].id}>
                  <circle className="radar__dot-halo" cx={x} cy={y} r="6.5" />
                  <circle className="radar__dot" cx={x} cy={y} r="3.5" />
                </g>
              ) : (
                <circle key={axes[axisIndex].id} className="radar__dot" cx={x} cy={y} r="3.5" />
              ),
            )}
          </g>
        ))}
      </svg>

      <figcaption className="radar__legend">
        {series.map((player, i) => (
          <span key={`${i}-${player.name}`} className={`radar__legend-item radar__series--${i + 1}`}>
            {player.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
