'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { fmtPct, fmtPrice } from '@/lib/format';

export default function TechnicalScreenerPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [minRsi, setMinRsi] = useState('');
  const [maxRsi, setMaxRsi] = useState('');
  const [patternOnly, setPatternOnly] = useState(false);

  async function runScan() {
    setLoading(true);
    try {
      const res = await authFetch('/api/screener', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'technical', minRsi, maxRsi, patternOnly }),
      });
      const d = await res.json();
      setResults(d.results || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runScan();
  }, []);

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'تحلیل تکنیکال و اسکرینر چندبازاری' : 'Technical Lab & Screener'}</div>
          <div className="page-sub">
            {isFa
              ? 'اسکن همزمان ۱۳ دارایی بر اساس RSI، MFI، CCI، ADX و الگوهای کندلی'
              : 'Screen all 13 asset classes by RSI, MFI, CCI, ADX, and candlestick patterns'}
          </div>
        </div>
        <Link href="/alerts" className="os-btn">{isFa ? '🔔 مدیریت آلرت‌ها' : '🔔 Manage Alerts'}</Link>
      </div>

      <div className="os-filters">
        <label className="os-filter">
          <span>{isFa ? 'حداقل RSI' : 'Min RSI'}</span>
          <input className="finput" style={{ width: '90px', padding: '6px 8px' }} type="number" value={minRsi} onChange={(e) => setMinRsi(e.target.value)} placeholder="0" />
        </label>
        <label className="os-filter">
          <span>{isFa ? 'حداکثر RSI' : 'Max RSI'}</span>
          <input className="finput" style={{ width: '90px', padding: '6px 8px' }} type="number" value={maxRsi} onChange={(e) => setMaxRsi(e.target.value)} placeholder="100" />
        </label>
        <label className="os-filter" style={{ flexDirection: 'row', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={patternOnly} onChange={(e) => setPatternOnly(e.target.checked)} />
          <span>{isFa ? 'فقط دارای الگوی کندلی' : 'Patterns only'}</span>
        </label>
        <button className="os-btn primary" onClick={runScan} disabled={loading}>
          {loading ? (isFa ? 'در حال اسکن...' : 'Scanning...') : isFa ? 'اجرای اسکرینر' : 'Run Screener'}
        </button>
        <button className="os-btn" onClick={() => { setMinRsi(''); setMaxRsi('35'); setPatternOnly(false); }}>
          {isFa ? 'فیلتر اشباع فروش (RSI < 35)' : 'Oversold (RSI < 35)'}
        </button>
      </div>

      <div className="os-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{isFa ? 'دارایی' : 'Asset'}</th>
              <th>{isFa ? 'قیمت' : 'Price'}</th>
              <th>{isFa ? 'تغییر' : 'Change'}</th>
              <th>RSI (14)</th>
              <th>MFI (14)</th>
              <th>CCI (20)</th>
              <th>ADX</th>
              <th>ROC %</th>
              <th>{isFa ? 'الگوها' : 'Patterns'}</th>
              <th>{isFa ? 'سیگنال' : 'Rating'}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.assetId}>
                <td>
                  <Link href={'/asset/' + r.assetId} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#fff' }}>
                    <span>{r.icon}</span>
                    <span>{isFa ? r.nameFa : r.nameEn}</span>
                  </Link>
                </td>
                <td dir="ltr">{fmtPrice(r.price, r.unit, lang)}</td>
                <td dir="ltr" className={(r.changePct || 0) >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(r.changePct, lang)}</td>
                <td dir="ltr" className={r.rsi != null && r.rsi < 30 ? 'txt-pos' : r.rsi != null && r.rsi > 70 ? 'txt-neg' : ''}>{r.rsi ?? '—'}</td>
                <td dir="ltr">{r.mfi}</td>
                <td dir="ltr">{r.cci}</td>
                <td dir="ltr">{r.adx ?? '—'}</td>
                <td dir="ltr" className={r.roc >= 0 ? 'txt-pos' : 'txt-neg'}>{r.roc}%</td>
                <td>
                  {r.patterns.length > 0 ? (
                    <span className={'isig ' + r.patterns[0].type}>{isFa ? r.patterns[0].nameFa : r.patterns[0].nameEn}</span>
                  ) : '—'}
                </td>
                <td>
                  <span className={'pill ' + (r.rating === 'BUY' ? 'ok' : r.rating === 'SELL' ? 'off' : 'user')}>
                    {r.rating === 'BUY' ? (isFa ? 'خرید' : 'BUY') : r.rating === 'SELL' ? (isFa ? 'فروش' : 'SELL') : isFa ? 'خنثی' : 'NEUTRAL'}
                  </span>
                </td>
              </tr>
            ))}
            {!loading && results.length === 0 && (
              <tr><td colSpan={10} style={{ textAlign: 'center', padding: '24px', color: 'var(--ts)' }}>{isFa ? 'موردی با فیلترهای انتخابی یافت نشد.' : 'No assets match filters.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
