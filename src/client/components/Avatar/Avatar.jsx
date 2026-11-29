import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import './Avatar.css';

// A partir de este diámetro pedimos la variante «big» (300×390) en retratos de Transfermarkt para evitar pixelado
const HIGH_RES_MIN_SIZE = 64;

// Avatar de un jugador o de un usuario: muestra su retrato si tiene `src` válido y, si no existe o falla
// la carga de la imagen, cae automáticamente en la placa/círculo con sus iniciales según el diseño activo.
export default function Avatar({ name = '', initials, src, size = 32, color, className = '' }) {
  const { theme } = useTheme();
  const [failedUrls, setFailedUrls] = useState([]);
  const preferredSrc = upgradePortraitUrl(src, size);
  const activeSrc = [preferredSrc, src].find((url) => url && !failedUrls.includes(url)) ?? null;

  const fontSize = theme === 'scouting' ? Math.max(10, Math.round(size * 0.36)) : Math.round(size * 0.41);

  const style = {
    '--avatar-size': `${size}px`,
    '--avatar-font-size': `${fontSize}px`,
  };
  if (color) style['--avatar-border'] = color; // Color del club (viene de los datos, no de colors.css)

  function handleError() {
    if (activeSrc) setFailedUrls((prev) => (prev.includes(activeSrc) ? prev : [...prev, activeSrc]));
  }

  const classes = ['avatar', activeSrc && 'avatar--image', className].filter(Boolean).join(' ');

  return (
    <span className={classes} style={style} title={name || undefined} aria-hidden="true">
      {activeSrc ? (
        <img
          className="avatar__img"
          src={activeSrc}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleError}
        />
      ) : (
        (initials ?? getInitials(name))
      )}
    </span>
  );
}

function upgradePortraitUrl(url, size) {
  if (!url || size < HIGH_RES_MIN_SIZE) return url;
  return url.includes('/portrait/header/') ? url.replace('/portrait/header/', '/portrait/big/') : url;
}

// «Kylian Mbappé» → «KM» · «Trent Alexander-Arnold» → «TA» · «Pedri» → «PE»
function getInitials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
