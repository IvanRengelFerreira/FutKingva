// 20 · Panel de administración (RF8): estadísticas, gestión de usuarios y moderación de reportes.
// Todas las rutas exigen rol de administrador (middleware/auth.js).

import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from '../db.js';
import { AppError } from '../errors/AppError.js';
import { readId } from '../utils/params.js';
import { toLikePattern, foldedLike } from '../utils/search.js';
import { publicUser } from '../utils/users.js';
import { disconnectUser } from '../realtime/socket.js';
import { REPORT_STATUSES, USER_ROLES, USER_STATUSES } from '../../shared/validation/admin.js';
import { isDemoEmail } from '../../shared/demoAccounts.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_OFFSET = 0;
const SEARCH_MAX = 100;

const ADMIN_USER_FIELDS = { id: true, name: true, email: true, role: true, status: true, created_at: true };
const REPORT_FIELDS = {
  id: true,
  reason: true,
  status: true,
  created_at: true,
  article_id: true,
  articles: {
    select: {
      title: true,
      users: { select: { name: true } },
    },
  },
  users_reports_reporter_idTousers: { select: { name: true } },
};

function readIntParam(value, { min, max, field }) {
  const range = max !== undefined ? `entre ${min} y ${max}` : `mayor o igual que ${min}`;
  const error = () =>
    AppError.badRequest(`El parámetro ${field} no es válido`, { [field]: `Tiene que ser un entero ${range}` });

  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw error();
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || (max !== undefined && parsed > max)) throw error();
  return parsed;
}

function readPagination(query) {
  const limit =
    query.limit !== undefined && query.limit !== ''
      ? readIntParam(query.limit, { min: 1, max: MAX_LIMIT, field: 'limit' })
      : DEFAULT_LIMIT;
  const offset =
    query.offset !== undefined && query.offset !== ''
      ? readIntParam(query.offset, { min: 0, field: 'offset' })
      : DEFAULT_OFFSET;
  return { limit, offset };
}

function readEnumFilter(value, allowed, field, label) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw AppError.badRequest(`El filtro de ${label} no es válido`, { [field]: `Valor de ${label} no válido` });
  }
  return value.toUpperCase();
}

function readSearch(value) {
  if (value === undefined || value === '') return null;
  if (typeof value !== 'string') {
    throw AppError.badRequest('El texto de búsqueda no es válido', { search: 'Tiene que ser texto' });
  }
  const trimmed = value.trim();
  if (trimmed.length > SEARCH_MAX) {
    throw AppError.badRequest('El texto de búsqueda es demasiado largo', {
      search: `No puede superar los ${SEARCH_MAX} caracteres`,
    });
  }
  return trimmed || null;
}

async function buildUsersWhere(query) {
  const search = readSearch(query.search);
  const role = readEnumFilter(query.role, USER_ROLES, 'role', 'rol');
  const status = readEnumFilter(query.status, USER_STATUSES, 'status', 'estado');

  return {
    ...(role ? { role } : {}),
    ...(status ? { status } : {}),
    ...(search ? { id: { in: await findUserIdsMatching(search) } } : {}),
  };
}

// Ids de los usuarios cuyo nombre o email contiene lo buscado, sin distinguir mayúsculas ni tildes («jose» → «José»)
async function findUserIdsMatching(search) {
  const pattern = toLikePattern(search);
  const rows = await prisma.$queryRaw`
    SELECT id FROM users
    WHERE ${foldedLike(Prisma.sql`name`, pattern)} OR ${foldedLike(Prisma.sql`email`, pattern)}
  `;
  return rows.map((row) => row.id);
}

function adminUser(user, currentUserId) {
  return {
    ...publicUser(user),
    status: user.status.toLowerCase(),
    registeredAt: user.created_at,
    isCurrentUser: user.id === currentUserId,
  };
}

