import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from './context/ThemeContext.jsx';
import './styles/colors.css'; // Colores globales del diseño clásico
import './styles/global.css'; // Estilos compartidos del diseño clásico
import './themes/broadcast/theme.css'; // Tema alternativo: Broadcast Matchday
import './themes/editorial/theme.css'; // Tema alternativo: Editorial Táctica
import './themes/scouting/theme.css'; // Tema alternativo: Scouting Lab
import App from './App.jsx';

// Aplica el diseño guardado antes del primer renderizado para evitar parpadeos
initTheme();

// Punto de entrada: React monta la aplicación dentro de <div id="root"> del index.html.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
