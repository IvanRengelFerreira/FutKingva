import { useEffect, useState } from 'react';
import { onNotice } from '../../services/notice.js';
import './GlobalNotice.css';

// Aviso que sale abajo unos segundos con lo que manda showNotice() (services/notice.js).
// Va una vez en Layout. role="alert": son errores que el usuario tiene que saber.
const VISIBLE_MS = 6000;

export default function GlobalNotice() {
  // Con un id nuevo en cada aviso: el mismo texto dos veces vuelve a contar los segundos y a anunciarse
  const [notice, setNotice] = useState(null);
  const message = notice?.text ?? '';

  useEffect(() => onNotice((text) => setNotice({ text, id: Date.now() + Math.random() })), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div className="global-notice" role="alert">
      {message && (
        <p key={notice.id} className="global-notice__box">
          {message}
          <button
            type="button"
            className="global-notice__close"
            aria-label="Cerrar aviso"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </p>
      )}
    </div>
  );
}
