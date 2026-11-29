// Reportes de artículos (RF8): cualquier usuario con sesión puede denunciar un artículo publicado desde
// 09 · Artículo; el administrador los revisa en 20 · Administración (controllers/admin.js).
//   POST /api/articles/:id/reports  { reason } → 201 + { id, createdAt }
// Un usuario no puede tener dos reportes pendientes del mismo artículo (409).

import { prisma } from '../db.js';
import { AppError } from '../errors/AppError.js';
import { readId } from '../utils/params.js';

/** POST /api/articles/:id/reports */
export async function create(req, res) {
  const articleId = readId(req.params.id, 'id del artículo');
  const article = await prisma.articles.findFirst({
    where: { id: articleId, status: 'PUBLISHED', published_at: { lte: new Date() } },
    select: { id: true },
  });
  if (!article) throw AppError.notFound('No existe ese artículo');

  const pending = await prisma.reports.findFirst({
    where: { article_id: articleId, reporter_id: req.user.id, status: 'PENDING' },
    select: { id: true },
  });
  if (pending) throw AppError.conflict('Ya has reportado este artículo; el equipo lo está revisando');

  const saved = await prisma.reports.create({
    data: { article_id: articleId, reporter_id: req.user.id, reason: req.body.reason.trim() },
    select: { id: true, created_at: true },
  });
  res.status(201).json({ id: saved.id, createdAt: saved.created_at });
}
