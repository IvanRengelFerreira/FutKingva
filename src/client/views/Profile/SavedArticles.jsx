import { useState } from 'react';
import { Link } from 'react-router';
import ArticleCard from '../../components/ArticleCard/ArticleCard.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import { useApi } from '../../services/useApi.js';
import { getSavedArticles, unsaveArticle } from '../../services/articles.js';
import { cardProps } from '../../components/ArticleCard/cardProps.js';

// Pestaña «Artículos guardados» de 12 · Mi perfil: lo guardado con el marcador de 09 · Artículo
// (GET /api/me/saved-articles). «Quitar» lo saca de la lista (DELETE /api/me/saved-articles/:id).
export default function SavedArticles() {
  const { data, error, loading, reload } = useApi((signal) => getSavedArticles({ signal }), []);
  const [removed, setRemoved] = useState(() => new Set());
  const [removing, setRemoving] = useState(null);
  const [message, setMessage] = useState('');

  if (loading && !data) return <LoadingState label="Cargando artículos guardados…" />;
  if (error)
    return <ErrorState error={error} title="No se han podido cargar tus artículos guardados" onRetry={reload} />;

  const articles = data.items.filter((article) => !removed.has(article.id));

  async function remove(article) {
    setRemoving(article.id);
    setMessage('');
    try {
      await unsaveArticle(article.id);
      setRemoved((current) => new Set(current).add(article.id));
      setMessage(`«${article.title}» ya no está en tus guardados`);
    } catch (removeError) {
      setMessage(removeError.message);
    } finally {
      setRemoving(null);
    }
  }

  return (
    <>
      <p className="profile__message" role="status">
        {message}
      </p>
      {articles.length === 0 ? (
        <p className="profile__empty">
          Todavía no has guardado ningún análisis. Pulsa el marcador de un artículo para leerlo más tarde.{' '}
          <Link to="/analisis">Ver análisis →</Link>
        </p>
      ) : (
        <ul className="profile-saved">
          {articles.map((article) => (
            <li key={article.id} className="profile-saved__item">
              <ArticleCard {...cardProps(article)} layout="compact" />
              <button
                type="button"
                className="profile__action profile__action--danger"
                disabled={removing === article.id}
                onClick={() => remove(article)}
                aria-label={`Quitar «${article.title}» de guardados`}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
