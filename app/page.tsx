import { getSessionUser, checkAccess } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { getDashboard } from '@/lib/market-data';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import Ticker from '@/components/Ticker';
import AuthRedirect from '@/components/AuthRedirect';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = getSessionUser();
  if (!user) return <AuthRedirect />;
  const access = checkAccess(user, '/');
  const lang = getLang();

  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>⛔</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>{t(lang, 'noAccess')}</div>
          <div>{access.message || access.code}</div>
        </div>
      </div>
    );
  }

  const data = await getDashboard();
  const rp = getStore().risk_profiles.get(user.id) || null;

  return (
    <>
      <Ticker cards={data.cards} />
      <DashboardClient cards={data.cards} riskProfile={rp ? { score: rp.score, profile: rp.profile } : null} />
    </>
  );
}