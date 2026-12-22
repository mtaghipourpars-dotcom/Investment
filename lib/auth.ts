import { cookies } from 'next/headers';
import crypto from 'crypto';
import { db } from './db';
import { checkPolicy, hasPageAccess } from './access-policy';
import type { FullUser, AccessResult, UserStatus, UserRole } from './types';

export function createSession(userId: number) {
  const id = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 30*24*3600*1000).toISOString();
  db().prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(id, userId, expires);
  return { id, expires };
}

export function getSessionUser(): FullUser | null {
  const sid = cookies().get('bp_session')?.value;
  if (!sid) return null;
  const r = db().prepare(
    'SELECT u.id, u.email, u.name, u.role, u.status, u.permitted_pages, u.permitted_weekdays, u.access_from_date, u.access_to_date, u.access_from_time, u.access_to_time, s.expires_at, s.id as sid FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?'
  ).get(sid) as any;
  if (!r) return null;
  if (new Date(r.expires_at) < new Date()) {
    db().prepare('DELETE FROM sessions WHERE id = ?').run(sid);
    return null;
  }
  let pages: string[] = [];
  try { pages = r.permitted_pages ? JSON.parse(r.permitted_pages) : []; } catch {}
  let weekdays: number[] | null = null;
  try { weekdays = r.permitted_weekdays ? JSON.parse(r.permitted_weekdays) : null; } catch {}
  return {
    id: r.id, email: r.email, name: r.name,
    role: r.role as UserRole,
    status: (r.status || 'active') as UserStatus,
    permitted_pages: pages,
    permitted_weekdays: weekdays,
    access_from_date: r.access_from_date,
    access_to_date: r.access_to_date,
    access_from_time: r.access_from_time,
    access_to_time: r.access_to_time,
    sessionId: r.sid,
  };
}

export function destroySession(sid: string) {
  db().prepare('DELETE FROM sessions WHERE id = ?').run(sid);
}

export function checkAccess(user: FullUser, page?: string): AccessResult {
  if (user.role === 'admin') return { ok: true };
  if (user.status && user.status !== 'active') return { ok: false, code: 'ACCOUNT_' + user.status.toUpperCase(), message: 'Account is ' + user.status };
  const pres = checkPolicy({
    access_from_date: user.access_from_date,
    access_to_date: user.access_to_date,
    access_from_time: user.access_from_time,
    access_to_time: user.access_to_time,
    permitted_weekdays: user.permitted_weekdays,
    timezone: 'Asia/Tehran',
  });
  if (!pres.ok) return pres;
  if (page && !hasPageAccess(page, user.permitted_pages || [])) {
    return { ok: false, code: 'PAGE_NOT_PERMITTED', message: 'No access to this page' };
  }
  return { ok: true };
}

export function logActivity(userId: number | null, email: string | null, type: string, result: string, description?: string) {
  try {
    db().prepare('INSERT INTO activity_logs (user_id, user_email, event_type, result, description, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      userId, email, type, result, description || null, new Date().toISOString()
    );
  } catch {}
}

export function logAudit(adminId: number, adminEmail: string, action: string, targetType: string, targetId: string, before?: any, after?: any) {
  try {
    db().prepare('INSERT INTO admin_audit_logs (admin_id, admin_email, action, target_type, target_id, before_json, after_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
      adminId, adminEmail, action, targetType, targetId,
      before ? JSON.stringify(before) : null,
      after ? JSON.stringify(after) : null,
      new Date().toISOString()
    );
  } catch {}
}