function adminReport(report) {
  return {
    id: report.id,
    reason: report.reason,
    status: report.status.toLowerCase(),
    createdAt: report.created_at,
    content: report.articles?.title ?? null,
    type: 'article',
    articleId: report.article_id ?? null,
    author: report.articles?.users?.name ?? null,
    reporter: report.users_reports_reporter_idTousers?.name ?? null,
  };
}

/** GET /api/admin/stats → contadores del panel (messages: mensajes de contacto sin borrar) */
export async function stats(req, res) {
  const [users, editors, blockedAccounts, pendingReports, messages] = await Promise.all([
    prisma.users.count(),
    prisma.users.count({ where: { role: 'EDITOR' } }),
    prisma.users.count({ where: { status: 'BLOCKED' } }),
    prisma.reports.count({ where: { status: 'PENDING' } }),
    prisma.contact_messages.count(),
  ]);

  res.json({ users, editors, blockedAccounts, pendingReports, messages });
}

/** GET /api/admin/users → listado paginado y filtrable por búsqueda, rol y estado */
export async function listUsers(req, res) {
  const { limit, offset } = readPagination(req.query);
  const where = await buildUsersWhere(req.query);

  const [rows, total] = await Promise.all([
    prisma.users.findMany({
      where,
      select: ADMIN_USER_FIELDS,
      orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
      take: limit,
      skip: offset,
    }),
    prisma.users.count({ where }),
  ]);

  res.json({
    items: rows.map((user) => adminUser(user, req.user.id)),
    total,
    limit,
    offset,
  });
}

// Las cuentas de demostración no se tocan: las usan los botones «Acceso rápido de prueba» de 14 · Acceso
const DEMO_ACCOUNT = 'Las cuentas de demostración no se pueden modificar ni eliminar';

async function ensureOtherUser(id, currentUserId, selfMessage) {
  if (id === currentUserId) throw AppError.conflict(selfMessage);
  const existing = await prisma.users.findUnique({ where: { id }, select: { id: true, email: true } });
  if (!existing) throw AppError.notFound('No existe ese usuario');
  if (isDemoEmail(existing.email)) throw AppError.conflict(DEMO_ACCOUNT);
}

/** PATCH /api/admin/users/:id  { role?, status? } → usuario actualizado */
export async function updateUser(req, res) {
  const id = readId(req.params.id, 'id del usuario');
  await ensureOtherUser(id, req.user.id, 'No puedes cambiar el rol ni el estado de tu propia cuenta');

  const data = {};
  if (req.body.role !== undefined) data.role = req.body.role.toUpperCase();
  if (req.body.status !== undefined) data.status = req.body.status.toUpperCase();

  const updated = await prisma.users.update({ where: { id }, data, select: ADMIN_USER_FIELDS });
  // Bloqueado: sus pestañas abiertas dejan de recibir avisos en directo al momento
  if (updated.status === 'BLOCKED') disconnectUser(id);
  res.json(adminUser(updated, req.user.id));
}

/** DELETE /api/admin/users/:id → 204 */
export async function deleteUser(req, res) {
  const id = readId(req.params.id, 'id del usuario');
  await ensureOtherUser(id, req.user.id, 'No puedes eliminar tu propia cuenta');

  await prisma.users.delete({ where: { id } });
  disconnectUser(id);
  res.status(204).end();
}

/** GET /api/admin/reports → listado paginado de reportes (pendientes por defecto) */
export async function listReports(req, res) {
  const { limit, offset } = readPagination(req.query);
  const status = readEnumFilter(req.query.status, REPORT_STATUSES, 'status', 'estado') ?? 'PENDING';
  const where = { status };

  const [rows, total] = await Promise.all([
    prisma.reports.findMany({
      where,
      select: REPORT_FIELDS,
      orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
      take: limit,
      skip: offset,
    }),
    prisma.reports.count({ where }),
  ]);

  res.json({
    items: rows.map(adminReport),
    total,
    limit,
    offset,
  });
}

