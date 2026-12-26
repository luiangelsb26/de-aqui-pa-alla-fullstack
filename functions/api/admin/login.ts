import { createSession, json, sameOrigin, sessionCookie, type HandlerContext } from '../_shared';

export async function onRequestPost({ request, env }: HandlerContext): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'Origen no permitido.' }, 403);
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return json({ error: 'El acceso de administración todavía no está configurado.' }, 503);

  let password = '';
  try {
    const body = await request.json() as { password?: unknown };
    password = typeof body.password === 'string' ? body.password : '';
  } catch {
    return json({ error: 'Solicitud inválida.' }, 400);
  }
  if (password.length > 500 || password !== env.ADMIN_PASSWORD) return json({ error: 'Contraseña incorrecta.' }, 401);

  const session = await createSession(env.ADMIN_SESSION_SECRET);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, session) });
}