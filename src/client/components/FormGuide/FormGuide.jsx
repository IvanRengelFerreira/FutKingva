import { useTheme } from '../../context/ThemeContext.jsx';
import './FormGuide.css';

// Forma: los últimos resultados de un equipo en cuadraditos V (verde), E (gris) y D (rojo).
const RESULTS = {
  V: { tone: 'win', label: 'Victoria' },
  E: { tone: 'draw', label: 'Empate' },
  D: { tone: 'loss', label: 'Derrota' },
};

export default function FormGuide({ form = '', size = 24, className = '' }) {
  const { theme } = useTheme();
  const results = form.split('').map((letter) => ({ letter, ...(RESULTS[letter] ?? RESULTS.E) }));
  const label =
    results.length === 1
      ? results[0].label
      : `Últimos ${results.length} resultados: ${results.map((r) => r.label.toLowerCase()).join(', ')}`;

  const isEditorial = theme === 'editorial';
  const style = {
    '--form-size': `${size}px`,
    '--form-font-size': `${Math.max(9, Math.min(12, Math.round(size * (isEditorial ? 0.52 : 0.55))))}px`,
    '--form-radius': isEditorial ? '2px' : size >= 24 ? '6px' : '5px',
  };

  return (
    <span className={`form-guide ${className}`.trim()} style={style} role="img" aria-label={label}>
      {results.map((result, i) => (
        <span key={i} className={`form-guide__result form-guide__result--${result.tone}`} aria-hidden="true">
          {result.letter}
        </span>
      ))}
    </span>
  );
}
