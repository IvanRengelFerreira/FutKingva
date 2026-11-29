// Reglas del formulario «Reportar» de 09 · Artículo (RF8: el administrador modera lo que reportan los usuarios).
// Las usan los dos lados con el mismo código:
//   cliente:  views/Article/ReportForm.jsx (error junto al campo antes de enviar)
//   servidor: routes/articles.js con validate() (400 con los mismos mensajes)
// JavaScript puro, sin dependencias, para que funcione en Node y en el navegador.

import { text } from './common.js';

export const REPORT_REASON_MIN = 10;
export const REPORT_REASON_MAX = 500;

/** Reporte de un artículo: { reason } */
export function validateReport({ reason } = {}) {
  const value = text(reason).trim();
  if (!value) return { reason: 'Cuéntanos qué problema tiene el artículo' };
  if (value.length < REPORT_REASON_MIN) {
    return { reason: `El motivo tiene que tener al menos ${REPORT_REASON_MIN} caracteres` };
  }
  if (value.length > REPORT_REASON_MAX) {
    return { reason: `El motivo no puede tener más de ${REPORT_REASON_MAX} caracteres` };
  }
  return {};
}
