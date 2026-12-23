import { getSessionUser, checkAccess } from '@/lib/auth';
import { db } from '@/lib/db';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import AdminPanel from '@/components/AdminPanel';
import AuthRedirect from '@/components/AuthRedirect';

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
  if (!user) return <AuthRedirect />;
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
}