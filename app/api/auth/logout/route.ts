import { NextResponse } from 'next/server';
import { getSessionUser, destroySession, logActivity } from '@/lib/auth';

export async function POST() {
  const u = getSessionUser();
  if (u) {
    destroySession(u.sessionId);
    logActivity(u.id, u.email, 'LOGOUT', 'SUCCESS', 'User logged out');
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete('bp_session');
  return res;
}