'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { TRADING_STRATEGIES, type TradingStrategyKey } from '@/lib/quant-models';
import { fmtNum, fmtPct } from '@/lib/format';

export default function TradingModelsPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [selected, setSelected] = useState<TradingStrategyKey[]>(['momentum', 'order_book', 'rsi_div']);
  const [data, setData] = useState<any>(null);

  async function run(keys: TradingStrategyKey[]) {
    const r = await authFetch('/api/models/trading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ strategies: keys }),
    });
    if (r.ok) setData(await r.json());
  }

  useEffect(() => {
    run(selected);
  }, []);

  function toggle(key: TradingStrategyKey) {
    const next = selected.includes(key)
      ? selected.length > 1
        ? selected.filter((k) => k !== key)
        : selected
      : [...selected, key];
    setSelected(next);
    run(next);
  }

  const curve = data?.equityCurve || [];
  const mx = curve.length ? Math.max(...curve.map((x: any) => Math.max(x.strategy, x.benchmark))) * 1.05 : 160;
  const mn = curve.length ? Math.min(...curve.map((x: any) => Math.min(x.strategy, x.benchmark))) * 0.95 : 90;
  const mkPath = (f: string) =>
    curve.length > 1
      ? 'M ' +
        curve
          .map((p: any, i: number) => `${(30 + (i / (curve.length - 1)) * 540).toFixed(1)},${(170 - ((p[f] - mn) / (mx - mn || 1)) * 145).toFixed(1)}`)
          .join(' L ')
      : '';

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? '۹ مدل معاملاتی و سیگنال‌ساز ترکیبی' : '9 Trading Models & Composite Signal Scanner'}</div>
          <div className="page-sub">
            {isFa
              ? 'فقط تولید سیگنال و بک‌تست آموزشی — هیچ سفارش خرید/فروش واقعی ثبت نمی‌شود.'
              : 'Read-only signals & educational backtest — no live order execution.'}
          </div>
        </div>
        <span className="pill admin">DEMO SIGNALS</span>
      </div>

      <div className="os-model-grid">
        {TRADING_STRATEGIES.map((s) => (
          <button key={s.key} onClick={() => toggle(s.key)} className={'os-model-card' + (selected.includes(s.key) ? ' active' : '')}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontWeight: 800, color: '#fff', fontSize: '12px' }}>{isFa ? s.nameFa : s.nameEn}</span>
              <span className="pill ok" style={{ fontSize: '9px' }}>SR {s.baseSharpe}</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--ts)', marginTop: '4px' }}>{isFa ? s.ruleFa : s.ruleEn}</div>
          </button>
        ))}
      </div>

      {data && (
        <>
          <div className="os-kpi-grid" style={{ marginTop: '14px' }}>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'بازده سالانه ترکیبی' : 'Annual Return'}</div><div className="kpi-val up">{data.combined.annualReturnPct}%</div></div>
            <div className="os-kpi"><div className="kpi-label">Sharpe / Sortino</div><div className="kpi-val">{data.combined.sharpe} / {data.combined.sortino}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'نرخ برد (Win Rate)' : 'Win Rate'}</div><div className="kpi-val">{data.combined.winRate}%</div></div>
            <div className="os-kpi"><div className="kpi-label">Profit Factor</div><div className="kpi-val">{data.combined.profitFactor}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'حداکثر افت' : 'Max Drawdown'}</div><div className="kpi-val dn">-{data.combined.maxDrawdown}%</div></div>
          </div>

          <div className="settings-box" style={{ marginTop: '14px' }}>
            <div className="settings-head">📈 {isFa ? 'منحنی سرمایه استراتژی ترکیبی vs شاخص کل' : 'Composite Strategy Equity Curve vs TEDPIX'}</div>
            <div className="settings-body">
              <svg viewBox="0 0 600 190" style={{ width: '100%', height: '190px' }}>
                <path d={mkPath('benchmark')} fill="none" stroke="#787b86" strokeWidth="1.6" strokeDasharray="4,3" />
                <path d={mkPath('strategy')} fill="none" stroke="#2962ff" strokeWidth="2.4" />
              </svg>
            </div>
          </div>

          <div className="settings-box">
            <div className="settings-head">⚡ {isFa ? 'سیگنال‌ساز روزانه (ترکیب وزن‌دار استراتژی‌های فعال)' : 'Daily Weighted Composite Signals'}</div>
            <div className="os-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{isFa ? 'نماد' : 'Symbol'}</th>
                    <th>{isFa ? 'قیمت' : 'Price'}</th>
                    <th>{isFa ? 'تغییر' : 'Chg'}</th>
                    <th>{isFa ? 'پول حقیقی' : 'Retail Flow'}</th>
                    <th>{isFa ? 'سیگنال' : 'Signal'}</th>
                    <th>{isFa ? 'اطمینان' : 'Conf.'}</th>
                    <th>{isFa ? 'حد ضرر / هدف' : 'SL / Target'}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.signals.map((sig: any) => (
                    <tr key={sig.symbol}>
                      <td><Link href={'/fundamental/' + encodeURIComponent(sig.symbol)} style={{ color: '#60a5fa', fontWeight: 800 }}>{sig.symbol}</Link></td>
                      <td dir="ltr">{fmtNum(sig.priceToman, 0, lang)}</td>
                      <td dir="ltr" className={sig.changePct >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(sig.changePct, lang)}</td>
                      <td dir="ltr" className={sig.realFlowB >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtNum(sig.realFlowB, 0, lang)} {isFa ? 'م.ت' : 'B'}</td>
                      <td>
                        <span className={'pill ' + (sig.signal === 'BUY' ? 'ok' : sig.signal === 'SELL' ? 'off' : 'user')}>
                          {sig.signal === 'BUY' ? (isFa ? 'ورود / خرید' : 'BUY') : sig.signal === 'SELL' ? (isFa ? 'خروج / فروش' : 'SELL') : isFa ? 'نگه‌داری' : 'HOLD'}
                        </span>
                      </td>
                      <td dir="ltr">{sig.confidence}%</td>
                      <td dir="ltr" style={{ fontSize: '11px', color: 'var(--ts)' }}>
                        {fmtNum(sig.stopLossToman, 0, lang)} / {fmtNum(sig.targetToman, 0, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
