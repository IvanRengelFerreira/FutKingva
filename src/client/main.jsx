import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from './context/ThemeContext.jsx';
import './styles/colors.css'; // Colores globales del diseño clásico
import './styles/global.css'; // Estilos compartidos del diseño clásico
import './themes/broadcast/theme.css'; // Tema alternativo: Broadcast Matchday
import './themes/editorial/theme.css'; // Tema alternativo: Editorial Táctica
import './themes/scouting/theme.css'; // Tema alternativo: Scouting Lab
import './styles/shared.css'; // Común a los cuatro diseños (después de los temas: gana sobre ellos)
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary.jsx';
import './components/Layout/Layout.css'; // Botón «Volver a intentarlo» del aviso de error

// Aplica el diseño guardado antes del primer renderizado para evitar parpadeos
initTheme();

// Punto de entrada: React monta la aplicación dentro de <div id="root"> del index.html.
// ErrorBoundary de fuera: si falla la navbar, el pie o un provider, aviso en vez de web en blanco
// (cada página tiene además el suyo en Layout, que deja la navbar funcionando).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
