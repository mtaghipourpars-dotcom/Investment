'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { ASSETS } from '@/lib/assets';
import { fmtNum } from '@/lib/format';

export default function AlertsPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [alerts, setAlerts] = useState<any[]>([]);
  const [form, setForm] = useState({
    assetId: 'gold_18k',
    kind: 'price',
    condition: 'above',
    threshold: '7000000',
    channel: 'in_app',
    note: '',
  });

  async function load() {
    const r = await authFetch('/api/alerts');
    if (r.ok) {
      const d = await r.json();
      setAlerts(d.alerts || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const r = await authFetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, threshold: Number(form.threshold) }),
    });
    if (r.ok) {
      setForm({ ...form, note: '' });
      load();
    }
  }

  async function toggle(id: number, active: boolean) {
    await authFetch('/api/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, active: !active }),
    });
    load();
  }

  async function del(id: number) {
    await authFetch('/api/alerts?id=' + id, { method: 'DELETE' });
    load();
  }

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'آلرت‌ها و اعلان‌های هوشمند' : 'Smart Alerts & Notifications'}</div>
          <div className="page-sub">
            {isFa
              ? 'هشدار قیمتی، تکنیکال (RSI)، بنیادی (کدال) و پرتفوی — ارزیابی سمت سرور'
              : 'Price, technical (RSI), fundamental (Codal), and portfolio alerts evaluated server-side'}
          </div>
        </div>
      </div>

      <div className="settings-box">
        <div className="settings-head">➕ {isFa ? 'ساخت آلرت جدید' : 'Create New Alert'}</div>
        <div className="settings-body">
          <form onSubmit={create} className="os-filters" style={{ margin: 0, padding: 0, border: 'none', background: 'transparent' }}>
            <label className="os-filter">
              <span>{isFa ? 'دارایی' : 'Asset'}</span>
              <select value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })}>
                {ASSETS.map((a) => <option key={a.id} value={a.id}>{isFa ? a.nameFa : a.nameEn}</option>)}
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'نوع' : 'Kind'}</span>
              <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value, condition: e.target.value === 'technical' ? 'rsi_below' : 'above', threshold: e.target.value === 'technical' ? '30' : '7000000' })}>
                <option value="price">{isFa ? 'قیمتی' : 'Price'}</option>
                <option value="technical">{isFa ? 'تکنیکال (RSI)' : 'Technical'}</option>
                <option value="fundamental">{isFa ? 'بنیادی (کدال)' : 'Fundamental'}</option>
                <option value="portfolio">{isFa ? 'پرتفوی' : 'Portfolio'}</option>
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'شرط' : 'Condition'}</span>
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                <option value="above">{isFa ? 'بالاتر از' : 'Above'}</option>
                <option value="below">{isFa ? 'پایین‌تر از' : 'Below'}</option>
                <option value="rsi_below">{isFa ? 'RSI زیر' : 'RSI Below'}</option>
                <option value="rsi_above">{isFa ? 'RSI بالای' : 'RSI Above'}</option>
                <option value="drawdown_above">{isFa ? 'افت بیش از %' : 'Drawdown > %'}</option>
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'آستانه' : 'Threshold'}</span>
              <input className="finput" style={{ width: '120px', padding: '6px 8px' }} type="number" value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} required />
            </label>
            <label className="os-filter">
              <span>{isFa ? 'کانال' : 'Channel'}</span>
              <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                <option value="in_app">{isFa ? 'درون‌برنامه' : 'In-App'}</option>
                <option value="email">{isFa ? 'ایمیل' : 'Email'}</option>
                <option value="telegram">{isFa ? 'تلگرام' : 'Telegram'}</option>
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'یادداشت' : 'Note'}</span>
              <input className="finput" style={{ width: '150px', padding: '6px 8px' }} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={isFa ? 'اختیاری' : 'Optional'} />
            </label>
            <button type="submit" className="os-btn primary">{isFa ? '🔔 ثبت آلرت' : '🔔 Create Alert'}</button>
          </form>
        </div>
      </div>

      <div className="os-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{isFa ? 'دارایی' : 'Asset'}</th>
              <th>{isFa ? 'نوع' : 'Kind'}</th>
              <th>{isFa ? 'شرط' : 'Rule'}</th>
              <th>{isFa ? 'کانال' : 'Channel'}</th>
              <th>{isFa ? 'وضعیت' : 'Status'}</th>
              <th>{isFa ? 'عملیات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((al) => (
              <tr key={al.id}>
                <td style={{ fontWeight: 700, color: '#fff' }}>{al.asset_id}</td>
                <td><span className="pill user">{al.kind}</span></td>
                <td dir="ltr">{al.condition} {fmtNum(al.threshold, 0, lang)}</td>
                <td>{al.channel}</td>
                <td>
                  {al.triggered ? (
                    <span className="pill admin">⚡ {isFa ? 'فعال شد!' : 'TRIGGERED'}</span>
                  ) : al.active ? (
                    <span className="pill ok">{isFa ? 'در حال پایش' : 'ACTIVE'}</span>
                  ) : (
                    <span className="pill off">{isFa ? 'متوقف' : 'PAUSED'}</span>
                  )}
                </td>
                <td style={{ display: 'flex', gap: '6px' }}>
                  <button className="os-btn sm" onClick={() => toggle(al.id, al.active)}>{al.active ? (isFa ? 'توقف' : 'Pause') : isFa ? 'فعال‌سازی' : 'Resume'}</button>
                  <button className="admin-btn danger" style={{ padding: '4px 8px', fontSize: '10px' }} onClick={() => del(al.id)}>{isFa ? 'حذف' : 'Del'}</button>
                </td>
              </tr>
            ))}
            {alerts.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--ts)' }}>{isFa ? 'هنوز آلرتی ساخته نشده است.' : 'No alerts created yet.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
