import { useEffect, useState } from 'react';
import { isConnected, onConnectionChange } from '../../services/realtime.js';
import './ConnectionBanner.css';

// Aviso fijo abajo cuando se corta la conexión en directo (servidor caído, red, portátil dormido):
// los marcadores y avisos dejan de actualizarse hasta que vuelve. Lo ve todo el mundo, con o sin sesión.
// Solo sale si el corte dura más de DELAY_MS (así no parpadea al cargar la web ni al reconectar tras el login).
const DELAY_MS = 3000;

export default function ConnectionBanner() {
  const [down, setDown] = useState(false);

  useEffect(() => {
    let timer = null;
    const update = (connected) => {
      if (connected) {
        clearTimeout(timer);
        timer = null;
        setDown(false);
      } else if (timer == null) {
        // Cada reintento fallido vuelve a avisar: el temporizador no se reinicia (si no, el aviso no salía nunca)
        timer = setTimeout(() => {
          timer = null;
          setDown(!isConnected());
        }, DELAY_MS);
      }
    };
    const off = onConnectionChange(update);
    return () => {
      clearTimeout(timer);
      off();
    };
  }, []);

  return (
    <p className="connection-banner" role="status" hidden={!down}>
      Sin conexión en directo. Reconectando… Los marcadores se actualizarán al volver.
    </p>
  );
}
