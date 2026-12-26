import { json, requireAdmin, type HandlerContext, type OrderRow } from '../_shared';

const statuses = new Set(['received', 'quoted', 'approved', 'in_transit', 'delivered', 'cancelled']);

export async function onRequestGet(context: HandlerContext): Promise<Response> {
  const denied = await requireAdmin(context);
  if (denied) return denied;
  const status = new URL(context.request.url).searchParams.get('status') ?? '';
  try {
    const result = status && statuses.has(status)
      ? await context.env.DB.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 200').bind(status).all<OrderRow>()
      : await context.env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').bind().all<OrderRow>();
    return json({ orders: result.results });
  } catch {
    return json({ error: 'No pudimos cargar los pedidos.' }, 503);
  }
}