-- Artículo oculto por moderación (20 · Administración, «Aceptar y ocultar» un reporte).
-- No sale en ningún listado ni se puede abrir; solo lo ven su autor y los administradores, y el autor no puede
-- volver a publicarlo. Conserva published_at (el CHECK de published_at solo afecta a PUBLISHED).
-- Va solo en esta migración: PostgreSQL no deja usar un valor nuevo de un enum en la transacción que lo añade.
ALTER TYPE article_status ADD VALUE 'HIDDEN';
