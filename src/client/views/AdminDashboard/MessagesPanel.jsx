import { useState } from 'react';
import ErrorState from '../../components/ErrorState/ErrorState.jsx';
import FieldError from '../../components/FieldError/FieldError.jsx';
import LoadingState from '../../components/LoadingState/LoadingState.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { deleteAdminMessage, getAdminMessages } from '../../services/admin.js';
import { shortDate } from '../../services/format.js';
import { useApi } from '../../services/useApi.js';
import AdminIcon from './AdminIcons.jsx';
import { useAdminAction } from './useAdminAction.js';

// Pestaña «Mensajes» de 20 · Administración: lo que escriben los visitantes en 16 · Contacto
// (GET /api/admin/messages). «Responder» abre el correo; «Marcar como atendido» lo borra de la lista.
const MESSAGES_PER_PAGE = 10;

export default function MessagesPanel({ onStatsChange }) {
  const [page, setPage] = useState(1);
  const query = { limit: MESSAGES_PER_PAGE, offset: (page - 1) * MESSAGES_PER_PAGE };
  const { data, error, loading, reload } = useApi((signal) => getAdminMessages(query, { signal }), [page]);

  const messages = data?.items ?? [];
  const totalPages = Math.ceil((data?.total ?? 0) / MESSAGES_PER_PAGE);
  const { sending, statusMessage, errorMessage, runAction } = useAdminAction({
    itemCount: messages.length,
    page,
    setPage,
    reload,
    onStatsChange,
  });

  function markDone(message) {
    // Atender = borrar el mensaje (no hay estado «leído»): se confirma antes
    if (!window.confirm(`¿Marcar como atendido el mensaje de ${message.name}? Se borrará de la lista.`)) return;
    runAction(() => deleteAdminMessage(message.id), {
      successMessage: `Mensaje de ${message.name} marcado como atendido.`,
      removed: true,
    });
  }

  return (
    <div className="admin-reports">
      <FieldError>{errorMessage}</FieldError>
      <p className="admin-reports__message" role="status">
        {statusMessage}
      </p>

      {loading && !data ? (
        <LoadingState label="Cargando mensajes…" />
      ) : error ? (
        <ErrorState error={error} title="No se han podido cargar los mensajes" onRetry={reload} />
      ) : messages.length === 0 ? (
        <p className="admin-empty">No hay mensajes de contacto pendientes.</p>
      ) : (
        <>
          <ul className="admin-messages">
            {messages.map((message) => (
              <li key={message.id} className="admin-card admin-message">
                <div className="admin-message__head">
                  <span className="admin-message__subject">{message.subject}</span>
                  <span className="admin-message__date">{shortDate(message.createdAt)}</span>
                </div>
                <p className="admin-message__from">
                  {message.name} · <a href={`mailto:${message.email}`}>{message.email}</a>
                </p>
                <p className="admin-message__text">{message.message}</p>
                <div className="admin-actions">
                  <a
                    className="admin-action admin-action--win"
                    href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  >
                    <span className="admin-action__text">Responder</span>
                  </a>
                  <button
                    type="button"
                    className="admin-action admin-action--loss"
                    disabled={sending}
                    onClick={() => markDone(message)}
                  >
                    <AdminIcon name="check" />
                    <span className="admin-action__text">Marcar como atendido</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} label="Paginación de mensajes" />
        </>
      )}
    </div>
  );
}
