import './Illustration.css';
import { useTheme } from '../../context/ThemeContext.jsx';
import IllustrationClassic from './IllustrationClassic.jsx';
import IllustrationBroadcast from '../../themes/broadcast/IllustrationBroadcast.jsx';
import IllustrationEditorial from '../../themes/editorial/IllustrationEditorial.jsx';
import IllustrationScouting from '../../themes/scouting/IllustrationScouting.jsx';

const ILLUSTRATIONS = {
  classic: IllustrationClassic,
  broadcast: IllustrationBroadcast,
  editorial: IllustrationEditorial,
  scouting: IllustrationScouting,
};

// Delega la ilustración SVG de portada de artículo según el diseño visual activo.
export default function Illustration(props) {
  const { theme } = useTheme();
  const Variant = ILLUSTRATIONS[theme] ?? IllustrationClassic;
  return <Variant {...props} />;
}
