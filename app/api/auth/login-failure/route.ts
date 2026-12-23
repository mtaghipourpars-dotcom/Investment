import { NextResponse } from 'next/server';
import { checkLoginFailureRateLimit } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

// Safe audit log endpoint for unauthenticated failed login attempts (never accepts/logs passwords)
export async function POST(req: Request) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  if (!checkLoginFailureRateLimit(ip)) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 120) : 'unknown';
  const rawCode =
    typeof body?.errorCode === 'string'
      ? body.errorCode.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 64)
      : 'auth/error';
  console.log(
    JSON.stringify({
      severity: 'INFO',
      event: 'LOGIN_FAILED',
      email: rawEmail,
      errorCode: rawCode,
      timestamp: new Date().toISOString(),
    })
  );
  return NextResponse.json({ ok: true });
}
