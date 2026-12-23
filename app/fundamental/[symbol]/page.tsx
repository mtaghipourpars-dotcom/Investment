'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { fmtNum, fmtPct } from '@/lib/format';

export default function FundamentalSymbolPage() {
  const params = useParams<{ symbol: string }>();
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [stock, setStock] = useState<any>(null);
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<'income' | 'balance' | 'cash'>('income');

  useEffect(() => {
    authFetch('/api/fundamental/' + encodeURIComponent(params.symbol))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setStock(d.stock))
      .catch(() => setErr(true));
  }, [params.symbol]);

  if (err) {
    return (
      <div className="content">
        <Link href="/fundamental" style={{ color: 'var(--ts)', fontSize: '12px' }}>← {isFa ? 'بازگشت به تحلیل بنیادی' : 'Back'}</Link>
        <div className="empty-box" style={{ marginTop: '14px' }}>{isFa ? 'نماد یافت نشد.' : 'Symbol not found.'}</div>
      </div>
    );
  }
  if (!stock) {
    return <div className="content"><div className="empty-box">{isFa ? 'در حال بارگذاری...' : 'Loading...'}</div></div>;
  }

  const upside = ((stock.fairValueToman - stock.priceToman) / stock.priceToman) * 100;

  return (
    <div className="content">
      <Link href="/fundamental" style={{ color: 'var(--ts)', fontSize: '12px', display: 'inline-block', marginBottom: '12px' }}>
        ← {isFa ? 'بازگشت به تحلیل بنیادی' : 'Back to Fundamentals'}
      </Link>

      <div className="ih">
        <div className="ih-l">
          <span className="ih-ico">🏢</span>
          <div>
            <div className="ih-nm">{stock.symbol} — {isFa ? stock.nameFa : stock.nameEn}</div>
            <div className="ih-sym">{isFa ? stock.sectorFa : stock.sectorEn} · {isFa ? 'ارزش بازار:' : 'MCap:'} {fmtNum(stock.marketCapT, 0, lang)} {isFa ? 'همت' : 'T'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span className="ih-pr">{fmtNum(stock.priceToman, 0, lang)} <small style={{ fontSize: '12px', color: 'var(--ts)' }}>{isFa ? 'تومان' : 'T'}</small></span>
          <span className={'ih-cg ' + (stock.changePct >= 0 ? 'up' : 'dn')}>{fmtPct(stock.changePct, lang)}</span>
        </div>
        <span className={'pill ' + (stock.score >= 80 ? 'ok' : stock.score >= 60 ? 'admin' : 'off')}>
          {isFa ? 'امتیاز بنیادی:' : 'Score:'} {stock.score}/100 (DEMO)
        </span>
      </div>

      {/* Fair Value & Ratios */}
      <div className="os-kpi-grid">
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'ارزش منصفانه (ضرایب)' : 'Fair Value (Multiples)'}</div>
          <div className="kpi-val">{fmtNum(stock.fairValueToman, 0, lang)}</div>
          <div className={upside >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px', fontWeight: 700 }}>
            {upside >= 0 ? '+' : ''}{upside.toFixed(1)}% {isFa ? 'پتانسیل' : 'upside'}
          </div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'ارزش منصفانه (DCF ساده)' : 'Fair Value (DCF)'}</div>
          <div className="kpi-val">{fmtNum(stock.dcfValueToman, 0, lang)}</div>
          <div className="page-sub">{isFa ? 'تنزیل جریان نقدی' : 'Discounted cash flow'}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">P/E vs {isFa ? 'صنعت' : 'Ind.'}</div>
          <div className="kpi-val">{stock.pe > 0 ? stock.pe : '—'} / {stock.industryPe}</div>
          <div className="page-sub">P/B: {stock.pb} · P/S: {stock.ps}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">ROE / ROA</div>
          <div className="kpi-val">{stock.roePct}% / {stock.roaPct}%</div>
          <div className="page-sub">EV/EBITDA: {stock.evEbitda}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'بازده سود نقدی (DPS)' : 'Dividend Yield'}</div>
          <div className="kpi-val">{stock.divYieldPct}%</div>
          <div className="page-sub">DPS: {fmtNum(stock.dps, 0, lang)} · EPS: {fmtNum(stock.eps, 0, lang)}</div>
        </div>
      </div>

      {/* Extra Health Ratios */}
      <div className="os-ind-grid" style={{ marginTop: '14px' }}>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'حاشیه سود خالص' : 'Net Margin'}</div><div className="os-ind-val">{stock.netMarginPct}%</div></div>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'رشد فروش ماهانه (MoM)' : 'Sales MoM'}</div><div className={'os-ind-val ' + (stock.salesMoMPct >= 0 ? 'txt-pos' : 'txt-neg')}>{fmtPct(stock.salesMoMPct, lang)}</div></div>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'رشد فروش سالانه (YoY)' : 'Sales YoY'}</div><div className={'os-ind-val ' + (stock.salesYoYPct >= 0 ? 'txt-pos' : 'txt-neg')}>{fmtPct(stock.salesYoYPct, lang)}</div></div>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'رشد سود' : 'Profit Growth'}</div><div className={'os-ind-val ' + (stock.profitGrowthPct >= 0 ? 'txt-pos' : 'txt-neg')}>{fmtPct(stock.profitGrowthPct, lang)}</div></div>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'نسبت جاری' : 'Current Ratio'}</div><div className="os-ind-val">{stock.currentRatio}</div></div>
        <div className="os-ind-item"><div className="os-ind-name">{isFa ? 'بدهی به دارایی' : 'Debt / Assets'}</div><div className="os-ind-val">{(stock.debtToAssets * 100).toFixed(0)}%</div></div>
      </div>

      {/* Statements Tabs */}
      <div className="settings-box" style={{ marginTop: '16px' }}>
        <div className="settings-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>📑 {isFa ? 'صورت‌های مالی (میلیارد تومان)' : 'Financial Statements (B Toman)'}</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className={'os-btn sm' + (tab === 'income' ? ' primary' : '')} onClick={() => setTab('income')}>{isFa ? 'سود و زیان' : 'Income'}</button>
            <button className={'os-btn sm' + (tab === 'balance' ? ' primary' : '')} onClick={() => setTab('balance')}>{isFa ? 'ترازنامه' : 'Balance Sheet'}</button>
            <button className={'os-btn sm' + (tab === 'cash' ? ' primary' : '')} onClick={() => setTab('cash')}>{isFa ? 'جریان نقدی' : 'Cash Flow'}</button>
          </div>
        </div>
        <div className="os-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{isFa ? 'دوره' : 'Period'}</th>
                {tab === 'income' && <><th>{isFa ? 'درآمد عملیاتی' : 'Revenue'}</th><th>{isFa ? 'سود خالص' : 'Net Profit'}</th><th>{isFa ? 'حاشیه سود' : 'Margin'}</th></>}
                {tab === 'balance' && <><th>{isFa ? 'جمع دارایی' : 'Assets'}</th><th>{isFa ? 'جمع بدهی' : 'Debt'}</th><th>{isFa ? 'حقوق مالکانه' : 'Equity'}</th></>}
                {tab === 'cash' && <><th>{isFa ? 'جریان نقد عملیاتی' : 'Operating Cash'}</th><th>{isFa ? 'نسبت نقد به سود' : 'CFO / Profit'}</th></>}
              </tr>
            </thead>
            <tbody>
              {stock.statements.map((st: any) => (
                <tr key={st.period}>
                  <td style={{ fontWeight: 700 }}>{st.period}</td>
                  {tab === 'income' && (
                    <>
                      <td dir="ltr">{fmtNum(st.revenueB, 0, lang)}</td>
                      <td dir="ltr" className={st.netProfitB >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtNum(st.netProfitB, 0, lang)}</td>
                      <td dir="ltr">{((st.netProfitB / st.revenueB) * 100).toFixed(1)}%</td>
                    </>
                  )}
                  {tab === 'balance' && (
                    <>
                      <td dir="ltr">{fmtNum(st.assetsB, 0, lang)}</td>
                      <td dir="ltr">{fmtNum(st.debtB, 0, lang)}</td>
                      <td dir="ltr">{fmtNum(st.equityB, 0, lang)}</td>
                    </>
                  )}
                  {tab === 'cash' && (
                    <>
                      <td dir="ltr" className={st.operatingCashB >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtNum(st.operatingCashB, 0, lang)}</td>
                      <td dir="ltr">{st.netProfitB !== 0 ? (st.operatingCashB / st.netProfitB).toFixed(2) + 'x' : '—'}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Codal Alerts */}
      <div className="settings-box">
        <div className="settings-head">📢 {isFa ? 'هشدارها و اطلاعیه‌های کدال' : 'Codal Alerts & Disclosures'}</div>
        <div className="settings-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {stock.codalAlerts.map((al: any, i: number) => (
            <div key={i} className="os-pattern-row">
              <div>
                <div style={{ fontWeight: 700, color: '#fff' }}>{isFa ? al.titleFa : al.titleEn}</div>
                <div style={{ fontSize: '11px', color: 'var(--ts)' }} dir="ltr">{al.date}</div>
              </div>
              <span className={'pill ' + (al.severity === 'high' ? 'admin' : 'user')}>
                {al.severity === 'high' ? (isFa ? 'مهم' : 'HIGH') : isFa ? 'اطلاعیه' : 'INFO'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
