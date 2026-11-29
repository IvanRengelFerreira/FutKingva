// Catálogo de los cuatro diseños disponibles en FutKingva.
// «classic» es el diseño original de la guía de estilo (por defecto).

export const DEFAULT_THEME = 'classic';
export const THEME_STORAGE_KEY = 'futkingva-theme';

export const THEMES = [
  {
    id: 'classic',
    name: 'Clásico FutKingva',
    shortName: 'Clásico',
    subtitle: 'Verde estadio y oro original',
    desktopMinWidth: 1440,
    swatches: ['#07120e', '#0e5a40', '#f5c542'],
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800;900&family=Instrument+Serif&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap',
  },
  {
    id: 'broadcast',
    name: 'Broadcast Matchday',
    shortName: 'Broadcast',
    subtitle: 'Retransmisión europea nocturna',
    desktopMinWidth: 1080,
    swatches: ['#070b0f', '#14b87a', '#f5c542'],
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;0,900;1,700;1,800;1,900&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap',
  },
  {
    id: 'editorial',
    name: 'Editorial Táctica',
    shortName: 'Editorial',
    subtitle: 'Crónica de prensa y pizarra de cal',
    desktopMinWidth: 1080,
    swatches: ['#0c1310', '#d8c3a5', '#e0a93b'],
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;0,9..144,800;1,9..144,500;1,9..144,700&family=Public+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&display=swap',
  },
  {
    id: 'scouting',
    name: 'Scouting Lab',
    shortName: 'Scouting',
    subtitle: 'Telemetría y laboratorio táctico',
    desktopMinWidth: 1080,
    swatches: ['#060d0b', '#3ddc97', '#5cb8ff'],
    fontsUrl:
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap',
  },
];

export const THEME_MAP = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export function isValidTheme(id) {
  return Boolean(id && Object.hasOwn(THEME_MAP, id));
}
