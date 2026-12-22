// C:\bazar02\apply-uam.mjs
// Full rewrite: User Administration + Permissions + Validity + Logs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = process.cwd();
const F = {};

// ═══════════════════════════════════════════════════
F['lib/types.ts'] = `export type Range = '1d'|'1w'|'1M'|'3M'|'6M'|'1Y'|'3Y';
export type Unit = 'toman'|'usd'|'index';
export type Lang = 'fa'|'en';

export interface Candle { time:number; open:number; high:number; low:number; close:number; volume:number; }
export interface Quote { price:number; unit:Unit; changePct:number|null; changeAbs:number|null; high:number|null; low:number|null; updatedAt:string; source:string; stale:boolean; }
export interface AssetDef { id:string; nameFa:string; nameEn:string; symbol:string; icon:string; unit:Unit; theme:string; }
export interface Indicators { rsi:(number|null)[]; macdLine:(number|null)[]; macdSignal:(number|null)[]; macdHist:(number|null)[]; bbUpper:(number|null)[]; bbLower:(number|null)[]; bbMid:(number|null)[]; ma20:(number|null)[]; ma50:(number|null)[]; stochK:(number|null)[]; stochD:(number|null)[]; atr:(number|null)[]; obv:number[]; adx:(number|null)[]; }

export type UserStatus = 'active'|'inactive'|'suspended';
export type UserRole = 'admin'|'user';

export interface User {
  id:number; email:string; name:string; role:UserRole; status:UserStatus;
  permitted_pages:string[]; permitted_weekdays:number[]|null;
  access_from_date:string|null; access_to_date:string|null;
  access_from_time:string|null; access_to_time:string|null;
}
export interface FullUser extends User { sessionId:string; }
export interface AccessResult { ok:boolean; code?:string; message?:string; }`;

// ═══════════════════════════════════════════════════
F['lib/access-policy.ts'] = `export interface Policy {
  access_from_date: string | null; access_to_date: string | null;
  access_from_time: string | null; access_to_time: string | null;
  permitted_weekdays: number[] | null; timezone: string;
}
export interface PolicyResult { ok:boolean; code?:string; message?:string; }

const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export function checkPolicy(policy: Policy, now: Date = new Date()): PolicyResult {
  const tz = policy.timezone || 'Asia/Tehran';
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit',
    weekday:'long', hour:'2-digit', minute:'2-digit', hour12:false,
  });
  const parts = fmt.formatToParts(now);
  const get = (t:string) => parts.find(p => p.type === t)?.value || '';
  const dateStr = get('year') + '-' + get('month') + '-' + get('day');
  const timeStr = get('hour') + ':' + get('minute');
  const weekdayIdx = DAY_NAMES.indexOf(get('weekday'));

  if (policy.access_from_date && dateStr < policy.access_from_date) return { ok:false, code:'BEFORE_START_DATE', message:'Access begins ' + policy.access_from_date };
  if (policy.access_to_date && dateStr > policy.access_to_date) return { ok:false, code:'AFTER_END_DATE', message:'Access ended ' + policy.access_to_date };
  if (policy.permitted_weekdays && policy.permitted_weekdays.length > 0 && !policy.permitted_weekdays.includes(weekdayIdx)) return { ok:false, code:'WEEKDAY_NOT_PERMITTED', message:'Day not permitted' };
  if (policy.access_from_time && timeStr < policy.access_from_time) return { ok:false, code:'BEFORE_START_TIME', message:'Access begins ' + policy.access_from_time };
  if (policy.access_to_time && timeStr >= policy.access_to_time) return { ok:false, code:'AFTER_END_TIME', message:'Access ended ' + policy.access_to_time };
  return { ok:true };
}

export function hasPageAccess(page: string, pages: string[]): boolean {
  if (!pages || pages.length === 0) return false;
  if (pages.includes('*')) return true;
  for (const p of pages) {
    if (p === page) return true;
    if (p.endsWith('/*') && page.startsWith(p.slice(0, -1))) return true;
  }
  return false;
}`;

