import { useState } from 'react';
import TextField from '../../components/TextField/TextField.jsx';
import Button from '../../components/Button/Button.jsx';
import { useFormSubmit } from '../../services/useFormSubmit.js';
import { reportArticle } from '../../services/articles.js';
import { REPORT_REASON_MAX, validateReport } from '../../../shared/validation/report.js';

// «Reportar este artículo» al final de 09 · Artículo (RF8): el motivo llega al panel de moderación de
// 20 · Administración (POST /api/articles/:id/reports). Mismas reglas que el servidor (shared/validation/report.js).
// Solo se pinta con sesión; sin ella, Article.jsx lleva a Acceso.
export default function ReportForm({ articleId, onCancel, onSent }) {
  const [reason, setReason] = useState('');
  const { submitted, sending, serverFields, message, clearServerError, submit } = useFormSubmit();
  const errors = validateReport({ reason });

  function handleSubmit(event) {
    event.preventDefault();
    submit(async () => {
      await reportArticle(articleId, { reason: reason.trim() });
      onSent();
    }, errors);
  }

  return (
    <form className="article-report" onSubmit={handleSubmit} noValidate>
      <h2 className="article-report__title">Reportar este artículo</h2>
      <p className="article-report__intro">
        Cuéntanos qué problema tiene (datos falsos, contenido ofensivo…). El equipo de moderación lo revisará.
      </p>
      <TextField
        label="Motivo"
        multiline
        maxLength={REPORT_REASON_MAX}
        value={reason}
        error={(submitted && errors.reason) || serverFields.reason}
        onChange={(event) => {
          setReason(event.target.value);
          clearServerError('reason');
        }}
      />
      {message && (
        <p className="article-report__error" role="alert">
          {message}
        </p>
      )}
      <div className="article-report__actions">
        <Button variant="tertiary" onClick={onCancel} disabled={sending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={sending}>
          {sending ? 'Enviando…' : 'Enviar reporte'}
        </Button>
      </div>
    </form>
  );
}
