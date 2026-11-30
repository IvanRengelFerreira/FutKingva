// Mensajes del formulario de 16 · Contacto, leídos desde 20 · Administración (pestaña «Mensajes»).
//   GET    /api/admin/messages?limit=&offset= → { items, total, limit, offset } (los más recientes primero)
//   DELETE /api/admin/messages/:id            → 204 (mensaje ya atendido)
// Solo administradores (routes/admin.js).

import { prisma } from '../db.js';
import { AppError } from '../errors/AppError.js';
import { readId, readPagination } from '../utils/params.js';

const MESSAGE_FIELDS = { id: true, name: true, email: true, subject: true, message: true, created_at: true };

const messageOf = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  subject: row.subject,
  message: row.message,
  createdAt: row.created_at,
});

/** GET /api/admin/messages */
export async function list(req, res) {
  const { limit, offset } = readPagination(req.query);
  const [rows, total] = await Promise.all([
    prisma.contact_messages.findMany({
      select: MESSAGE_FIELDS,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    }),
    prisma.contact_messages.count(),
  ]);
  res.json({ items: rows.map(messageOf), total, limit, offset });
}

/** DELETE /api/admin/messages/:id */
export async function remove(req, res) {
  const id = readId(req.params.id, 'id del mensaje');
  const { count } = await prisma.contact_messages.deleteMany({ where: { id } });
  if (count === 0) throw AppError.notFound('No existe ese mensaje');
  res.status(204).end();
}
