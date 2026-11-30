// Perfil del usuario autenticado (12 · Mi perfil, RF3). Responsable: Ivan.
//   GET   /api/me/profile → publicUser + memberSince (GET /api/auth/me no devuelve created_at)
//   PATCH /api/me/profile  { name, currentPassword?, newPassword?, repeat? } → perfil actualizado
//         (ya validado con validateProfileUpdate; la contraseña solo cambia si llega newPassword)

import { prisma } from '../db.js';
import { AppError } from '../errors/AppError.js';
import { publicUser } from '../utils/users.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { isDemoEmail } from '../../shared/demoAccounts.js';

const PROFILE_FIELDS = { id: true, name: true, email: true, role: true, created_at: true };
const WRONG_PASSWORD = 'La contraseña actual no es correcta';

const profileOf = (user) => ({ ...publicUser(user), memberSince: user.created_at });

/** GET /api/me/profile → datos públicos del usuario más su fecha de alta */
export async function detail(req, res) {
  const user = await prisma.users.findUnique({ where: { id: req.user.id }, select: PROFILE_FIELDS });
  if (!user) throw AppError.notFound('No se ha encontrado tu perfil');
  res.json(profileOf(user));
}

/** PATCH /api/me/profile → cambia el nombre y, si se pide, la contraseña (comprobando la actual) */
export async function update(req, res) {
  // Las cuentas de demostración las usan los botones «Acceso rápido» de 14 · Acceso: no se cambian
  if (isDemoEmail(req.user.email)) {
    throw AppError.conflict('Las cuentas de demostración no se pueden editar. Crea tu propia cuenta para probarlo.');
  }
  const { name, currentPassword, newPassword } = req.body;
  const data = { name: name.trim() };

  if (newPassword) {
    const current = await prisma.users.findUnique({ where: { id: req.user.id }, select: { password_hash: true } });
    if (!current) throw AppError.notFound('No se ha encontrado tu perfil');
    if (!(await verifyPassword(currentPassword, current.password_hash))) {
      throw AppError.badRequest(WRONG_PASSWORD, { currentPassword: WRONG_PASSWORD });
    }
    data.password_hash = await hashPassword(newPassword);
  }

  const user = await prisma.users.update({ where: { id: req.user.id }, data, select: PROFILE_FIELDS });
  if (newPassword) {
    // Con la contraseña nueva, las demás sesiones abiertas de esta cuenta (otro navegador) se cierran; esta sigue
    await prisma.$executeRaw`DELETE FROM session WHERE sid <> ${req.sessionID} AND (sess->>'userId') = ${String(req.user.id)}`;
  }
  res.json(profileOf(user));
}
