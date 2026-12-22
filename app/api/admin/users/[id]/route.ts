import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getSessionUser, logAudit } from '@/lib/auth';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const admin = getSessionUser();
  if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const id = parseInt(params.id);
  const body = await req.json();
  const { name, password, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time } = body;
  const before = db().prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  if (!before) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });

  const fields:string[] = []; const values:any[] = [];
  if (name) { fields.push('name=?'); values.push(name); }
  if (password) { fields.push('password_hash=?'); values.push(bcrypt.hashSync(password, 10)); }
  if (role) { fields.push('role=?'); values.push(role); }
  if (status) { fields.push('status=?'); values.push(status); }
  if (permitted_pages !== undefined) {
    fields.push('permitted_pages=?');
    values.push(Array.isArray(permitted_pages) && permitted_pages.length > 0 ? JSON.stringify(permitted_pages) : null);
  }
  if (permitted_weekdays !== undefined) {
    fields.push('permitted_weekdays=?');
    values.push(Array.isArray(permitted_weekdays) && permitted_weekdays.length > 0 ? JSON.stringify(permitted_weekdays) : null);
  }
  fields.push('access_from_date=?'); values.push(access_from_date || null);
  fields.push('access_to_date=?'); values.push(access_to_date || null);
  fields.push('access_from_time=?'); values.push(access_from_time || null);
  fields.push('access_to_time=?'); values.push(access_to_time || null);
  values.push(id);

  db().prepare('UPDATE users SET ' + fields.join(', ') + ' WHERE id=?').run(...values);
  const after = db().prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  logAudit(admin.id, admin.email, 'USER_UPDATE', 'user', String(id), before, after);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const admin = getSessionUser();
  if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const id = parseInt(params.id);
  if (id === admin.id) return NextResponse.json({ error: 'نمی‌توانید خودتان را حذف کنید' }, { status: 400 });
  const before = db().prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  if (!before) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 });
  db().prepare('DELETE FROM users WHERE id=?').run(id);
  logAudit(admin.id, admin.email, 'USER_DELETE', 'user', String(id), before, null);
  return NextResponse.json({ ok: true });
}