// ═══════════════════════════════════════════════════
F['lib/db.ts'] = `import Database from 'better-sqlite3';
import { join } from 'path';
import { mkdirSync } from 'fs';
import bcrypt from 'bcryptjs';

let _db: any = null;

export function db() {
  if (_db) return _db;
  const dir = join(process.cwd(), 'data');
  try { mkdirSync(dir, { recursive: true }); } catch {}
  _db = new Database(join(dir, 'bazaar.db'));
  _db.pragma('journal_mode = WAL');
  _db.exec([
    "CREATE TABLE IF NOT EXISTS users (",
    " id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,",
    " password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',",
    " access_from_date TEXT, access_to_date TEXT, access_from_time TEXT, access_to_time TEXT,",
    " created_at TEXT DEFAULT CURRENT_TIMESTAMP);",
    "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, expires_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE);",
    "CREATE TABLE IF NOT EXISTS activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, user_email TEXT, event_type TEXT NOT NULL, result TEXT NOT NULL, description TEXT, metadata TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);",
    "CREATE TABLE IF NOT EXISTS admin_audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER, admin_email TEXT, action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT, before_json TEXT, after_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);"
  ].join(' '));

  try { _db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'"); } catch {}
  try { _db.exec("ALTER TABLE users ADD COLUMN permitted_pages TEXT"); } catch {}
  try { _db.exec("ALTER TABLE users ADD COLUMN permitted_weekdays TEXT"); } catch {}
  try {
    _db.prepare("UPDATE users SET permitted_pages = ? WHERE permitted_pages IS NULL AND role = 'admin'").run(JSON.stringify(['*']));
    _db.prepare("UPDATE users SET permitted_pages = ? WHERE permitted_pages IS NULL AND role != 'admin'").run(JSON.stringify(['/', '/asset/*', '/settings']));
  } catch {}

  const admin = _db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    _db.prepare("INSERT INTO users (email, name, password_hash, role, status, permitted_pages) VALUES (?,?,?,?,?,?)").run(
      'admin@bazaar.local', 'Admin', hash, 'admin', 'active', JSON.stringify(['*'])
    );
    console.log('  Admin seeded: admin@bazaar.local / admin123');
  }
  return _db;
}`;

// ═══════════════════════════════════════════════════
F['lib/auth.ts'] = `import { cookies } from 'next/headers';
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
}`;

// ═══════════════════════════════════════════════════
F['app/api/auth/me/route.ts'] = `import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const u = getSessionUser();
  if (!u) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      id: u.id, name: u.name, email: u.email, role: u.role, status: u.status,
      permitted_pages: u.permitted_pages, permitted_weekdays: u.permitted_weekdays,
      access_from_date: u.access_from_date, access_to_date: u.access_to_date,
      access_from_time: u.access_from_time, access_to_time: u.access_to_time,
    },
  });
}`;

// ═══════════════════════════════════════════════════
F['app/api/auth/login/route.ts'] = `import { NextResponse } from 'next/server';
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
}`;

// ═══════════════════════════════════════════════════
F['app/api/auth/logout/route.ts'] = `import { NextResponse } from 'next/server';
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
}`;

// ═══════════════════════════════════════════════════
F['app/api/admin/users/route.ts'] = `import { NextResponse } from 'next/server';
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
}`;

// ═══════════════════════════════════════════════════
F['app/api/admin/users/[id]/route.ts'] = `import { NextResponse } from 'next/server';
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
}`;

// ═══════════════════════════════════════════════════
F['app/api/admin/logs/route.ts'] = `import { NextResponse } from 'next/server';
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
}`;

// ═══════════════════════════════════════════════════
F['components/Sidebar.tsx'] = `'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from '@/lib/i18n';

function canSee(page:string, user:any) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const pages = user.permitted_pages || [];
  if (pages.includes('*')) return true;
  for (const p of pages) {
    if (p === page) return true;
    if (p.endsWith('/*') && page.startsWith(p.slice(0, -1))) return true;
  }
  return false;
}

export default function Sidebar() {
  const path = usePathname();
  const { t } = useLang();
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => setMe(d?.user || null)).catch(() => {});
  }, [path]);

  const marketItems = [
    { href:'/', label:t('navDashboard'), icon:'📊' },
    { href:'/asset/gold_18k', label:t('navGold'), icon:'🥇' },
    { href:'/asset/usd_irr', label:t('navFx'), icon:'💵' },
    { href:'/asset/tse_index', label:t('navStock'), icon:'📈' },
    { href:'/asset/btc_usd', label:t('navCrypto'), icon:'₿' },
    { href:'/asset/usdt_usd', label:t('navTether'), icon:'💚' },
  ].filter(it => canSee(it.href, me));

  const toolItems = [
    { href:'/settings', label:t('navSettings'), icon:'⚙️', show: canSee('/settings', me) },
    { href:'/admin', label:t('navAdmin'), icon:'👥', show: me?.role === 'admin' },
  ].filter(it => it.show);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">📊</div>
        <div>
          <div className="logo-text">{t('appName')}</div>
          <div className="logo-sub">{t('tagline')}</div>
        </div>
      </div>
      {marketItems.length > 0 && <div className="nav-title">{t('navMarkets')}</div>}
      {marketItems.map(it => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
      {toolItems.length > 0 && <div className="nav-sep"></div>}
      {toolItems.length > 0 && <div className="nav-title">{t('navTools')}</div>}
      {toolItems.map(it => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
    </aside>
  );
}`;

