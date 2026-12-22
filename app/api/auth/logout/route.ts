import { NextResponse } from 'next/server';
import { getSessionUser, destroySession, logActivity } from '@/lib/auth';

export async function POST(req: Request) {
  const u = getSessionUser();
  if (u) {
    destroySession(u.sessionId);
    logActivity(u.id, u.email, 'LOGOUT', 'SUCCESS', 'User logged out');
  }
  const isHttps =
    req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https' ||
    req.url.startsWith('https://') ||
    req.headers.get('origin')?.startsWith('https://');
  const res = NextResponse.json({ ok: true });
  res.cookies.set('bp_session', '', {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    partitioned: isHttps,
    path: '/',
    maxAge: 0,
  });
  return res;
}