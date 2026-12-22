import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { createSession, logActivity } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) return NextResponse.json({ error: 'ایمیل و رمز عبور الزامی است' }, { status: 400 });
    const user = db().prepare('SELECT id, email, password_hash, status FROM users WHERE email = ?').get(email) as any;
    if (!user) {
      logActivity(null, email, 'LOGIN', 'FAILED', 'User not found');
      return NextResponse.json({ error: 'ایمیل یا رمز عبور اشتباه است' }, { status: 401 });
    }
    if (!bcrypt.compareSync(password, user.password_hash)) {
      logActivity(user.id, user.email, 'LOGIN', 'FAILED', 'Wrong password');
      return NextResponse.json({ error: 'ایمیل یا رمز عبور اشتباه است' }, { status: 401 });
    }
    if (user.status === 'suspended') {
      logActivity(user.id, user.email, 'LOGIN', 'DENIED', 'Account suspended');
      return NextResponse.json({ error: 'حساب کاربری معلق است' }, { status: 403 });
    }
    const session = createSession(user.id);
    logActivity(user.id, user.email, 'LOGIN', 'SUCCESS', 'User logged in');
    const res = NextResponse.json({ ok: true });
    res.cookies.set('bp_session', session.id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 30*24*3600, secure: false });
    return res;
  } catch (e:any) {
    console.error('LOGIN ERROR:', e);
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 });
  }
}