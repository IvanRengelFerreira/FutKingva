import { useRef, useState } from 'react';
import { TAG_MAX, TAGS_MAX } from '../../../shared/validation/article.js';

// Etiquetas del artículo: lista con × y botón «+ Añadir» que abre un campo de texto.
// Mismos límites que el servidor: TAGS_MAX etiquetas de TAG_MAX letras, sin repetir (sin mirar mayúsculas).
export default function TagsField({ tags, onChange }) {
  const [newTag, setNewTag] = useState(null); // null = no se está escribiendo una etiqueta
  const [notice, setNotice] = useState(''); // «Ya está» si se repite una etiqueta
  const cancelled = useRef(false); // Esc al escribir una etiqueta: no se añade al perder el foco

  function addTag(event) {
    event.preventDefault();
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const tag = newTag?.trim();
    const repeated = tags.some((item) => item.toLowerCase() === tag?.toLowerCase());
    if (tag && !repeated && tags.length < TAGS_MAX) onChange([...tags, tag]);
    setNotice(repeated ? `La etiqueta «${tag}» ya está puesta` : '');
    setNewTag(null);
  }

  function cancelOnEscape(event) {
    if (event.key !== 'Escape') return;
    cancelled.current = true;
    setNewTag(null);
  }

  return (
    <div className="article-editor__group">
      <span className="article-editor__label" id="tags-label">
        Etiquetas
      </span>
      <ul className="article-editor__chips" aria-labelledby="tags-label">
        {tags.map((tag) => (
          <li key={tag} className="article-editor__chip">
            {tag}
            <button
              type="button"
              className="article-editor__chip-remove"
              aria-label={`Quitar la etiqueta ${tag}`}
              onClick={() => onChange(tags.filter((item) => item !== tag))}
            />
          </li>
        ))}
        <li>
          {tags.length >= TAGS_MAX ? (
            <span className="article-editor__label">Máximo {TAGS_MAX} etiquetas</span>
          ) : newTag === null ? (
            <button type="button" className="article-editor__add" onClick={() => setNewTag('')}>
              + Añadir
            </button>
          ) : (
            <form className="article-editor__add-form" onSubmit={addTag}>
              <input
                className="article-editor__add-input"
                aria-label="Nueva etiqueta"
                placeholder="Etiqueta + Enter"
                value={newTag}
                maxLength={TAG_MAX}
                onChange={(e) => setNewTag(e.target.value)}
                onBlur={addTag}
                onKeyDown={cancelOnEscape}
                autoFocus
              />
            </form>
          )}
        </li>
      </ul>
      <p className="article-editor__hint" role="status">
        {notice}
      </p>
    </div>
  );
}
