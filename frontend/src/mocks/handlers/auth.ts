import { http, HttpResponse } from 'msw';
import { users, passwords, findUserByEmail, makeToken, uuid, now } from '../data';
import type { User } from '@/types';

const BASE = 'http://localhost:4000';

function unauthorized() {
  return HttpResponse.json({ error: 'unauthorized' }, { status: 401 });
}

export function getAuthenticatedUser(request: Request): User | null {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.replace('Bearer ', '').trim();
  if (!token) return null;

  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'mock') return null;
    const payload = JSON.parse(atob(parts[1])) as { user_id: string; exp: number };
    if (payload.exp < Date.now()) return null;
    return users.find((u) => u.id === payload.user_id) ?? null;
  } catch {
    return null;
  }
}

export const authHandlers = [
  // POST /auth/register
  http.post(`${BASE}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name?: string; email?: string; password?: string };
    const fields: Record<string, string> = {};
    if (!body.name) fields.name = 'is required';
    if (!body.email) fields.email = 'is required';
    if (!body.password) fields.password = 'is required';
    if (Object.keys(fields).length > 0) {
      return HttpResponse.json({ error: 'validation failed', fields }, { status: 400 });
    }
    if (findUserByEmail(body.email!)) {
      return HttpResponse.json(
        { error: 'validation failed', fields: { email: 'already taken' } },
        { status: 400 }
      );
    }
    const user: User = {
      id: uuid(),
      name: body.name!,
      email: body.email!,
      created_at: now(),
    };
    users.push(user);
    passwords[user.id] = body.password!;
    const token = makeToken(user.id, user.email);
    return HttpResponse.json({ token, user }, { status: 201 });
  }),

  // POST /auth/login
  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    const fields: Record<string, string> = {};
    if (!body.email) fields.email = 'is required';
    if (!body.password) fields.password = 'is required';
    if (Object.keys(fields).length > 0) {
      return HttpResponse.json({ error: 'validation failed', fields }, { status: 400 });
    }
    const user = findUserByEmail(body.email!);
    if (!user || passwords[user.id] !== body.password) {
      return unauthorized();
    }
    const token = makeToken(user.id, user.email);
    return HttpResponse.json({ token, user }, { status: 200 });
  }),
];

export { unauthorized };
