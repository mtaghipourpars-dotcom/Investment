import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getSessionUser, logAudit, logActivity } from '@/lib/auth';

function parseUser(u:any) {
  return {
    ...u,
    permitted_pages: u.permitted_pages ? JSON.parse(u.permitted_pages) : [],
    permitted_weekdays: u.permitted_weekdays ? JSON.parse(u.permitted_weekdays) : null,
  };
}

export async function GET() {
  const u = getSessionUser();
  if (!u || u.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const rows = db().prepare('SELECT id, email, name, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time, created_at FROM users ORDER BY id DESC').all();
  return NextResponse.json({ users: (rows as any[]).map(parseUser) });
}

export async function POST(req: Request) {
  const admin = getSessionUser();
  if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await req.json();
  const { email, name, password, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time } = body;
  if (!email || !name || !password) return NextResponse.json({ error: 'فیلدهای الزامی خالی است' }, { status: 400 });
  if (password.length < 6) return NextResponse.json({ error: 'رمز حداقل ۶ کاراکتر' }, { status: 400 });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const pages = permitted_pages && Array.isArray(permitted_pages) ? permitted_pages : ['/', '/asset/*', '/settings'];
    const weekdays = permitted_weekdays && Array.isArray(permitted_weekdays) && permitted_weekdays.length > 0 ? JSON.stringify(permitted_weekdays) : null;
    const result = db().prepare(
      'INSERT INTO users (email, name, password_hash, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
    ).run(
      email, name, hash, role || 'user', status || 'active',
      JSON.stringify(pages), weekdays,
      access_from_date || null, access_to_date || null,
      access_from_time || null, access_to_time || null
    );
    logAudit(admin.id, admin.email, 'USER_CREATE', 'user', String(result.lastInsertRowid), null, { email, name, role, status });
    logActivity(Number(result.lastInsertRowid), email, 'ACCOUNT_CREATED', 'SUCCESS', 'Created by ' + admin.email);
    return NextResponse.json({ ok: true, id: result.lastInsertRowid });
  } catch (e:any) {
    return NextResponse.json({ error: 'ایمیل تکراری است' }, { status: 400 });
  }
}