import { json, sameOrigin, sessionCookie, type HandlerContext } from '../_shared';

export async function onRequestPost({ request }: HandlerContext): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'Origen no permitido.' }, 403);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, '', 0) });
}