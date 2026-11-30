import { Link } from 'react-router';

// Editar, ver (los publicados y los ocultos: estos solo los ven su autor y los administradores) y eliminar.
// Un artículo oculto tras un reporte no se puede editar ni eliminar (se conserva con sus reportes).
export default function ArticleActions({ article, onRemove }) {
  const hidden = article.status === 'hidden';
  const readable = article.status === 'published' || hidden;
  const hiddenTitle = 'Oculto por moderación tras un reporte';
  return (
    <div className="editor-dashboard__actions">
      {hidden ? (
        <button
          type="button"
          className="editor-dashboard__action editor-dashboard__action--edit"
          disabled
          aria-label={`Editar «${article.title}» (oculto por moderación)`}
          title={hiddenTitle}
        />
      ) : (
        <Link
          className="editor-dashboard__action editor-dashboard__action--edit"
          to={`/editor/articulo/${article.id}`}
          aria-label={`Editar «${article.title}»`}
          title="Editar"
        />
      )}
      {readable ? (
        <Link
          className="editor-dashboard__action editor-dashboard__action--view"
          to={`/analisis/${article.id}`}
          aria-label={`Ver «${article.title}»`}
          title="Ver"
        />
      ) : (
        <button
          type="button"
          className="editor-dashboard__action editor-dashboard__action--view"
          disabled
          aria-label={`Ver «${article.title}» (todavía no está publicado)`}
          title="Todavía no está publicado"
        />
      )}
      <button
        type="button"
        className="editor-dashboard__action editor-dashboard__action--delete"
        onClick={() => onRemove(article)}
        disabled={hidden}
        aria-label={`Eliminar «${article.title}»${hidden ? ' (oculto por moderación)' : ''}`}
        title={hidden ? hiddenTitle : 'Eliminar'}
      />
    </div>
  );
}
