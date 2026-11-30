// 20 · Panel de administración (RF8): estadísticas, usuarios, moderación de reportes y mensajes de contacto.
// Rutas del servidor en src/server/routes/admin.js (solo administradores).

import { apiFetch } from './client.js';

/** Contadores del panel: { users, editors, blockedAccounts, pendingReports, messages } */
export const getAdminStats = (options) => apiFetch('/admin/stats', options);

/** Listado paginado de usuarios con filtros opcionales (?search, ?role, ?status, ?limit, ?offset) */
export const getAdminUsers = (query, options) => apiFetch('/admin/users', { ...options, query });

/** Cambia el rol y/o estado de un usuario: { role?, status? } → usuario actualizado */
export const updateAdminUser = (id, body) => apiFetch(`/admin/users/${id}`, { method: 'PATCH', body });

/** Elimina un usuario → 204 */
export const deleteAdminUser = (id) => apiFetch(`/admin/users/${id}`, { method: 'DELETE' });

/** Listado paginado de reportes (?status, ?limit, ?offset) */
export const getAdminReports = (query, options) => apiFetch('/admin/reports', { ...options, query });

/** Resuelve un reporte pendiente: action = 'dismiss' (descartar) | 'remove' (aceptar y ocultar el artículo) */
export const resolveAdminReport = (id, action) =>
  apiFetch(`/admin/reports/${id}`, { method: 'PATCH', body: { action } });

/** Artículos ocultos por moderación (?limit, ?offset) */
export const getHiddenArticles = (query, options) => apiFetch('/admin/articles/hidden', { ...options, query });

/** Vuelve a publicar un artículo oculto → { status: 'published' | 'draft' } (si se ocultó siendo borrador) */
export const restoreHiddenArticle = (id) => apiFetch(`/admin/articles/${id}/restore`, { method: 'PATCH' });

/** Mensajes de 16 · Contacto, los más recientes primero (?limit, ?offset) */
export const getAdminMessages = (query, options) => apiFetch('/admin/messages', { ...options, query });

/** Marca un mensaje de contacto como atendido (lo borra) → 204 */
export const deleteAdminMessage = (id) => apiFetch(`/admin/messages/${id}`, { method: 'DELETE' });
