import { json, requireAdmin, sameOrigin, type HandlerContext } from '../../_shared';

const statuses = new Set(['received', 'quoted', 'approved', 'in_transit', 'delivered', 'cancelled']);

export async function onRequestPatch(context: HandlerContext): Promise<Response> {
  const denied = await requireAdmin(context);
  if (denied) return denied;
  if (!sameOrigin(context.request)) return json({ error: 'Origen no permitido.' }, 403);

  let status = '';
  try {
    const body = await context.request.json() as { status?: unknown };
    status = typeof body.status === 'string' ? body.status : '';
  } catch {
    return json({ error: 'Solicitud inválida.' }, 400);
  }
  const id = context.params.id;
  if (!statuses.has(status) || !id || id.length > 64) return json({ error: 'Estado o pedido inválido.' }, 400);

  try {
    const result = await context.env.DB.prepare('UPDATE orders SET status = ?, updated_at = datetime(\'now\') WHERE id = ?').bind(status, id).run();
    const changes = (result as { meta?: { changes?: number } }).meta?.changes;
    if (changes === 0) return json({ error: 'No encontramos ese pedido.' }, 404);
    return json({ ok: true });
  } catch {
    return json({ error: 'No pudimos actualizar el pedido.' }, 503);
  }
}