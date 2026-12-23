'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { ASSETS } from '@/lib/assets';
import { fmtNum, fmtPct } from '@/lib/format';

export default function PortfolioPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'real' | 'paper' | 'watchlist'>('real');
  const [form, setForm] = useState({
    assetId: 'gold_18k',
    side: 'buy',
    qty: '1',
    priceToman: '6850000',
    feePct: '0.2',
    dividendToman: '0',
    txDate: new Date().toISOString().slice(0, 10),
    note: '',
  });
  const [msg, setMsg] = useState('');

  async function load() {
    const r = await authFetch('/api/portfolio');
    if (r.ok) setData(await r.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function addTx(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const r = await authFetch('/api/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId: form.assetId,
        side: form.side,
        qty: Number(form.qty),
        priceToman: Number(form.priceToman),
        feePct: Number(form.feePct),
        dividendToman: Number(form.dividendToman),
        txDate: form.txDate,
        note: form.note,
      }),
    });
    if (r.ok) {
      setMsg(isFa ? '✓ تراکنش ثبت شد (+۱۵۰ XP برای اولین خرید)' : '✓ Transaction logged');
      setForm({ ...form, note: '' });
      load();
    } else {
      const d = await r.json().catch(() => ({}));
      setMsg(d.error || 'Error');
    }
  }

  async function delTx(id: number) {
    await authFetch('/api/portfolio?id=' + id, { method: 'DELETE' });
    load();
  }

  async function toggleWatch(assetId: string) {
    await authFetch('/api/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_watchlist', assetId }),
    });
    load();
  }

  const active = tab === 'paper' ? data?.paper : data?.real;

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'پرتفوی و واچ‌لیست' : 'Portfolio & Watchlist'}</div>
          <div className="page-sub">
            {isFa
              ? 'ثبت دستی معاملات (فقط خواندنی — محاسبه سود/زیان واقعی با کارمزد و سود سهام) + مقایسه با پرتفوی مجازی و واچ‌لیست'
              : 'Manual ledger with real PnL, fees, dividends, rebalance drift, paper portfolio, and watchlist'}
          </div>
        </div>
        <div className="os-header-actions">
          <button className={'os-btn' + (tab === 'real' ? ' primary' : '')} onClick={() => setTab('real')}>{isFa ? 'پرتفوی واقعی' : 'Real'}</button>
          <button className={'os-btn' + (tab === 'paper' ? ' primary' : '')} onClick={() => setTab('paper')}>{isFa ? 'پرتفوی مجازی' : 'Paper'}</button>
          <button className={'os-btn' + (tab === 'watchlist' ? ' primary' : '')} onClick={() => setTab('watchlist')}>{isFa ? 'واچ‌لیست' : 'Watchlist'}</button>
        </div>
      </div>

      {data && tab !== 'watchlist' && active && (
        <>
          <div className="os-kpi-grid">
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'ارزش روز پرتفوی' : 'Market Value'}</div><div className="kpi-val">{fmtNum(active.totals.valueToman, 0, lang)}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'بهای تمام‌شده' : 'Cost Basis'}</div><div className="kpi-val">{fmtNum(active.totals.costToman, 0, lang)}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'سود/زیان کل' : 'Total PnL'}</div><div className={'kpi-val ' + (active.totals.pnlToman >= 0 ? 'up' : 'dn')}>{fmtNum(active.totals.pnlToman, 0, lang)}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'بازده کل' : 'Return %'}</div><div className={'kpi-val ' + (active.totals.returnPct >= 0 ? 'up' : 'dn')}>{fmtPct(active.totals.returnPct, lang)}</div></div>
            <div className="os-kpi">
              <div className="kpi-label">{isFa ? 'انحراف از ریسک هدف' : 'Risk Drift'}</div>
              <div className="kpi-val">{active.totals.actualHighRiskPct}% / {active.totals.targetHighRiskPct}%</div>
              <div className="page-sub">{Math.abs(active.totals.driftPct) > 10 ? (isFa ? '⚠ نیازمند بازتوازن' : '⚠ Rebalance suggested') : isFa ? '✓ متعادل' : '✓ Balanced'}</div>
            </div>
          </div>

          {tab === 'real' && (
            <div className="settings-box" style={{ marginTop: '14px' }}>
              <div className="settings-head">➕ {isFa ? 'ثبت دستی خرید / فروش' : 'Log Manual Buy / Sell'}</div>
              <div className="settings-body">
                <form onSubmit={addTx} className="os-filters" style={{ margin: 0, padding: 0, border: 'none', background: 'transparent' }}>
                  <label className="os-filter">
                    <span>{isFa ? 'دارایی' : 'Asset'}</span>
                    <select value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })}>
                      {ASSETS.map((a) => <option key={a.id} value={a.id}>{isFa ? a.nameFa : a.nameEn}</option>)}
                    </select>
                  </label>
                  <label className="os-filter">
                    <span>{isFa ? 'نوع' : 'Side'}</span>
                    <select value={form.side} onChange={(e) => setForm({ ...form, side: e.target.value })}>
                      <option value="buy">{isFa ? 'خرید' : 'Buy'}</option>
                      <option value="sell">{isFa ? 'فروش' : 'Sell'}</option>
                    </select>
                  </label>
                  <label className="os-filter">
                    <span>{isFa ? 'تعداد' : 'Qty'}</span>
                    <input className="finput" style={{ width: '80px', padding: '6px 8px' }} type="number" step="0.0001" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} required />
                  </label>
                  <label className="os-filter">
                    <span>{isFa ? 'قیمت (تومان)' : 'Price (T)'}</span>
                    <input className="finput" style={{ width: '130px', padding: '6px 8px' }} type="number" value={form.priceToman} onChange={(e) => setForm({ ...form, priceToman: e.target.value })} required />
                  </label>
                  <label className="os-filter">
                    <span>{isFa ? 'کارمزد %' : 'Fee %'}</span>
                    <input className="finput" style={{ width: '70px', padding: '6px 8px' }} type="number" step="0.05" value={form.feePct} onChange={(e) => setForm({ ...form, feePct: e.target.value })} />
                  </label>
                  <label className="os-filter">
                    <span>{isFa ? 'سود سهام' : 'Dividend'}</span>
                    <input className="finput" style={{ width: '100px', padding: '6px 8px' }} type="number" value={form.dividendToman} onChange={(e) => setForm({ ...form, dividendToman: e.target.value })} />
                  </label>
                  <button type="submit" className="os-btn primary">{isFa ? 'ثبت' : 'Add'}</button>
                </form>
                {msg && <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--pos)' }}>{msg}</div>}
              </div>
            </div>
          )}

          {tab === 'paper' && (
            <div className="os-banner" style={{ marginTop: '14px' }}>
              <div className="os-banner-row">
                <span className="os-banner-text">
                  {isFa ? 'نقدینگی مجازی باقی‌مانده:' : 'Virtual Cash Remaining:'} <b style={{ color: '#fff' }}>{fmtNum(data.paperCashToman, 0, lang)} {isFa ? 'تومان' : 'T'}</b>
                </span>
                <Link href="/career" className="os-btn primary">{isFa ? 'انجام معامله مجازی جدید' : 'New Paper Trade'}</Link>
              </div>
            </div>
          )}

          <div className="settings-box" style={{ marginTop: '14px' }}>
            <div className="settings-head">📊 {isFa ? 'ترکیب دارایی‌ها و وزن‌ها' : 'Positions & Weights'}</div>
            <div className="os-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{isFa ? 'دارایی' : 'Asset'}</th>
                    <th>{isFa ? 'تعداد' : 'Qty'}</th>
                    <th>{isFa ? 'میانگین خرید' : 'Avg Cost'}</th>
                    <th>{isFa ? 'قیمت روز' : 'Current'}</th>
                    <th>{isFa ? 'ارزش کل' : 'Value'}</th>
                    <th>{isFa ? 'سود/زیان' : 'PnL'}</th>
                    <th>{isFa ? 'وزن' : 'Weight'}</th>
                  </tr>
                </thead>
                <tbody>
                  {active.positions.map((p: any) => (
                    <tr key={p.assetId}>
                      <td style={{ fontWeight: 700, color: '#fff' }}>{p.icon} {isFa ? p.nameFa : p.nameEn}</td>
                      <td dir="ltr">{p.qty}</td>
                      <td dir="ltr">{fmtNum(p.avgPriceToman, 0, lang)}</td>
                      <td dir="ltr">{fmtNum(p.currentPriceToman, 0, lang)}</td>
                      <td dir="ltr">{fmtNum(p.marketValueToman, 0, lang)}</td>
                      <td dir="ltr" className={p.pnlToman >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtNum(p.pnlToman, 0, lang)} ({fmtPct(p.returnPct, lang)})</td>
                      <td dir="ltr"><b>{p.weightPct}%</b></td>
                    </tr>
                  ))}
                  {active.positions.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--ts)' }}>{isFa ? 'هنوز دارایی ثبت نشده است.' : 'No positions yet.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {active.txs.length > 0 && (
            <div className="settings-box">
              <div className="settings-head">🧾 {isFa ? 'تاریخچه تراکنش‌ها' : 'Transaction Ledger'}</div>
              <div className="os-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>{isFa ? 'تاریخ' : 'Date'}</th><th>{isFa ? 'دارایی' : 'Asset'}</th><th>{isFa ? 'نوع' : 'Side'}</th><th>{isFa ? 'تعداد' : 'Qty'}</th><th>{isFa ? 'قیمت' : 'Price'}</th><th></th></tr>
                  </thead>
                  <tbody>
                    {active.txs.map((t: any) => (
                      <tr key={t.id}>
                        <td dir="ltr">{t.tx_date}</td>
                        <td>{t.asset_id}</td>
                        <td><span className={'pill ' + (t.side === 'buy' ? 'ok' : 'off')}>{t.side === 'buy' ? (isFa ? 'خرید' : 'BUY') : isFa ? 'فروش' : 'SELL'}</span></td>
                        <td dir="ltr">{t.qty}</td>
                        <td dir="ltr">{fmtNum(t.price_toman, 0, lang)}</td>
                        <td><button className="admin-btn danger" style={{ padding: '3px 8px', fontSize: '10px' }} onClick={() => delTx(t.id)}>{isFa ? 'حذف' : 'Del'}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {data && tab === 'watchlist' && (
        <div className="settings-box">
          <div className="settings-head">⭐ {isFa ? 'مدیریت واچ‌لیست' : 'Manage Watchlist'}</div>
          <div className="settings-body">
            <div className="os-chip-row">
              {ASSETS.map((a) => {
                const inList = (data.watchlist || []).includes(a.id);
                return (
                  <button key={a.id} className={'os-chip' + (inList ? ' active' : '')} onClick={() => toggleWatch(a.id)}>
                    {inList ? '★' : '☆'} {a.icon} {isFa ? a.nameFa : a.nameEn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
