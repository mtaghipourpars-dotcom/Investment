import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: Request) {
  const u = getSessionUser();
  if (!u || u.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const url = new URL(req.url);
  const type = url.searchParams.get('type') || 'activity';
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '100'), 500);
  if (type === 'audit') {
    const logs = db().prepare('SELECT * FROM admin_audit_logs ORDER BY id DESC LIMIT ?').all(limit);
    return NextResponse.json({ logs });
  }
  const logs = db().prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT ?').all(limit);
  return NextResponse.json({ logs });
}