// ═══════════════════════════════════════════════════
F['components/AdminPanel.tsx'] = `'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

interface U {
  id:number; email:string; name:string; role:string; status:string;
  permitted_pages:string[]|null; permitted_weekdays:number[]|null;
  access_from_date:string|null; access_to_date:string|null;
  access_from_time:string|null; access_to_time:string|null;
}

const PAGES = [
  { value:'*', label:'دسترسی کامل (همه صفحات)', labelEn:'Full access (all pages)' },
  { value:'/', label:'داشبورد', labelEn:'Dashboard' },
  { value:'/asset/*', label:'همه دارایی‌ها (طلا، ارز، بورس، رمز ارز، ...)', labelEn:'All assets' },
  { value:'/asset/gold_18k', label:'طلا و سکه', labelEn:'Gold' },
  { value:'/asset/usd_irr', label:'ارز', labelEn:'Currency' },
  { value:'/asset/tse_index', label:'بورس ایران', labelEn:'Iran Stock' },
  { value:'/asset/btc_usd', label:'بیت‌کوین', labelEn:'Bitcoin' },
  { value:'/asset/usdt_usd', label:'تتر', labelEn:'Tether' },
  { value:'/asset/car_median', label:'خودرو', labelEn:'Car' },
  { value:'/asset/housing_tehran', label:'مسکن', labelEn:'Housing' },
  { value:'/asset/fund_avg', label:'صندوق‌ها', labelEn:'Funds' },
  { value:'/settings', label:'تنظیمات', labelEn:'Settings' },
];

const WEEKDAYS = [
  { value:6, label:'شنبه', labelEn:'Sat' },
  { value:0, label:'یکشنبه', labelEn:'Sun' },
  { value:1, label:'دوشنبه', labelEn:'Mon' },
  { value:2, label:'سه‌شنبه', labelEn:'Tue' },
  { value:3, label:'چهارشنبه', labelEn:'Wed' },
  { value:4, label:'پنج‌شنبه', labelEn:'Thu' },
  { value:5, label:'جمعه', labelEn:'Fri' },
];

function defaultForm() {
  return {
    email:'', name:'', password:'', role:'user', status:'active',
    permitted_pages: ['/', '/asset/*'] as string[],
    permitted_weekdays: [] as number[],
    access_from_date:'', access_to_date:'', access_from_time:'', access_to_time:'',
  };
}

export default function AdminPanel({ initialUsers, currentUserId }: { initialUsers:U[]; currentUserId:number }) {
  const router = useRouter();
  const { lang } = useLang();
  const [tab, setTab] = useState<'users'|'logs'>('users');
  const [users, setUsers] = useState<U[]>(initialUsers);
  const [editing, setEditing] = useState<U|null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<any>(defaultForm());
  const [error, setError] = useState('');

  const L = (fa:string, en:string) => lang === 'fa' ? fa : en;

  function openCreate() { setEditing(null); setCreating(true); setError(''); setForm(defaultForm()); }
  function openEdit(u:U) {
    setEditing(u); setCreating(true); setError('');
    setForm({
      email:u.email, name:u.name, password:'', role:u.role, status:u.status || 'active',
      permitted_pages: u.permitted_pages && u.permitted_pages.length > 0 ? [...u.permitted_pages] : ['/', '/asset/*'],
      permitted_weekdays: u.permitted_weekdays ? [...u.permitted_weekdays] : [],
      access_from_date: u.access_from_date || '', access_to_date: u.access_to_date || '',
      access_from_time: u.access_from_time || '', access_to_time: u.access_to_time || '',
    });
  }
  function close() { setCreating(false); setEditing(null); setError(''); }

  async function save() {
    setError('');
    try {
      const res = editing
        ? await fetch('/api/admin/users/' + editing.id, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(form) })
        : await fetch('/api/admin/users', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(form) });
      if (!res.ok) { const d = await res.json(); setError(d.error || 'Error'); return; }
      close();
      const r = await fetch('/api/admin/users'); const d = await r.json();
      setUsers(d.users); router.refresh();
    } catch { setError(L('خطا در ارتباط', 'Connection error')); }
  }

  async function del(id:number) {
    if (!confirm(L('حذف شود؟', 'Delete?'))) return;
    const r = await fetch('/api/admin/users/' + id, { method:'DELETE' });
    if (r.ok) { const rr = await fetch('/api/admin/users'); const d = await rr.json(); setUsers(d.users); router.refresh(); }
  }

  function toggleArr(arr:any[], val:any):any[] {
    return arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];
  }

  function statusBadge(u:U) {
    if (u.role === 'admin') return { cls:'ok', label: L('مدیر', 'Admin') };
    if (u.status === 'inactive') return { cls:'off', label: L('غیرفعال', 'Inactive') };
    if (u.status === 'suspended') return { cls:'off', label: L('معلق', 'Suspended') };
    return { cls:'ok', label: L('فعال', 'Active') };
  }

  return (
    <>
      <div style={{ display:'flex', gap:'8px', marginBottom:'16px' }}>
        <button className={'admin-btn' + (tab === 'users' ? '' : ' sec')} onClick={() => setTab('users')}>
          {L('کاربران', 'Users')}
        </button>
        <button className={'admin-btn' + (tab === 'logs' ? '' : ' sec')} onClick={() => setTab('logs')}>
          {L('گزارش‌ها', 'Logs')}
        </button>
      </div>

      {tab === 'users' && (
        <>
          <div className="admin-head">
            <div style={{ fontSize:'11px', color:'#787b86' }}>{users.length} {L('کاربر', 'users')}</div>
            <button className="admin-btn" onClick={openCreate}>+ {L('کاربر جدید', 'New user')}</button>
          </div>
          <div style={{ overflowX:'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{L('نام / ایمیل', 'Name / Email')}</th>
                  <th>{L('نقش', 'Role')}</th>
                  <th>{L('وضعیت', 'Status')}</th>
                  <th>{L('صفحات مجاز', 'Pages')}</th>
                  <th>{L('اعتبار', 'Validity')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const s = statusBadge(u);
                  const pages = u.permitted_pages || [];
                  const pageSummary = pages.includes('*') ? L('همه', 'All') : (pages.length ? pages.length + ' ' + L('صفحه', 'pages') : L('هیچ', 'None'));
                  const wd = u.permitted_weekdays && u.permitted_weekdays.length > 0
                    ? u.permitted_weekdays.length + ' ' + L('روز', 'days')
                    : L('همه روزها', 'All days');
                  return (
                    <tr key={u.id}>
                      <td>
                        <b style={{ color:'#fff' }}>{u.name}</b>
                        <div style={{ direction:'ltr', fontSize:'10px', color:'#787b86' }}>{u.email}</div>
                      </td>
                      <td><span className={'pill ' + u.role}>{u.role === 'admin' ? L('مدیر', 'Admin') : L('کاربر', 'User')}</span></td>
                      <td><span className={'pill ' + s.cls}>{s.label}</span></td>
                      <td style={{ fontSize:'11px', color:'#60a5fa' }} title={pages.join(', ')}>{pageSummary}</td>
                      <td style={{ fontSize:'10px', color:'#787b86', lineHeight:1.6 }}>
                        {u.access_from_date || u.access_to_date
                          ? (u.access_from_date || '—') + ' → ' + (u.access_to_date || '—')
                          : L('همیشه', 'Always')}
                        {(u.access_from_time || u.access_to_time) && (
                          <div style={{ direction:'ltr' }}>{u.access_from_time || '—'} - {u.access_to_time || '—'}</div>
                        )}
                        <div>{wd}</div>
                      </td>
                      <td style={{ whiteSpace:'nowrap' }}>
                        <button className="admin-btn sec" style={{ padding:'4px 10px', fontSize:'11px' }} onClick={() => openEdit(u)}>
                          {L('ویرایش', 'Edit')}
                        </button>
                        {u.id !== currentUserId && (
                          <button className="admin-btn danger" style={{ padding:'4px 10px', fontSize:'11px', marginRight:'4px' }} onClick={() => del(u.id)}>
                            {L('حذف', 'Delete')}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'logs' && <LogsTab />}

      {creating && (
        <div className="modal-bg" onClick={close}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:'620px' }}>
            <div className="modal-title">{editing ? L('ویرایش کاربر', 'Edit user') : L('کاربر جدید', 'New user')}</div>
            {error && <div className="ferror">{error}</div>}

            <form autoComplete="off" onSubmit={e => { e.preventDefault(); save(); }}>
              <div className="form-row">
                <div className="fgroup">
                  <label className="flabel">{L('نام', 'Name')}</label>
                  <input className="finput" autoComplete="off" value={form.name} onChange={e => setForm({ ...form, name:e.target.value })} />
                </div>
                <div className="fgroup">
                  <label className="flabel">{L('ایمیل', 'Email')}</label>
                  <input className="finput" type="email" autoComplete="off" value={form.email} disabled={!!editing} onChange={e => setForm({ ...form, email:e.target.value })} dir="ltr" />
                </div>
              </div>

              <div className="fgroup">
                <label className="flabel">{L('رمز عبور', 'Password')} {editing ? L('(خالی = بدون تغییر)', '(blank = unchanged)') : ''}</label>
                <input className="finput" type="password" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password:e.target.value })} dir="ltr" />
              </div>

              <div className="form-row">
                <div className="fgroup">
                  <label className="flabel">{L('نقش', 'Role')}</label>
                  <select className="finput" value={form.role} onChange={e => setForm({ ...form, role:e.target.value })}>
                    <option value="user">{L('کاربر عادی', 'User')}</option>
                    <option value="admin">{L('مدیر', 'Admin')}</option>
                  </select>
                </div>
                <div className="fgroup">
                  <label className="flabel">{L('وضعیت حساب', 'Account status')}</label>
                  <select className="finput" value={form.status} onChange={e => setForm({ ...form, status:e.target.value })}>
                    <option value="active">{L('فعال', 'Active')}</option>
                    <option value="inactive">{L('غیرفعال', 'Inactive')}</option>
                    <option value="suspended">{L('معلق', 'Suspended')}</option>
                  </select>
                </div>
              </div>

              <div className="fgroup">
                <label className="flabel">{L('صفحات مجاز', 'Permitted pages')}</label>
                <div style={{ display:'flex', gap:'6px', marginBottom:'6px' }}>
                  <button type="button" className="admin-btn sec" style={{ padding:'3px 8px', fontSize:'10px' }} onClick={() => setForm({ ...form, permitted_pages: PAGES.filter(p => p.value !== '/admin').map(p => p.value) })}>
                    {L('انتخاب همه', 'Select all')}
                  </button>
                  <button type="button" className="admin-btn sec" style={{ padding:'3px 8px', fontSize:'10px' }} onClick={() => setForm({ ...form, permitted_pages: [] })}>
                    {L('هیچ‌کدام', 'None')}
                  </button>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:'5px', background:'#0d111a', border:'1px solid #2a2e39', borderRadius:'8px', padding:'10px', maxHeight:'160px', overflowY:'auto' }}>
                  {PAGES.map(p => (
                    <label key={p.value} style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'12px', cursor:'pointer' }}>
                      <input type="checkbox" checked={(form.permitted_pages || []).includes(p.value)}
                        onChange={() => setForm({ ...form, permitted_pages: toggleArr(form.permitted_pages || [], p.value) })} />
                      <span>{L(p.label, p.labelEn)}</span>
                      <code style={{ fontSize:'9px', color:'#60a5fa', direction:'ltr' }}>{p.value}</code>
                    </label>
                  ))}
                </div>
              </div>

              <div className="fgroup">
                <label className="flabel">{L('روزهای هفته مجاز (خالی = همه روزها)', 'Permitted weekdays (empty = all days)')}</label>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'8px', background:'#0d111a', border:'1px solid #2a2e39', borderRadius:'8px', padding:'10px' }}>
                  {WEEKDAYS.map(w => (
                    <label key={w.value} style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'12px', cursor:'pointer' }}>
                      <input type="checkbox" checked={(form.permitted_weekdays || []).includes(w.value)}
                        onChange={() => setForm({ ...form, permitted_weekdays: toggleArr(form.permitted_weekdays || [], w.value) })} />
                      {L(w.label, w.labelEn)}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="fgroup">
                  <label className="flabel">{L('از تاریخ', 'From date')}</label>
                  <input className="finput" type="date" value={form.access_from_date} onChange={e => setForm({ ...form, access_from_date:e.target.value })} />
                </div>
                <div className="fgroup">
                  <label className="flabel">{L('تا تاریخ', 'To date')}</label>
                  <input className="finput" type="date" value={form.access_to_date} onChange={e => setForm({ ...form, access_to_date:e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="fgroup">
                  <label className="flabel">{L('از ساعت', 'From time')}</label>
                  <input className="finput" type="time" value={form.access_from_time} onChange={e => setForm({ ...form, access_from_time:e.target.value })} />
                </div>
                <div className="fgroup">
                  <label className="flabel">{L('تا ساعت', 'To time')}</label>
                  <input className="finput" type="time" value={form.access_to_time} onChange={e => setForm({ ...form, access_to_time:e.target.value })} />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="admin-btn sec" onClick={close}>{L('انصراف', 'Cancel')}</button>
                <button type="submit" className="admin-btn">{editing ? L('ذخیره', 'Save') : L('ایجاد', 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function LogsTab() {
  const { lang } = useLang();
  const [type, setType] = useState<'activity'|'audit'>('activity');
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const L = (fa:string, en:string) => lang === 'fa' ? fa : en;

  useEffect(() => {
    setLoading(true);
    fetch('/api/admin/logs?type=' + type + '&limit=100')
      .then(r => r.ok ? r.json() : { logs: [] })
      .then(d => setLogs(d.logs || []))
      .finally(() => setLoading(false));
  }, [type]);

  function fmt(s:string) {
    if (!s) return '—';
    try { const d = s.includes('T') ? new Date(s) : new Date(s.replace(' ', 'T') + 'Z'); return d.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US'); }
    catch { return s; }
  }

  return (
    <>
      <div style={{ display:'flex', gap:'8px', marginBottom:'12px' }}>
        <button className={'admin-btn' + (type === 'activity' ? '' : ' sec')} onClick={() => setType('activity')}>
          {L('فعالیت کاربران', 'User activity')}
        </button>
        <button className={'admin-btn' + (type === 'audit' ? '' : ' sec')} onClick={() => setType('audit')}>
          {L('ممیزی مدیران', 'Admin audit')}
        </button>
      </div>
      {loading ? (
        <div style={{ padding:'20px', color:'#787b86' }}>{L('در حال بارگذاری...', 'Loading...')}</div>
      ) : logs.length === 0 ? (
        <div className="empty-box">{L('گزارشی وجود ندارد', 'No logs')}</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{L('زمان', 'Time')}</th>
                {type === 'activity' ? (
                  <><th>{L('کاربر', 'User')}</th><th>{L('رویداد', 'Event')}</th><th>{L('نتیجه', 'Result')}</th><th>{L('توضیح', 'Description')}</th></>
                ) : (
                  <><th>{L('مدیر', 'Admin')}</th><th>{L('عملیات', 'Action')}</th><th>{L('هدف', 'Target')}</th></>
                )}
              </tr>
            </thead>
            <tbody>
              {logs.map((log:any, i:number) => (
                <tr key={log.id}>
                  <td style={{ color:'#565a66' }}>{i + 1}</td>
                  <td style={{ direction:'ltr', fontSize:'10px', whiteSpace:'nowrap' }}>{fmt(log.created_at)}</td>
                  {type === 'activity' ? (
                    <>
                      <td style={{ direction:'ltr', fontSize:'11px' }}>{log.user_email || '—'}</td>
                      <td><span className="pill user">{log.event_type}</span></td>
                      <td><span className={'pill ' + (log.result === 'SUCCESS' ? 'ok' : 'off')}>{log.result}</span></td>
                      <td style={{ fontSize:'11px' }}>{log.description || '—'}</td>
                    </>
                  ) : (
                    <>
                      <td style={{ direction:'ltr', fontSize:'11px' }}>{log.admin_email || '—'}</td>
                      <td><span className="pill admin">{log.action}</span></td>
                      <td style={{ fontSize:'11px' }}>{log.target_type} #{log.target_id}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}`;

