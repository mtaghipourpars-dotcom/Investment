// C:\bazar02\fix-dashboard.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();

writeFileSync(join(ROOT, 'app/page.tsx'), `import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getDashboard } from '@/lib/market-data';
import { THEME_COLORS } from '@/lib/assets';
import { fmtPrice, fmtPct } from '@/lib/format';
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

  return (
    <>
      <Ticker cards={cards} />
      <div className="content">
        <div className="mgrid">
          {cards.map((c, i) => {
            const color = THEME_COLORS[c.theme];
            const up = c.quote ? (c.quote.changePct || 0) >= 0 : false;
            const sp = c.sparkline || [];
            const mn = sp.length ? Math.min(...sp) : 0;
            const mx = sp.length ? Math.max(...sp) : 1;
            const rg = mx - mn || 1;
            const path = sp.length > 1
              ? 'M ' + sp.map((v, idx) => ((idx/(sp.length-1))*240).toFixed(1)+','+(64-((v-mn)/rg)*64).toFixed(1)).join(' L ')
              : '';
            const area = path ? path + ' L 240,64 L 0,64 Z' : '';
            const name = lang === 'fa' ? c.nameFa : c.nameEn;
            const st = c.status === 'live' ? t(lang, 'stLive') : c.status === 'demo' ? t(lang, 'stDemo') : t(lang, 'stNa');

            return (
              <Link key={c.assetId} href={'/asset/' + c.assetId} className="tile">
                <div className="tile-h">
                  <div className="tile-sym-w">
                    <span className="tile-ico">{c.icon}</span>
                    <div>
                      <div className="tile-sym">{c.symbol}</div>
                      <div className="tile-nm">{name}</div>
                    </div>
                  </div>
                  <span className={'tile-st ' + (c.status === 'live' ? 'lv' : c.status === 'demo' ? 'dm' : 'na')}>{st}</span>
                </div>
                {c.quote ? (
                  <>
                    <div className="tile-pr" style={{ color: c.status === 'demo' ? color : '#fff' }}>
                      {fmtPrice(c.quote.price, c.quote.unit, lang)}
                    </div>
                    <div>
                      <span className={'tile-cg ' + (up ? 'up' : 'dn')}>
                        {up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}
                      </span>
                    </div>
                    <div className="tile-ch">
                      <svg viewBox="0 0 240 64" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id={'g'+i} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity=".3"/>
                            <stop offset="100%" stopColor={color} stopOpacity="0"/>
                          </linearGradient>
                        </defs>
                        {area && <path d={area} fill={'url(#g'+i+')'}/>}
                        {path && <path className="ln" d={path} stroke={color} pathLength={1}/>}
                      </svg>
                    </div>
                  </>
                ) : (
                  <div style={{ color:'#f23645', fontSize:'11px', padding:'20px 0', lineHeight:1.6 }}>{c.reason}</div>
                )}
                <div className="tile-f">
                  <span>
                    <span className={'sdot ' + (c.status === 'live' ? 'lv' : 'dm')}></span>
                    {c.quote ? c.quote.source : '—'}
                  </span>
                  <span>{st}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}`, 'utf8');

console.log('Fixed: app/page.tsx (KPI & title removed)');