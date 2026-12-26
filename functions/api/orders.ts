import { json, sameOrigin, validMap, type HandlerContext } from './_shared';

type NewOrder = {
  name?: unknown;
  phone?: unknown;
  service?: unknown;
  pickup?: unknown;
  destination?: unknown;
  pickupMap?: unknown;
  deliveryMap?: unknown;
  when?: unknown;
  size?: unknown;
  weight?: unknown;
  details?: unknown;
  consent?: unknown;
};

const clean = (value: unknown, max: number): string => typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function onRequestPost({ request, env }: HandlerContext): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'Origen no permitido.' }, 403);
  let body: NewOrder;
  try {
    body = await request.json() as NewOrder;
  } catch {
    return json({ error: 'El pedido no tiene un formato válido.' }, 400);
  }

  const order = {
    name: clean(body.name, 100),
    phone: clean(body.phone, 9),
    service: clean(body.service, 80),
    pickup: clean(body.pickup, 200),
    destination: clean(body.destination, 200),
    pickupMap: clean(body.pickupMap, 2000),
    deliveryMap: clean(body.deliveryMap, 2000),
    when: clean(body.when, 80),
    size: clean(body.size, 100),
    weight: clean(body.weight, 100),
    details: clean(body.details, 2000),
  };

  if (!order.name || !/^[0-9]{9}$/.test(order.phone) || !order.service || !order.pickup || !order.destination ||
      !validMap(order.pickupMap) || !validMap(order.deliveryMap) || !order.size || !order.details || body.consent !== true) {
    return json({ error: 'Revisa los campos obligatorios, los dos enlaces de Maps y tu autorización para gestionar el pedido.' }, 400);
  }

  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(`INSERT INTO orders
      (id, name, phone, service, pickup, destination, pickup_map, delivery_map, requested_when, size, weight, details, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received')`)
      .bind(id, order.name, order.phone, order.service, order.pickup, order.destination, order.pickupMap,
        order.deliveryMap, order.when || 'Lo antes posible', order.size, order.weight || 'No estoy seguro', order.details)
      .run();
  } catch {
    return json({ error: 'No pudimos guardar tu solicitud en este momento. Intenta nuevamente en unos minutos.' }, 503);
  }
  return json({ id, status: 'received' }, 201);
}