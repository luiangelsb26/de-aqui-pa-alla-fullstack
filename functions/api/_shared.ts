export interface OrderRow {
  id: string;
  name: string;
  phone: string;
  service: string;
  pickup: string;
  destination: string;
  pickup_map: string;
  delivery_map: string;
  requested_when: string;
  size: string;
  weight: string;
  details: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Env {
  DB: {
    prepare(sql: string): {
      bind(...values: unknown[]): {
        run(): Promise<unknown>;
        all<T = unknown>(): Promise<{ results: T[] }>;
      };
    };
  };
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
}

export type HandlerContext = { request: Request; env: Env; params: Record<string, string> };

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return origin === new URL(request.url).origin;
}

export function validMap(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname;
  } catch {
    return false;
  }
}

export function cookieValue(request: Request, name: string): string | null {
  const cookie = request.headers.get('Cookie') ?? '';
  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return entry ? entry.slice(name.length + 1) : null;
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function signature(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return base64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))));
}

export async function createSession(secret: string): Promise<string> {
  const payload = base64Url(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + 12 * 60 * 60 * 1000 })));
  return `${payload}.${await signature(payload, secret)}`;
}

export async function hasAdminSession(request: Request, secret: string | undefined): Promise<boolean> {
  if (!secret) return false;
  const token = cookieValue(request, 'dapa_admin');
  if (!token) return false;
  const [payload, supplied, ...extra] = token.split('.');
  if (!payload || !supplied || extra.length) return false;
  try {
    const expected = await signature(payload, secret);
    if (expected.length !== supplied.length) return false;
    let difference = 0;
    for (let index = 0; index < expected.length; index++) difference |= expected.charCodeAt(index) ^ supplied.charCodeAt(index);
    if (difference !== 0) return false;
    const decoded = atob(payload.replaceAll('-', '+').replaceAll('_', '/'));
    const session = JSON.parse(decoded) as { exp?: number };
    return typeof session.exp === 'number' && session.exp > Date.now();
  } catch {
    return false;
  }
}

export function sessionCookie(request: Request, value: string, maxAge = 43200): string {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `dapa_admin=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}

export async function requireAdmin(context: HandlerContext): Promise<Response | null> {
  if (!await hasAdminSession(context.request, context.env.ADMIN_SESSION_SECRET)) {
    return json({ error: 'No autorizado.' }, 401);
  }
  return null;
}