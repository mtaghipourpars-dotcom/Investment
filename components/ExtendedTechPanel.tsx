'use client';

import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { fmtNum } from '@/lib/format';
import type { ExtraIndicatorRow, LevelsReport, PatternHit } from '@/lib/technical-pro';

export default function ExtendedTechPanel({
  rows,
  patterns,
  levels,
  assetId,
}: {
  rows: ExtraIndicatorRow[];
  patterns: PatternHit[];
  levels: LevelsReport;
  assetId: string;
}) {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [group, setGroup] = useState<'all' | 'trend' | 'momentum' | 'volume' | 'volatility'>('all');
  const [alertSaved, setAlertSaved] = useState(false);

  const visible = group === 'all' ? rows : rows.filter((r) => r.group === group);

  async function quickRsiAlert() {
    const res = await authFetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId,
        kind: 'technical',
        condition: 'rsi_below',
        threshold: 30,
        channel: 'in_app',
        note: isFa ? 'اشباع فروش RSI زیر ۳۰' : 'RSI oversold below 30',
      }),
    });
    if (res.ok) setAlertSaved(true);
  }

  return (
    <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className="settings-box" style={{ marginBottom: 0 }}>
        <div className="settings-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span>🔬 {isFa ? 'اندیکاتورهای پیشرفته (ایچیموکو، سوپرترند، CCI، MFI، VWAP، ...)' : 'Extended Technical Suite (20+ Indicators)'}</span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(['all', 'trend', 'momentum', 'volume', 'volatility'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGroup(g)}
                className={'os-btn sm' + (group === g ? ' primary' : '')}
              >
                {g === 'all' ? (isFa ? 'همه' : 'All') : g === 'trend' ? (isFa ? 'روند' : 'Trend') : g === 'momentum' ? (isFa ? 'مومنتوم' : 'Momentum') : g === 'volume' ? (isFa ? 'حجم' : 'Volume') : isFa ? 'نوسان' : 'Volatility'}
              </button>
            ))}
            <button onClick={quickRsiAlert} className="os-btn sm">
              {alertSaved ? (isFa ? '✓ آلرت RSI ثبت شد' : '✓ RSI Alert Added') : isFa ? '🔔 آلرت RSI < 30' : '🔔 Alert RSI < 30'}
            </button>
          </div>
        </div>
        <div className="settings-body">
          <div className="os-ind-grid">
            {visible.map((r) => (
              <div key={r.id} className="os-ind-item">
                <div className="os-ind-name">{isFa ? r.nameFa : r.nameEn}</div>
                <div className="os-ind-val" dir="ltr">{r.display}</div>
                <span className={'isig ' + r.signal}>
                  {r.signal === 'bull' ? (isFa ? 'خرید' : 'BUY') : r.signal === 'bear' ? (isFa ? 'فروش' : 'SELL') : isFa ? 'خنثی' : 'NEU'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="os-two-col">
        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head">🕯️ {isFa ? 'الگوهای کندلی شناسایی‌شده' : 'Detected Candlestick Patterns'}</div>
          <div className="settings-body">
            {patterns.length === 0 ? (
              <div style={{ color: 'var(--ts)', fontSize: '12px' }}>
                {isFa ? 'در ۵ کندل اخیر الگوی کلاسیک معتبری تشخیص داده نشد.' : 'No classic pattern detected in the last 5 candles.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {patterns.map((p) => (
                  <div key={p.id} className="os-pattern-row">
                    <div>
                      <div style={{ fontWeight: 700, color: '#fff' }}>{isFa ? p.nameFa : p.nameEn}</div>
                      <div style={{ fontSize: '11px', color: 'var(--ts)' }}>{isFa ? p.descFa : p.descEn}</div>
                    </div>
                    <span className={'isig ' + p.type}>
                      {p.type === 'bull' ? (isFa ? 'صعودی' : 'Bull') : p.type === 'bear' ? (isFa ? 'نزولی' : 'Bear') : isFa ? 'خنثی' : 'Neutral'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head">📐 {isFa ? 'پیوت پوینت و سطوح فیبوناچی' : 'Pivot Points & Fibonacci Levels'}</div>
          <div className="settings-body">
            <div className="os-level-strip">
              <div><span>S2</span><b dir="ltr" className="txt-pos">{fmtNum(levels.s2, 0, lang)}</b></div>
              <div><span>S1</span><b dir="ltr" className="txt-pos">{fmtNum(levels.s1, 0, lang)}</b></div>
              <div><span>P</span><b dir="ltr">{fmtNum(levels.pivot, 0, lang)}</b></div>
              <div><span>R1</span><b dir="ltr" className="txt-neg">{fmtNum(levels.r1, 0, lang)}</b></div>
              <div><span>R2</span><b dir="ltr" className="txt-neg">{fmtNum(levels.r2, 0, lang)}</b></div>
            </div>
            <div className="os-fib-grid">
              {levels.fib.map((f) => (
                <div key={f.level} className="os-fib-row">
                  <span>Fib {f.level}</span>
                  <b dir="ltr">{fmtNum(f.price, 0, lang)}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
