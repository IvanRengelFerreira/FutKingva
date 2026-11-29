// Recursos gráficos que cambian según el diseño activo (logos y líneas del campo en miniatura).

import classicLogo from '../assets/logo.svg';
import classicLogoMobile from '../assets/logo-mobile.svg';
import classicLogoFooter from '../assets/logo-footer.svg';
import classicLogoFooterMobile from '../assets/logo-footer-mobile.svg';
import classicLogoAccess from '../assets/logo-access.svg';
import classicPitchLines from '../assets/pitch-lines.svg';

import broadcastLogo from './broadcast/assets/logo.svg';
import broadcastLogoMobile from './broadcast/assets/logo-mobile.svg';
import broadcastLogoFooter from './broadcast/assets/logo-footer.svg';
import broadcastLogoFooterMobile from './broadcast/assets/logo-footer-mobile.svg';
import broadcastLogoAccess from './broadcast/assets/logo-access.svg';
import broadcastPitchLines from './broadcast/assets/pitch-lines.svg';

import editorialPitchLines from './editorial/assets/pitch-lines.svg';
import scoutingPitchLines from './scouting/assets/pitch-lines.svg';

const CLASSIC_LOGOS = {
  logo: classicLogo,
  logoMobile: classicLogoMobile,
  logoFooter: classicLogoFooter,
  logoFooterMobile: classicLogoFooterMobile,
  logoAccess: classicLogoAccess,
};

const ASSETS_BY_THEME = {
  classic: {
    ...CLASSIC_LOGOS,
    pitchLines: classicPitchLines,
  },
  broadcast: {
    logo: broadcastLogo,
    logoMobile: broadcastLogoMobile,
    logoFooter: broadcastLogoFooter,
    logoFooterMobile: broadcastLogoFooterMobile,
    logoAccess: broadcastLogoAccess,
    pitchLines: broadcastPitchLines,
  },
  editorial: {
    ...CLASSIC_LOGOS,
    pitchLines: editorialPitchLines,
  },
  scouting: {
    ...CLASSIC_LOGOS,
    pitchLines: scoutingPitchLines,
  },
};

export function getThemeAssets(themeId) {
  return ASSETS_BY_THEME[themeId] ?? ASSETS_BY_THEME.classic;
}
