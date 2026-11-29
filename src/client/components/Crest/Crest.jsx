import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import './Crest.css';

// Escudo de un equipo: muestra la imagen oficial del club (`crestUrl`) si está disponible y, como respaldo,
// pinta el círculo/placa con las siglas y el color del club adaptado al diseño activo.
export default function Crest({ team, size = 28, labelled = false, className = '' }) {
  const { theme } = useTheme();
  const [failedSrc, setFailedSrc] = useState(null);
  const code = team?.code ?? '?';
  const src = team?.crestUrl ?? null;
  const showImage = Boolean(src) && failedSrc !== src;

  const style = {
    '--crest-size': `${size}px`,
  };
  if (theme === 'scouting') {
    style['--crest-font-size'] = `${Math.max(8, Math.round(size * 0.34))}px`;
  } else if (theme === 'broadcast') {
    style['--crest-font-size'] = `${Math.max(9, Math.round(size * 0.37))}px`;
    style['--crest-border'] = size >= 64 ? '2px' : '1.5px';
  } else if (theme !== 'editorial') {
    style['--crest-font-size'] = `${Math.round(size * 0.38)}px`;
    style['--crest-border'] = size >= 64 ? '2px' : '1.5px';
  }
  if (team?.color) style['--crest-color'] = team.color; // Color del club (viene de los datos, no de colors.css)

  const classes = ['crest', showImage && 'crest--image', className].filter(Boolean).join(' ');

  return (
    <span
      className={classes}
      style={style}
      title={team?.name}
      {...(labelled ? { role: 'img', 'aria-label': team?.name ?? 'Equipo desconocido' } : { 'aria-hidden': true })}
    >
      {showImage ? (
        <img
          className="crest__img"
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        code
      )}
    </span>
  );
}
