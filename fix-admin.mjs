// C:\bazar02\fix-admin.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();

// ۱) app/admin/page.tsx — parse JSON fields before passing to client
writeFileSync(join(ROOT, 'app/admin/page.tsx'), `import { redirect } from 'next/navigation';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { db } from '@/lib/db';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import AdminPanel from '@/components/AdminPanel';

export const dynamic = 'force-dynamic';

function parseJson(val: any, fallback: any) {
  if (val == null) return fallback;
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { const p = JSON.parse(val); return p ?? fallback; } catch { return fallback; }
  }
  return fallback;
}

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
  const raw = db().prepare('SELECT id, email, name, role, status, permitted_pages, permitted_weekdays, access_from_date, access_to_date, access_from_time, access_to_time, created_at FROM users ORDER BY id DESC').all() as any[];
  const users = raw.map(u => ({
    ...u,
    permitted_pages: parseJson(u.permitted_pages, []),
    permitted_weekdays: u.permitted_weekdays == null ? null : parseJson(u.permitted_weekdays, null),
  }));
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'adminTitle')}</div>
      <div className="page-sub">{t(lang, 'adminSub')}</div>
      <div style={{ marginTop:'20px' }}>
        <AdminPanel initialUsers={users} currentUserId={user.id} />
      </div>
    </div>
  );
}`, 'utf8');

// ۲) components/AdminPanel.tsx — fully defensive parsing + complete UI
writeFileSync(join(ROOT, 'components/AdminPanel.tsx'), `'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

interface U {
  id:number; email:string; name:string; role:string; status:string;
  permitted_pages:any; permitted_weekdays:any;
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

function parseArr(val:any): string[] {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
}

function parseWeekdays(val:any): number[] {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
}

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
  const [users, setUsers] = useState<U[]>(
    (initialUsers || []).map(u => ({
      ...u,
      permitted_pages: parseArr(u.permitted_pages),
      permitted_weekdays: parseWeekdays(u.permitted_weekdays),
    }))
  );
  const [editing, setEditing] = useState<U|null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<any>(defaultForm());
  const [error, setError] = useState('');

  const L = (fa:string, en:string) => lang === 'fa' ? fa : en;

  function openCreate() { setEditing(null); setCreating(true); setError(''); setForm(defaultForm()); }
  function openEdit(u:U) {
    setEditing(u); setCreating(true); setError('');
    const pages = parseArr(u.permitted_pages);
    const wds = parseWeekdays(u.permitted_weekdays);
    setForm({
      email:u.email, name:u.name, password:'', role:u.role, status:u.status || 'active',
      permitted_pages: pages.length > 0 ? [...pages] : ['/', '/asset/*'],
      permitted_weekdays: [...wds],
      access_from_date: u.access_from_date || '', access_to_date: u.access_to_date || '',
      access_from_time: u.access_from_time || '', access_to_time: u.access_to_time || '',
    });
  }
  function close() { setCreating(false); setEditing(null); setError(''); }

  async function refreshUsers() {
    const r = await fetch('/api/admin/users');
    if (!r.ok) return;
    const d = await r.json();
    const arr = (d.users || []).map((u:any) => ({
      ...u,
      permitted_pages: parseArr(u.permitted_pages),
      permitted_weekdays: parseWeekdays(u.permitted_weekdays),
    }));
    setUsers(arr);
    router.refresh();
  }

  async function save() {
    setError('');
    try {
      const payload = {
        ...form,
        permitted_pages: parseArr(form.permitted_pages),
        permitted_weekdays: parseWeekdays(form.permitted_weekdays),
      };
      const res = editing
        ? await fetch('/api/admin/users/' + editing.id, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) })
        : await fetch('/api/admin/users', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
      if (!res.ok) { const d = await res.json(); setError(d.error || 'Error'); return; }
      close();
      await refreshUsers();
    } catch { setError(L('خطا در ارتباط', 'Connection error')); }
  }

  async function del(id:number) {
    if (!confirm(L('حذف شود؟', 'Delete?'))) return;
    const r = await fetch('/api/admin/users/' + id, { method:'DELETE' });
    if (r.ok) { await refreshUsers(); }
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
                  const pages = parseArr(u.permitted_pages);
                  const pageSummary = pages.includes('*')
                    ? L('همه', 'All')
                    : (pages.length ? pages.length + ' ' + L('صفحه', 'pages') : L('هیچ', 'None'));
                  const wds = parseWeekdays(u.permitted_weekdays);
                  const wd = wds.length > 0
                    ? wds.length + ' ' + L('روز', 'days')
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
                      <input type="checkbox" checked={parseArr(form.permitted_pages).includes(p.value)}
                        onChange={() => setForm({ ...form, permitted_pages: toggleArr(parseArr(form.permitted_pages), p.value) })} />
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
                      <input type="checkbox" checked={parseWeekdays(form.permitted_weekdays).includes(w.value)}
                        onChange={() => setForm({ ...form, permitted_weekdays: toggleArr(parseWeekdays(form.permitted_weekdays), w.value) })} />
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
}`, 'utf8');

console.log('Fixed: app/admin/page.tsx');
console.log('Fixed: components/AdminPanel.tsx');
console.log('Done. Restart dev server.');