// ═══════════════════════════════════════════════════
// Server pages (complete, with checkAccess imported and enforced)
// ═══════════════════════════════════════════════════
F['app/page.tsx'] = `import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getDashboard } from '@/lib/market-data';
import { THEME_COLORS } from '@/lib/assets';
import { fmtPrice, fmtPct, fmtNum } from '@/lib/format';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import Ticker from '@/components/Ticker';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const access = checkAccess(user, '/');
  const lang = getLang();
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize:'24px', marginBottom:'8px' }}>⛔</div>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#fff', marginBottom:'8px' }}>{t(lang, 'noAccess')}</div>
          <div>{access.message || access.code}</div>
        </div>
      </div>
    );
  }
  const data = await getDashboard();
  const cards = data.cards;
  const upC = cards.filter(c => c.quote && (c.quote.changePct || 0) >= 0).length;
  const dnC = cards.filter(c => c.quote && (c.quote.changePct || 0) < 0).length;
  const volTxt = lang === 'fa' ? '۴۲.۵ میلیارد' : '42.5 B';
  return (
    <>
      <Ticker cards={cards} />
      <div className="content">
        <div className="page-title">{t(lang, 'dashTitle')}</div>
        <div className="page-sub">{t(lang, 'dashSub')}</div>
        <div className="kpi-strip">
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiUp')}</div><div className="kpi-val up">{fmtNum(upC, 0, lang)}</div></div>
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiDown')}</div><div className="kpi-val dn">{fmtNum(dnC, 0, lang)}</div></div>
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiVol')}</div><div className="kpi-val">{volTxt}</div></div>
        </div>
        <div className="mgrid">
          {cards.map((c, i) => {
            const color = THEME_COLORS[c.theme];
            const up = c.quote ? (c.quote.changePct || 0) >= 0 : false;
            const sp = c.sparkline || [];
            const mn = sp.length ? Math.min(...sp) : 0;
            const mx = sp.length ? Math.max(...sp) : 1;
            const rg = mx - mn || 1;
            const path = sp.length > 1 ? 'M ' + sp.map((v, idx) => ((idx/(sp.length-1))*240).toFixed(1)+','+(64-((v-mn)/rg)*64).toFixed(1)).join(' L ') : '';
            const area = path ? path + ' L 240,64 L 0,64 Z' : '';
            const name = lang === 'fa' ? c.nameFa : c.nameEn;
            const st = c.status === 'live' ? t(lang, 'stLive') : c.status === 'demo' ? t(lang, 'stDemo') : t(lang, 'stNa');
            return (
              <Link key={c.assetId} href={'/asset/' + c.assetId} className="tile">
                <div className="tile-h">
                  <div className="tile-sym-w">
                    <span className="tile-ico">{c.icon}</span>
                    <div><div className="tile-sym">{c.symbol}</div><div className="tile-nm">{name}</div></div>
                  </div>
                  <span className={'tile-st ' + (c.status === 'live' ? 'lv' : c.status === 'demo' ? 'dm' : 'na')}>{st}</span>
                </div>
                {c.quote ? (
                  <>
                    <div className="tile-pr" style={{ color: c.status === 'demo' ? color : '#fff' }}>{fmtPrice(c.quote.price, c.quote.unit, lang)}</div>
                    <div><span className={'tile-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}</span></div>
                    <div className="tile-ch">
                      <svg viewBox="0 0 240 64" preserveAspectRatio="none">
                        <defs><linearGradient id={'g'+i} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".3"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
                        {area && <path d={area} fill={'url(#g'+i+')'}/>}
                        {path && <path className="ln" d={path} stroke={color} pathLength={1}/>}
                      </svg>
                    </div>
                  </>
                ) : (
                  <div style={{ color:'#f23645', fontSize:'11px', padding:'20px 0', lineHeight:1.6 }}>{c.reason}</div>
                )}
                <div className="tile-f">
                  <span><span className={'sdot ' + (c.status === 'live' ? 'lv' : 'dm')}></span>{c.quote ? c.quote.source : '—'}</span>
                  <span>{st}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}`;

