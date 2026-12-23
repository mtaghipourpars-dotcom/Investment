import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getAsset } from '@/lib/assets';
import { getAssetDetail } from '@/lib/market-data';
import { fmtPrice, fmtPct } from '@/lib/format';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import { computeExtendedTechnical } from '@/lib/technical-pro';
import AssetChart from '@/components/AssetChart';
import IndicatorList from '@/components/IndicatorList';
import ExtendedTechPanel from '@/components/ExtendedTechPanel';
import AuthRedirect from '@/components/AuthRedirect';
import type { Range } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Page({ params, searchParams }: { params:{ assetId:string }; searchParams:{ range?:string } }) {
  const user = getSessionUser();
  if (!user) return <AuthRedirect />;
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
  const ext = computeExtendedTechnical(data.candles);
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
        <div style={{ fontSize:'10px', color:'#787b86' }}>
          <span className={'tile-st ' + (data.status === 'live' ? 'lv' : 'dm')} style={{ marginLeft: '6px' }}>{data.status.toUpperCase()}</span>
          {t(lang, 'source')}: {q.source}
        </div>
      </div>
      <div className="dgrid">
        <div className="cpanel"><AssetChart candles={data.candles} indicators={data.indicators} assetId={data.assetId} range={range} theme={data.theme} /></div>
        <aside className="rrail"><IndicatorList indicators={data.indicators} candles={data.candles} price={q.price} /></aside>
      </div>
      <ExtendedTechPanel rows={ext.rows} patterns={ext.patterns} levels={ext.levels} assetId={data.assetId} />
    </div>
  );
}