/** PATCH /api/admin/reports/:id  { action: 'dismiss' (descartar) | 'remove' (aceptar y ocultar) } → reporte resuelto */
export async function resolveReport(req, res) {
  const id = readId(req.params.id, 'id del reporte');
  const { action } = req.body;
  const nextStatus = action === 'remove' ? 'RESOLVED' : 'DISMISSED';

  // La misma hora para este reporte y los que se cierran con él: «Ocultos» la enseña como fecha de ocultación
  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const report = await tx.reports.findUnique({
      where: { id },
      select: { id: true, status: true, article_id: true },
    });
    if (!report) throw AppError.notFound('No existe ese reporte');
    if (report.status !== 'PENDING') throw AppError.conflict('Este reporte ya se ha resuelto');

    // Comprobamos status = PENDING al actualizar para evitar que dos administradores lo resuelvan a la vez
    const { count } = await tx.reports.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: nextStatus, resolved_at: now, resolved_by: req.user.id },
    });
    if (count === 0) throw AppError.conflict('Este reporte ya se ha resuelto');

    // Aceptar el reporte oculta el artículo (solo lo ven su autor y los administradores, y el autor no puede volver
    // a publicarlo). No se borra: reports.article_id lleva ON DELETE CASCADE y perderíamos el historial.
    // Los demás reportes pendientes del mismo artículo quedan resueltos con este.
    if (action === 'remove' && report.article_id != null) {
      await tx.articles.update({ where: { id: report.article_id }, data: { status: 'HIDDEN' } });
      await tx.reports.updateMany({
        where: { article_id: report.article_id, status: 'PENDING' },
        data: { status: 'RESOLVED', resolved_at: now, resolved_by: req.user.id },
      });
    }

    return tx.reports.findUnique({ where: { id }, select: REPORT_FIELDS });
  });

  res.json(adminReport(updated));
}

// --- Artículos ocultos por moderación ------------------------------------------

/** GET /api/admin/articles/hidden → artículos ocultos tras aceptar un reporte, con el motivo del último */
export async function listHiddenArticles(req, res) {
  const { limit, offset } = readPagination(req.query);
  const where = { status: 'HIDDEN' };
  const [rows, total] = await Promise.all([
    prisma.articles.findMany({
      where,
      select: {
        id: true,
        title: true,
        updated_at: true,
        published_at: true,
        users: { select: { name: true } },
        // Del último ocultamiento (todos sus reportes comparten resolved_at), el primero que se envió
        reports: {
          where: { status: 'RESOLVED' },
          orderBy: [{ resolved_at: 'desc' }, { created_at: 'asc' }],
          take: 1,
          select: { reason: true, resolved_at: true },
        },
      },
      orderBy: [{ updated_at: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    }),
    prisma.articles.count({ where }),
  ]);

  res.json({
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      author: row.users?.name ?? null,
      reason: row.reports[0]?.reason ?? null,
      hiddenAt: row.reports[0]?.resolved_at ?? row.updated_at,
      draft: row.published_at === null, // Se ocultó siendo borrador: al sacarlo vuelve a borrador
    })),
    total,
    limit,
    offset,
  });
}

/**
 * PATCH /api/admin/articles/:id/restore → vuelve a publicarlo con su fecha de publicación → { status }.
 * Si se ocultó siendo borrador (sin fecha), vuelve a borrador: el CHECK de articles no deja PUBLISHED sin fecha.
 */
export async function restoreArticle(req, res) {
  const id = readId(req.params.id, 'id del artículo');
  // Solo si sigue oculto (where con status): si otro administrador ya lo restauró, 409
  const published = await prisma.articles.updateMany({
    where: { id, status: 'HIDDEN', published_at: { not: null } },
    data: { status: 'PUBLISHED' },
  });
  const draft = published.count
    ? { count: 0 }
    : await prisma.articles.updateMany({
        where: { id, status: 'HIDDEN', published_at: null },
        data: { status: 'DRAFT' },
      });
  if (published.count + draft.count === 0) {
    const exists = await prisma.articles.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw AppError.notFound('No existe ese artículo');
    throw AppError.conflict('Este artículo ya no está oculto');
  }
  res.json({ status: published.count ? 'published' : 'draft' });
}
