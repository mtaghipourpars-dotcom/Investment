'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { THEME_COLORS } from '@/lib/assets';
import { fmtNum, fmtPct, fmtPrice } from '@/lib/format';
import { isAssetCompatible, RISK_PROFILES } from '@/lib/risk-engine';
import type { Card } from '@/lib/market-data';
import type { RiskProfileKey } from '@/lib/types';

export default function DashboardClient({
  cards,
  riskProfile,
}: {
  cards: Card[];
  riskProfile: { score: number; profile: RiskProfileKey } | null;
}) {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [view, setView] = useState<'grid' | 'compare'>('grid');
  const [riskFilter, setRiskFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [horizonFilter, setHorizonFilter] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [liqFilter, setLiqFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [capFilter, setCapFilter] = useState<'all' | 'small' | 'mid' | 'large'>('all');

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      if (riskFilter !== 'all' && c.riskLevel !== riskFilter) return false;
      if (horizonFilter !== 'all' && c.horizon !== horizonFilter) return false;
      if (liqFilter !== 'all' && c.liquidity !== liqFilter) return false;
      if (capFilter === 'small' && c.minCapitalToman > 1_000_000) return false;
      if (capFilter === 'mid' && (c.minCapitalToman <= 1_000_000 || c.minCapitalToman > 500_000_000)) return false;
      if (capFilter === 'large' && c.minCapitalToman <= 500_000_000) return false;
      return true;
    });
  }, [cards, riskFilter, horizonFilter, liqFilter, capFilter]);

  const profInfo = riskProfile ? RISK_PROFILES[riskProfile.profile] : null;
  const riskLabel = (r: string) =>
    r === 'low' ? (isFa ? 'کم' : 'Low') : r === 'medium' ? (isFa ? 'متوسط' : 'Medium') : isFa ? 'زیاد' : 'High';
  const horizonLabel = (h: string) =>
    h === 'short' ? (isFa ? 'کوتاه' : 'Short') : h === 'medium' ? (isFa ? 'میان' : 'Mid') : isFa ? 'بلند' : 'Long';
  const liqLabel = (l: string) =>
    l === 'high' ? (isFa ? 'بالا' : 'High') : l === 'medium' ? (isFa ? 'متوسط' : 'Med') : isFa ? 'پایین' : 'Low';
  const statusLabel = (s: Card['status']) =>
    s === 'live' ? (isFa ? 'زنده' : 'LIVE') : s === 'delayed' ? (isFa ? 'تأخیری/نمایشی' : 'DELAYED') : s === 'demo' ? (isFa ? 'نمایشی' : 'DEMO') : isFa ? 'ناموجود' : 'N/A';

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'انواع سرمایه‌گذاری (۱۳ کلاس دارایی)' : 'Investment Types (13 Asset Classes)'}</div>
          <div className="page-sub">
            {isFa
              ? 'فقط خواندنی — هیچ سفارش خرید/فروش واقعی ثبت نمی‌شود. داده‌های بورس و داخلی فاقد دسترسی مستقیم با برچسب DEMO نمایش داده می‌شوند.'
              : 'Read-only — no real orders are placed. Demo/delayed feeds are explicitly tagged.'}
          </div>
        </div>
        <div className="os-header-actions">
          <button className={'os-btn' + (view === 'grid' ? ' primary' : '')} onClick={() => setView('grid')}>
            {isFa ? 'نمای کارتی' : 'Cards'}
          </button>
          <button className={'os-btn' + (view === 'compare' ? ' primary' : '')} onClick={() => setView('compare')}>
            {isFa ? 'مقایسه بازده' : 'Compare Returns'}
          </button>
        </div>
      </div>

      {/* Risk profile banner */}
      <div className="os-banner">
        {profInfo ? (
          <div className="os-banner-row">
            <div>
              <span className="pill ok" style={{ background: profInfo.color + '22', color: profInfo.color }}>
                {isFa ? 'پروفایل ریسک:' : 'Risk Profile:'} {isFa ? profInfo.labelFa : profInfo.labelEn} ({riskProfile!.score})
              </span>
              <span className="os-banner-text">
                {isFa
                  ? `تخصیص پیشنهادی: ${profInfo.lowRiskPct}٪ کم‌ریسک / ${profInfo.highRiskPct}٪ پرریسک`
                  : `Suggested: ${profInfo.lowRiskPct}% low-risk / ${profInfo.highRiskPct}% high-risk`}
              </span>
            </div>
            <Link href="/risk" className="os-link-btn">{isFa ? 'بازبینی آزمون' : 'Retake Quiz'}</Link>
          </div>
        ) : (
          <div className="os-banner-row">
            <span className="os-banner-text">
              {isFa
                ? 'برای فعال‌سازی هشدار سازگاری ریسک روی کارت‌ها، آزمون سنجش ریسک را تکمیل کنید.'
                : 'Complete the risk assessment to unlock asset compatibility warnings.'}
            </span>
            <Link href="/risk" className="os-btn primary">{isFa ? 'شروع آزمون ریسک' : 'Take Risk Quiz'}</Link>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="os-filters">
        <label className="os-filter">
          <span>{isFa ? 'ریسک' : 'Risk'}</span>
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value as any)}>
            <option value="all">{isFa ? 'همه' : 'All'}</option>
            <option value="low">{isFa ? 'کم' : 'Low'}</option>
            <option value="medium">{isFa ? 'متوسط' : 'Medium'}</option>
            <option value="high">{isFa ? 'زیاد' : 'High'}</option>
          </select>
        </label>
        <label className="os-filter">
          <span>{isFa ? 'افق زمانی' : 'Horizon'}</span>
          <select value={horizonFilter} onChange={(e) => setHorizonFilter(e.target.value as any)}>
            <option value="all">{isFa ? 'همه' : 'All'}</option>
            <option value="short">{isFa ? 'کوتاه‌مدت' : 'Short'}</option>
            <option value="medium">{isFa ? 'میان‌مدت' : 'Medium'}</option>
            <option value="long">{isFa ? 'بلندمدت' : 'Long'}</option>
          </select>
        </label>
        <label className="os-filter">
          <span>{isFa ? 'نقدشوندگی' : 'Liquidity'}</span>
          <select value={liqFilter} onChange={(e) => setLiqFilter(e.target.value as any)}>
            <option value="all">{isFa ? 'همه' : 'All'}</option>
            <option value="high">{isFa ? 'بالا' : 'High'}</option>
            <option value="medium">{isFa ? 'متوسط' : 'Medium'}</option>
            <option value="low">{isFa ? 'پایین' : 'Low'}</option>
          </select>
        </label>
        <label className="os-filter">
          <span>{isFa ? 'حداقل سرمایه' : 'Min Capital'}</span>
          <select value={capFilter} onChange={(e) => setCapFilter(e.target.value as any)}>
            <option value="all">{isFa ? 'همه' : 'All'}</option>
            <option value="small">{isFa ? 'تا ۱ میلیون' : 'Up to 1M'}</option>
            <option value="mid">{isFa ? '۱ تا ۵۰۰ میلیون' : '1M – 500M'}</option>
            <option value="large">{isFa ? 'بالای ۵۰۰ میلیون' : 'Over 500M'}</option>
          </select>
        </label>
        <div className="os-filter-count">
          {filtered.length} / {cards.length}
        </div>
      </div>

      {view === 'grid' ? (
        <div className="mgrid">
          {filtered.map((c, i) => {
            const color = THEME_COLORS[c.theme] || '#2962ff';
            const up = c.quote ? (c.quote.changePct || 0) >= 0 : false;
            const sp = c.sparkline || [];
            const mn = sp.length ? Math.min(...sp) : 0;
            const mx = sp.length ? Math.max(...sp) : 1;
            const rg = mx - mn || 1;
            const path =
              sp.length > 1
                ? 'M ' +
                  sp
                    .map((v, idx) => ((idx / (sp.length - 1)) * 240).toFixed(1) + ',' + (64 - ((v - mn) / rg) * 64).toFixed(1))
                    .join(' L ')
                : '';
            const area = path ? path + ' L 240,64 L 0,64 Z' : '';
            const compatible = isAssetCompatible(c.riskLevel, riskProfile?.profile);
            const name = isFa ? c.nameFa : c.nameEn;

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
                  <span className={'tile-st ' + (c.status === 'live' ? 'lv' : c.status === 'unavailable' ? 'na' : 'dm')}>
                    {statusLabel(c.status)}
                  </span>
                </div>

                {!compatible && (
                  <div className="os-warn-line">
                    ⚠ {isFa ? 'ناسازگار با پروفایل ریسک شما' : 'Exceeds your risk profile'}
                  </div>
                )}

                {c.quote ? (
                  <>
                    <div className="tile-pr" style={{ color: c.status === 'live' ? '#fff' : color }}>
                      {fmtPrice(c.quote.price, c.quote.unit, lang)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <span className={'tile-cg ' + (up ? 'up' : 'dn')}>
                        {up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}
                      </span>
                      <span className="os-mini-meta">
                        {riskLabel(c.riskLevel)} · {horizonLabel(c.horizon)}
                      </span>
                    </div>
                    <div className="tile-ch">
                      <svg viewBox="0 0 240 64" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id={'g' + i} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity=".3" />
                            <stop offset="100%" stopColor={color} stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {area && <path d={area} fill={'url(#g' + i + ')'} />}
                        {path && <path className="ln" d={path} stroke={color} pathLength={1} />}
                      </svg>
                    </div>
                  </>
                ) : (
                  <div style={{ color: '#f23645', fontSize: '11px', padding: '20px 0' }}>{c.reason}</div>
                )}
                <div className="tile-f">
                  <span>
                    <span className={'sdot ' + (c.status === 'live' ? 'lv' : 'dm')}></span>
                    {c.quote ? c.quote.source : '—'}
                  </span>
                  <span>{isFa ? '۱ساله:' : '1Y:'} {fmtPct(c.returns.y1, lang)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="os-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{isFa ? 'دارایی' : 'Asset'}</th>
                <th>{isFa ? 'قیمت' : 'Price'}</th>
                <th>{isFa ? '۱ ماهه' : '1M'}</th>
                <th>{isFa ? '۳ ماهه' : '3M'}</th>
                <th>{isFa ? '۱ ساله' : '1Y'}</th>
                <th>{isFa ? 'ریسک' : 'Risk'}</th>
                <th>{isFa ? 'افق' : 'Horizon'}</th>
                <th>{isFa ? 'نقدشوندگی' : 'Liquidity'}</th>
                <th>{isFa ? 'حداقل سرمایه' : 'Min Cap'}</th>
                <th>{isFa ? 'وضعیت' : 'Source'}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const compatible = isAssetCompatible(c.riskLevel, riskProfile?.profile);
                return (
                  <tr key={c.assetId}>
                    <td>
                      <Link href={'/asset/' + c.assetId} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#fff' }}>
                        <span>{c.icon}</span>
                        <span>{isFa ? c.nameFa : c.nameEn}</span>
                        {!compatible && <span className="pill off" title={isFa ? 'پرریسک‌تر از پروفایل شما' : 'High risk'}>⚠</span>}
                      </Link>
                    </td>
                    <td dir="ltr">{c.quote ? fmtPrice(c.quote.price, c.quote.unit, lang) : '—'}</td>
                    <td dir="ltr" className={c.returns.m1 >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(c.returns.m1, lang)}</td>
                    <td dir="ltr" className={c.returns.m3 >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(c.returns.m3, lang)}</td>
                    <td dir="ltr" className={c.returns.y1 >= 0 ? 'txt-pos' : 'txt-neg'} style={{ fontWeight: 800 }}>{fmtPct(c.returns.y1, lang)}</td>
                    <td><span className={'pill ' + (c.riskLevel === 'low' ? 'ok' : c.riskLevel === 'medium' ? 'admin' : 'off')}>{riskLabel(c.riskLevel)}</span></td>
                    <td>{horizonLabel(c.horizon)}</td>
                    <td>{liqLabel(c.liquidity)}</td>
                    <td dir="ltr">{fmtNum(c.minCapitalToman, 0, lang)}</td>
                    <td><span className={'tile-st ' + (c.status === 'live' ? 'lv' : 'dm')}>{statusLabel(c.status)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick OS Module Strip */}
      <div className="os-quick-grid">
        <Link href="/analytics" className="os-quick-card">
          <div className="os-quick-ico">🧭</div>
          <div>
            <div className="os-quick-title">{isFa ? 'داشبورد تحلیلی' : 'Analytical Pulse'}</div>
            <div className="os-quick-sub">{isFa ? 'نقشه حرارتی، جریان پول، کدال' : 'Heatmap, flow, Codal calendar'}</div>
          </div>
        </Link>
        <Link href="/models/investment" className="os-quick-card">
          <div className="os-quick-ico">🧮</div>
          <div>
            <div className="os-quick-title">{isFa ? '۷ مدل سرمایه‌گذاری' : '7 Allocation Models'}</div>
            <div className="os-quick-sub">{isFa ? 'مارکویتز، بک‌تست، مونت‌کارلو' : 'Markowitz, backtest, Monte Carlo'}</div>
          </div>
        </Link>
        <Link href="/models/trading" className="os-quick-card">
          <div className="os-quick-ico">⚡</div>
          <div>
            <div className="os-quick-title">{isFa ? '۹ استراتژی معاملاتی' : '9 Trading Models'}</div>
            <div className="os-quick-sub">{isFa ? 'مومنتوم، تابلوخوانی، سیگنال' : 'Momentum, smart money, signals'}</div>
          </div>
        </Link>
        <Link href="/career" className="os-quick-card">
          <div className="os-quick-ico">🏆</div>
          <div>
            <div className="os-quick-title">{isFa ? 'مسیر شغلی و Paper Trade' : 'Career & Paper Trade'}</div>
            <div className="os-quick-sub">{isFa ? '۷ سطح، XP، شبیه‌ساز مجازی' : '7 levels, XP, virtual trading'}</div>
          </div>
        </Link>
      </div>
    </div>
  );
}