F['app/asset/[assetId]/page.tsx'] = `import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getAsset } from '@/lib/assets';
import { getAssetDetail } from '@/lib/market-data';
import { fmtPrice, fmtPct } from '@/lib/format';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import AssetChart from '@/components/AssetChart';
import IndicatorList from '@/components/IndicatorList';
import type { Range } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Page({ params, searchParams }: { params:{ assetId:string }; searchParams:{ range?:string } }) {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const asset = getAsset(params.assetId);
  if (!asset) notFound();
  const range = (searchParams.range || '1M') as Range;
  const lang = getLang();
  const access = checkAccess(user, '/asset/' + params.assetId);
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize:'24px', marginBottom:'8px' }}>⛔</div>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#fff', marginBottom:'8px' }}>{t(lang, 'noAccess')}</div>
          <div>{access.message || access.code}</div>
        </div>
      </div>
    );
  }
  const data = await getAssetDetail(params.assetId, range);
  if (!data) {
    return (
      <div className="content">
        <Link href="/" style={{ color:'#787b86', fontSize:'12px', display:'inline-block', marginBottom:'16px' }}>← {t(lang, 'back')}</Link>
        <div className="empty-box"><div style={{ fontSize:'24px', marginBottom:'8px' }}>⚠️</div><div style={{ fontSize:'14px', fontWeight:700, color:'#fff', marginBottom:'8px' }}>{t(lang, 'notFound')}</div></div>
      </div>
    );
  }
  const q = data.quote;
  const up = (q.changePct || 0) >= 0;
  const name = lang === 'fa' ? data.nameFa : data.nameEn;
  return (
    <div className="content">
      <Link href="/" style={{ color:'#787b86', fontSize:'12px', display:'inline-block', marginBottom:'12px' }}>← {t(lang, 'back')}</Link>
      <div className="ih">
        <div className="ih-l">
          <span className="ih-ico">{asset.icon}</span>
          <div>
            <div className="ih-nm">{name}</div>
            <div className="ih-sym">{asset.symbol} · {lang === 'fa' ? asset.nameEn : asset.nameFa}</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'baseline', gap:'10px' }}>
          <span className="ih-pr">{fmtPrice(q.price, q.unit, lang)}</span>
          <span className={'ih-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(q.changePct, lang)}</span>
        </div>
        <div style={{ fontSize:'10px', color:'#787b86' }}>{t(lang, 'source')}: {q.source}</div>
      </div>
      <div className="dgrid">
        <div className="cpanel"><AssetChart candles={data.candles} indicators={data.indicators} assetId={data.assetId} range={range} theme={data.theme} /></div>
        <aside className="rrail"><IndicatorList indicators={data.indicators} candles={data.candles} price={q.price} /></aside>
      </div>
    </div>
  );
}`;

