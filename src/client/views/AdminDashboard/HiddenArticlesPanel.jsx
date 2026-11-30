import { useState } from 'react';
import { Link } from 'react-router';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import FieldError from '../../components/FieldError/FieldError.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { getHiddenArticles, restoreHiddenArticle } from '../../services/admin.js';
import { shortDate } from '../../services/format.js';
import { useApi } from '../../services/useApi.js';
import AdminIcon from './AdminIcons.jsx';
import { useAdminAction } from './useAdminAction.js';

// Pestaña «Ocultos»: artículos ocultos al aceptar un reporte en Moderación (GET /api/admin/articles/hidden).
// El título enlaza al artículo (el administrador lo ve aunque esté oculto). «Volver a publicar», tras confirmar,
// lo devuelve a Análisis con su fecha de publicación de siempre (PATCH /api/admin/articles/:id/restore); uno que
// se ocultó siendo borrador vuelve a borrador.
const ARTICLES_PER_PAGE = 10;

export default function HiddenArticlesPanel({ onStatsChange }) {
  const [page, setPage] = useState(1);
  const query = { limit: ARTICLES_PER_PAGE, offset: (page - 1) * ARTICLES_PER_PAGE };
  const { data, error, loading, reload } = useApi((signal) => getHiddenArticles(query, { signal }), [page]);

  const articles = data?.items ?? [];
  const totalPages = Math.ceil((data?.total ?? 0) / ARTICLES_PER_PAGE);
  const { sending, statusMessage, errorMessage, runAction } = useAdminAction({
    itemCount: articles.length,
    page,
    setPage,
    reload,
    onStatsChange,
  });

  function restore(article) {
    // Uno que se ocultó siendo borrador (sin fecha de publicación) vuelve a borrador de su autor
    const result = article.draft ? 'vuelve a ser un borrador de su autor' : 'vuelve a estar publicado';
    const question = article.draft ? 'Volverá a ser un borrador de su autor.' : 'Se verá otra vez en Análisis.';
    if (!window.confirm(`¿Sacar «${article.title}» de ocultos? ${question}`)) return;
    runAction(() => restoreHiddenArticle(article.id), {
      successMessage: `«${article.title}» ${result}.`,
      removed: true,
      // Si otro administrador ya lo restauró, se refresca la lista
      onConflict: reload,
    });
  }

  return (
    <div className="admin-reports">
      <FieldError>{errorMessage}</FieldError>
      <p className="admin-reports__message" role="status">
        {statusMessage}
      </p>

      {loading && !data ? (
        <LoadingState label="Cargando artículos ocultos…" />
      ) : error ? (
        <ErrorState error={error} title="No se han podido cargar los artículos ocultos" onRetry={reload} />
      ) : articles.length === 0 ? (
        <p className="admin-empty">No hay artículos ocultos.</p>
      ) : (
        <>
          <ul className="admin-messages">
            {articles.map((article) => (
              <li key={article.id} className="admin-card admin-message">
                <div className="admin-message__head">
                  <Link className="admin-message__subject admin-report__link" to={`/analisis/${article.id}`}>
                    {article.title}
                  </Link>
                  <span className="admin-message__date">Oculto el {shortDate(article.hiddenAt)}</span>
                </div>
                <p className="admin-message__from">{article.author ?? 'Sin autor'}</p>
                {article.reason && <p className="admin-message__text">Motivo del reporte: {article.reason}</p>}
                <div className="admin-actions">
                  <button
                    type="button"
                    className="admin-action admin-action--win"
                    disabled={sending}
                    onClick={() => restore(article)}
                  >
                    <AdminIcon name="check" />
                    <span className="admin-action__text">
                      {article.draft ? 'Devolver a borrador' : 'Volver a publicar'}
                    </span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} label="Paginación de artículos ocultos" />
        </>
      )}
    </div>
  );
}
