'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { fmtNum, fmtPct, fmtPrice } from '@/lib/format';

export default function AnalyticsPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [data, setData] = useState<any>(null);
  const [hmMode, setHmMode] = useState<'day' | 'week'>('day');

  useEffect(() => {
    authFetch('/api/market/overview')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="content">
        <div className="empty-box">{isFa ? 'در حال بارگذاری اتاق وضعیت بازار...' : 'Loading market war room...'}</div>
      </div>
    );
  }

  const p = data.pulse;
  const maxFlow = Math.max(...data.flowDays.map((d: any) => Math.max(Math.abs(d.realB), Math.abs(d.legalB))), 1);

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'داشبورد تحلیلی — اتاق وضعیت بازار ایران' : 'Analytical Dashboard — Iran Market Pulse'}</div>
          <div className="page-sub">
            {isFa
              ? 'نبض شاخص‌ها، نقشه حرارتی صنایع، جریان پول حقیقی/حقوقی و تقویم کدال (داده‌های TSETMC/Codal به‌دلیل نیاز به IP ایران با برچسب DEMO نمایش داده می‌شوند)'
              : 'Market pulse, sector heatmap, real vs legal flow, and Codal calendar (DEMO for Iran-IP-only TSE/Codal feeds)'}
          </div>
        </div>
        <span className="pill admin">DEMO / CACHE-FIRST</span>
      </div>

      {/* Market Pulse KPIs */}
      <div className="os-kpi-grid">
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'شاخص کل (TEDPIX)' : 'TEDPIX'}</div>
          <div className="kpi-val">{fmtNum(p.tedpix, 0, lang)}</div>
          <div className={p.tedpixPct >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px', fontWeight: 700 }}>{fmtPct(p.tedpixPct, lang)}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'شاخص هم‌وزن' : 'Equal-Weight'}</div>
          <div className="kpi-val">{fmtNum(p.equalWeight, 0, lang)}</div>
          <div className={p.equalWeightPct >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px', fontWeight: 700 }}>{fmtPct(p.equalWeightPct, lang)}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'شاخص فرابورس (IFB)' : 'Farabourse (IFB)'}</div>
          <div className="kpi-val">{fmtNum(p.ifb, 0, lang)}</div>
          <div className={p.ifbPct >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px', fontWeight: 700 }}>{fmtPct(p.ifbPct, lang)}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'ارزش معاملات خرد' : 'Daily Value'}</div>
          <div className="kpi-val">{fmtNum(p.valueT, 1, lang)} {isFa ? 'همت' : 'T'}</div>
          <div className="page-sub">{isFa ? 'میلیارد × ۱۰۰۰ تومان' : 'Trillion Toman'}</div>
        </div>
        <div className="os-kpi">
          <div className="kpi-label">{isFa ? 'خالص پول حقیقی' : 'Net Retail Flow'}</div>
          <div className={'kpi-val ' + (p.realNetFlowB >= 0 ? 'up' : 'dn')}>{fmtNum(p.realNetFlowB, 0, lang)} {isFa ? 'م.ت' : 'B'}</div>
          <div className="page-sub">{p.realNetFlowB >= 0 ? (isFa ? 'ورود پول' : 'Inflow') : isFa ? 'خروج پول' : 'Outflow'}</div>
        </div>
      </div>

      {/* Smart Summary */}
      <div className="os-summary-card">
        <div style={{ fontWeight: 800, color: '#fff', marginBottom: '6px' }}>
          ✨ {isFa ? 'خلاصه هوشمند روز' : 'Smart Daily Summary'}
        </div>
        <p style={{ fontSize: '13px', lineHeight: 1.8, color: 'var(--tp)' }}>{isFa ? data.summaryFa : data.summaryEn}</p>
      </div>

      {/* Heatmap + Money Flow */}
      <div className="os-two-col">
        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>🗺️ {isFa ? 'نقشه حرارتی صنایع بورس' : 'Sector Heatmap'}</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button className={'os-btn sm' + (hmMode === 'day' ? ' primary' : '')} onClick={() => setHmMode('day')}>{isFa ? 'روزانه' : '1D'}</button>
              <button className={'os-btn sm' + (hmMode === 'week' ? ' primary' : '')} onClick={() => setHmMode('week')}>{isFa ? 'هفتگی' : '1W'}</button>
            </div>
          </div>
          <div className="settings-body">
            <div className="os-heatmap">
              {data.sectors.map((s: any) => {
                const val = hmMode === 'day' ? s.changePct : s.weekChangePct;
                const intensity = Math.min(0.65, 0.16 + Math.abs(val) * 0.1);
                const bg = val >= 0 ? `rgba(8,153,129,${intensity})` : `rgba(242,54,69,${intensity})`;
                return (
                  <Link href="/fundamental" key={s.sectorEn} className="os-hm-cell" style={{ background: bg }}>
                    <div className="os-hm-title">{isFa ? s.sectorFa : s.sectorEn}</div>
                    <div className="os-hm-val" dir="ltr">{val >= 0 ? '+' : ''}{val}%</div>
                    <div className="os-hm-sub">{isFa ? 'جریان:' : 'Flow:'} {fmtNum(s.realFlowB, 0, lang)} {isFa ? 'م.ت' : 'B'}</div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head">💸 {isFa ? 'جریان پول حقیقی vs حقوقی (میلیارد تومان)' : 'Retail vs Institutional Flow (B Toman)'}</div>
          <div className="settings-body">
            <svg viewBox="0 0 500 220" style={{ width: '100%', height: '220px' }}>
              <line x1="20" y1="110" x2="480" y2="110" stroke="rgba(255,255,255,.15)" strokeWidth="1" />
              {data.flowDays.map((d: any, i: number) => {
                const cx = 65 + i * 92;
                const rH = (Math.abs(d.realB) / maxFlow) * 80;
                const lH = (Math.abs(d.legalB) / maxFlow) * 80;
                return (
                  <g key={i}>
                    <rect x={cx - 20} y={d.realB >= 0 ? 110 - rH : 110} width="18" height={Math.max(3, rH)} fill="#089981" rx="2" />
                    <rect x={cx + 2} y={d.legalB >= 0 ? 110 - lH : 110} width="18" height={Math.max(3, lH)} fill="#2962ff" rx="2" />
                    <text x={cx} y="208" fill="#787b86" fontSize="11" textAnchor="middle">{isFa ? d.day : d.dayEn}</text>
                  </g>
                );
              })}
            </svg>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '11px', color: 'var(--ts)' }}>
              <span><span className="lgd" style={{ background: '#089981', marginLeft: '5px' }}></span> {isFa ? 'خالص حقیقی' : 'Retail'}</span>
              <span><span className="lgd" style={{ background: '#2962ff', marginLeft: '5px' }}></span> {isFa ? 'خالص حقوقی' : 'Institutional'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Macro + Live Refs */}
      <div className="os-kpi-grid" style={{ marginTop: '14px' }}>
        {data.liveRefs?.usdToman && (
          <div className="os-kpi">
            <div className="kpi-label">{isFa ? 'دلار آزاد' : 'USD Free'} ({data.liveRefs.usdSource})</div>
            <div className="kpi-val">{fmtPrice(data.liveRefs.usdToman, 'toman', lang)}</div>
            <div className={(data.liveRefs.usdChangePct || 0) >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px' }}>{fmtPct(data.liveRefs.usdChangePct, lang)}</div>
          </div>
        )}
        {data.liveRefs?.goldToman && (
          <div className="os-kpi">
            <div className="kpi-label">{isFa ? 'طلای ۱۸ عیار' : 'Gold 18K'} ({data.liveRefs.goldSource})</div>
            <div className="kpi-val">{fmtPrice(data.liveRefs.goldToman, 'toman', lang)}</div>
            <div className={(data.liveRefs.goldChangePct || 0) >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontSize: '11px' }}>{fmtPct(data.liveRefs.goldChangePct, lang)}</div>
          </div>
        )}
        {data.macro.map((m: any) => (
          <div key={m.id} className="os-kpi">
            <div className="kpi-label">{isFa ? m.labelFa : m.labelEn}</div>
            <div className="kpi-val">{m.value}</div>
            <div className="page-sub">{isFa ? m.noteFa : m.noteEn}</div>
          </div>
        ))}
      </div>

      {/* Codal Event Calendar */}
      <div className="settings-box" style={{ marginTop: '14px' }}>
        <div className="settings-head">📅 {isFa ? 'تقویم رویدادها و کدال (مجامع، افزایش سرمایه، گزارش ماهانه)' : 'Codal & Corporate Event Calendar'}</div>
        <div className="os-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{isFa ? 'تاریخ' : 'Date'}</th>
                <th>{isFa ? 'نماد' : 'Symbol'}</th>
                <th>{isFa ? 'نوع رویداد' : 'Type'}</th>
                <th>{isFa ? 'شرح' : 'Description'}</th>
              </tr>
            </thead>
            <tbody>
              {data.events.map((ev: any, i: number) => (
                <tr key={i}>
                  <td dir="ltr">{ev.date}</td>
                  <td><Link href={'/fundamental/' + encodeURIComponent(ev.symbol)} style={{ color: '#60a5fa', fontWeight: 700 }}>{ev.symbol}</Link></td>
                  <td><span className="pill user">{isFa ? ev.typeFa : ev.typeEn}</span></td>
                  <td>{isFa ? ev.titleFa : ev.titleEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
