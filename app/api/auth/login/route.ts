import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { createSession, logActivity } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPassword = String(password || '');
    if (!normalizedEmail || !normalizedPassword) return NextResponse.json({ error: 'ایمیل و رمز عبور الزامی است' }, { status: 400 });
    const user = db().prepare('SELECT id, email, password_hash, status FROM users WHERE email = ?').get(normalizedEmail) as any;
    if (!user) {
      logActivity(null, normalizedEmail, 'LOGIN', 'FAILED', 'User not found');
      return NextResponse.json({ error: 'ایمیل یا رمز عبور اشتباه است' }, { status: 401 });
    }
    if (!bcrypt.compareSync(normalizedPassword, user.password_hash)) {
      logActivity(user.id, user.email, 'LOGIN', 'FAILED', 'Wrong password');
      return NextResponse.json({ error: 'ایمیل یا رمز عبور اشتباه است' }, { status: 401 });
    }
    if (user.status === 'suspended') {
      logActivity(user.id, user.email, 'LOGIN', 'DENIED', 'Account suspended');
      return NextResponse.json({ error: 'حساب کاربری معلق است' }, { status: 403 });
    }
    const session = createSession(user.id);
    logActivity(user.id, user.email, 'LOGIN', 'SUCCESS', 'User logged in');
    const isHttps =
      req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https' ||
      req.url.startsWith('https://') ||
      req.headers.get('origin')?.startsWith('https://');
    const res = NextResponse.json({ ok: true });
    res.cookies.set('bp_session', session.id, {
      httpOnly: true,
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      partitioned: isHttps,
      path: '/',
      maxAge: 30 * 24 * 3600,
    });
    return res;
  } catch (e:any) {
    console.error('LOGIN ERROR:', e);
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 });
  }
}