F['app/settings/page.tsx'] = `import { redirect } from 'next/navigation';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const lang = getLang();
  const access = checkAccess(user, '/settings');
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize:'24px', marginBottom:'8px' }}>⛔</div>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#fff' }}>{t(lang, 'noAccess')}</div>
        </div>
      </div>
    );
  }
  const isFa = lang === 'fa';
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'settingsTitle')}</div>
      <div className="page-sub">{t(lang, 'settingsSub')}</div>
      <div className="settings-box" style={{ marginTop:'20px' }}>
        <div className="settings-head">📊 {isFa ? 'منابع داده' : 'Data Sources'}</div>
        <div className="settings-body">
          <table className="settings-table">
            <thead><tr><th>{isFa ? 'بازار' : 'Market'}</th><th>{isFa ? 'منبع' : 'Source'}</th><th>{isFa ? 'فرکانس' : 'Freq'}</th><th>{isFa ? 'نوع' : 'Type'}</th></tr></thead>
            <tbody>
              <tr><td>🥇 {isFa ? 'طلای ۱۸ عیار' : 'Gold 18K'}</td><td><code>24ayar.gold</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>💵 {isFa ? 'دلار آمریکا' : 'USD'}</td><td><code>Navasan</code></td><td>{isFa ? 'هر ۳۰ دقیقه' : '30m'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>📈 {isFa ? 'شاخص کل' : 'TSE Index'}</td><td><code>TSETMC</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'IP ایران' : 'Iran IP'}</span></td></tr>
              <tr><td>₿ {isFa ? 'بیت‌کوین' : 'Bitcoin'}</td><td><code>CoinGecko</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>💚 {isFa ? 'تتر' : 'Tether'}</td><td><code>CoinGecko</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>🚗 {isFa ? 'خودرو' : 'Car'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
              <tr><td>🏠 {isFa ? 'مسکن' : 'Housing'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
              <tr><td>💼 {isFa ? 'صندوق‌ها' : 'Funds'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="settings-box">
        <div className="settings-head">🧮 {isFa ? 'فرمول‌ها' : 'Formulas'}</div>
        <div className="settings-body" style={{ lineHeight:2 }}>
          <div><b style={{ color:'#60a5fa' }}>RSI:</b> <code>100 - 100/(1 + avgGain/avgLoss)</code></div>
          <div><b style={{ color:'#60a5fa' }}>MACD:</b> <code>EMA(12) - EMA(26)</code></div>
          <div><b style={{ color:'#60a5fa' }}>Bollinger:</b> <code>SMA(20) ± 2σ</code></div>
          <div><b style={{ color:'#60a5fa' }}>Stochastic:</b> <code>(C-L14)/(H14-L14)·100</code></div>
        </div>
      </div>
    </div>
  );
}`;

F['app/admin/page.tsx'] = `import { redirect } from 'next/navigation';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { db } from '@/lib/db';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import AdminPanel from '@/components/AdminPanel';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const lang = getLang();
  const access = checkAccess(user, '/admin');
  if (!access.ok || user.role !== 'admin') {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize:'24px', marginBottom:'8px' }}>⛔</div>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#fff' }}>{t(lang, 'adminNoAccess')}</div>
        </div>
      </div>
    );
  }
  const users = db().prepare('SELECT id, email, name, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time, created_at FROM users ORDER BY id DESC').all();
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'adminTitle')}</div>
      <div className="page-sub">{t(lang, 'adminSub')}</div>
      <div style={{ marginTop:'20px' }}>
        <AdminPanel initialUsers={users as any} currentUserId={user.id} />
      </div>
    </div>
  );
}`;

// Write all
let n = 0;
for (const [p, c] of Object.entries(F)) {
  const full = join(ROOT, p);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, c, 'utf8');
  n++;
  console.log('  [' + n + '/' + Object.keys(F).length + '] ' + p);
}
console.log('');
console.log('All ' + n + ' files written.');
console.log('Now restart: npm run dev -- -p 3001');