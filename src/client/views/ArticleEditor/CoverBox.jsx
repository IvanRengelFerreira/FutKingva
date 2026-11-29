import TextField from '../../components/TextField/TextField.jsx';
import Illustration from '../../components/Illustration/Illustration.jsx';
import { coverProps } from '../../components/Illustration/coverProps.js';

// Portada del artículo: la ilustración de su categoría, que es lo que se guarda y se ve en Análisis.
// Lo que la completa depende de la categoría (articleForm.js › coverFor):
//   Táctica → la cifra del hexágono («91 %») · Crónica → el marcador («3 – 0») con los escudos de los dos primeros
//   equipos relacionados · Previa → los escudos de esos dos equipos · Datos → sus barras (si ya las tenía).
// No se suben imágenes: la web no tiene servidor de archivos (por eso no hay botón «Subir imagen»).
// preview: { category, cover, coverTeams } (coverPreview) · cover: form.cover · onChange(cover nuevo)
const SHORT_MAX = 40;

export default function CoverBox({ preview, cover, onChange }) {
  const { category } = preview;
  const illustration = coverProps(preview);

  return (
    <div className="article-editor__box">
      <h2 className="article-editor__box-title">Imagen de portada</h2>
      <Illustration className="article-editor__cover" type={category} {...illustration} />
      {category === 'Táctica' && (
        <TextField
          size="sm"
          label="Cifra de la portada"
          placeholder="Por ejemplo, 91 %"
          maxLength={SHORT_MAX}
          value={cover?.type === 'stat' ? (cover.value ?? '') : ''}
          onChange={(event) => onChange({ type: 'stat', value: event.target.value })}
        />
      )}
      {category === 'Crónica' && (
        <TextField
          size="sm"
          label="Marcador de la portada"
          placeholder="Por ejemplo, 3 – 0"
          maxLength={SHORT_MAX}
          hint="Los escudos son los de los dos primeros equipos relacionados"
          value={cover?.type === 'match' ? (cover.score ?? '') : ''}
          onChange={(event) =>
            onChange({ ...(cover?.type === 'match' ? cover : {}), type: 'match', score: event.target.value })
          }
        />
      )}
      {category === 'Previa' && (
        <p className="article-editor__cover-hint">
          Salen los escudos de los dos primeros equipos de «Jugadores y equipos relacionados».
        </p>
      )}
    </div>
  );
}
