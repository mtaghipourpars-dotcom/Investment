'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { ASSETS } from '@/lib/assets';
import { fmtNum } from '@/lib/format';

export default function CareerPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [data, setData] = useState<any>(null);
  const [tradeAsset, setTradeAsset] = useState('gold_18k');
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell'>('buy');
  const [tradeQty, setTradeQty] = useState('1');
  const [tradeMsg, setTradeMsg] = useState('');

  async function load() {
    const r = await authFetch('/api/career/me');
    if (r.ok) setData(await r.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function completeLesson(lessonId: string) {
    const r = await authFetch('/api/career/quest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId }),
    });
    if (r.ok) load();
  }

  async function paperTrade(e: React.FormEvent) {
    e.preventDefault();
    setTradeMsg('');
    const r = await authFetch('/api/career/paper-trade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assetId: tradeAsset, side: tradeSide, qty: Number(tradeQty) }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      setTradeMsg(isFa ? `✓ معامله مجازی ثبت شد! نقدینگی باقی‌مانده: ${fmtNum(d.cashToman, 0, lang)} تومان` : `✓ Paper trade executed!`);
      load();
    } else {
      setTradeMsg(d.error || 'Error');
    }
  }

  if (!data) {
    return <div className="content"><div className="empty-box">{isFa ? 'در حال بارگذاری مسیر شغلی...' : 'Loading career...'}</div></div>;
  }

  const { career, progress, levels, quests, lessons } = data;

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'مسیر شغلی سرمایه‌گذار (Investment Career)' : 'Investment Career & Paper Trading'}</div>
          <div className="page-sub">
            {isFa
              ? '۷ سطح حرفه‌ای، مأموریت‌ها، نشان‌ها، درس‌های کوتاه و شبیه‌ساز معاملات مجازی با بودجه ۵۰۰ میلیون تومان'
              : '7 levels, quests, badges, bite-sized lessons, and 500M Toman virtual paper trading'}
          </div>
        </div>
      </div>

      {/* Level Banner */}
      <div className="os-summary-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '38px' }}>{progress.current.icon}</span>
            <div>
              <div style={{ fontSize: '18px', fontWeight: 900, color: '#fff' }}>
                {isFa ? `سطح ${progress.current.level}: ${progress.current.nameFa}` : `Level ${progress.current.level}: ${progress.current.nameEn}`}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ts)' }}>
                {career.xp} XP {progress.next ? ` / ${progress.next.minXp} XP (${isFa ? progress.next.nameFa : progress.next.nameEn})` : ' (MAX)'}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'end' }}>
            <div style={{ fontSize: '11px', color: 'var(--ts)' }}>{isFa ? 'بودجه مجازی Paper Trading' : 'Virtual Cash'}</div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--pos)' }} dir="ltr">{fmtNum(career.paper_cash_toman, 0, lang)} {isFa ? 'تومان' : 'T'}</div>
          </div>
        </div>
        <div className="os-progress-track" style={{ marginTop: '12px', borderRadius: '6px' }}>
          <div className="os-progress-fill" style={{ width: `${progress.progressPct}%` }}></div>
        </div>
        {career.badges.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
            {career.badges.map((b: string) => (
              <span key={b} className="pill admin">🏅 {b}</span>
            ))}
          </div>
        )}
      </div>

      {/* Levels Roadmap */}
      <div className="os-level-row">
        {levels.map((l: any) => {
          const unlocked = career.xp >= l.minXp;
          return (
            <div key={l.level} className={'os-lvl-pill' + (unlocked ? ' unlocked' : '')}>
              <span>{l.icon}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '11px' }}>{isFa ? l.nameFa : l.nameEn}</div>
                <div style={{ fontSize: '9px', color: 'var(--ts)' }}>{l.minXp} XP</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Paper Trading Terminal */}
      <div className="settings-box" style={{ marginTop: '14px' }}>
        <div className="settings-head">🎮 {isFa ? 'شبیه‌ساز معاملات مجازی (Paper Trading — بدون ریسک)' : 'Paper Trading Terminal (Risk-Free)'}</div>
        <div className="settings-body">
          <form onSubmit={paperTrade} className="os-filters" style={{ margin: 0, padding: 0, border: 'none', background: 'transparent' }}>
            <label className="os-filter">
              <span>{isFa ? 'دارایی' : 'Asset'}</span>
              <select value={tradeAsset} onChange={(e) => setTradeAsset(e.target.value)}>
                {ASSETS.map((a) => <option key={a.id} value={a.id}>{a.icon} {isFa ? a.nameFa : a.nameEn}</option>)}
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'عملیات' : 'Side'}</span>
              <select value={tradeSide} onChange={(e) => setTradeSide(e.target.value as any)}>
                <option value="buy">{isFa ? 'خرید مجازی' : 'Virtual Buy'}</option>
                <option value="sell">{isFa ? 'فروش مجازی' : 'Virtual Sell'}</option>
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'تعداد' : 'Qty'}</span>
              <input className="finput" style={{ width: '90px', padding: '6px 8px' }} type="number" step="0.1" min="0.01" value={tradeQty} onChange={(e) => setTradeQty(e.target.value)} required />
            </label>
            <button type="submit" className="os-btn primary">{isFa ? 'اجرای معامله مجازی' : 'Execute Virtual Trade'}</button>
            <Link href="/portfolio" className="os-btn">{isFa ? 'مشاهده پرتفوی مجازی' : 'View Paper Portfolio'}</Link>
          </form>
          {tradeMsg && <div style={{ marginTop: '8px', fontSize: '12px', color: tradeMsg.startsWith('✓') ? 'var(--pos)' : 'var(--neg)' }}>{tradeMsg}</div>}
        </div>
      </div>

      {/* Quests + Lessons */}
      <div className="os-two-col">
        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head">🎯 {isFa ? 'مأموریت‌های فعال (Quests)' : 'Active Quests'}</div>
          <div className="settings-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {quests.map((q: any) => {
              const done = career.completed_quests.includes(q.id);
              return (
                <Link key={q.id} href={q.href} className="os-pattern-row" style={{ opacity: done ? 0.7 : 1 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: done ? 'var(--pos)' : '#fff' }}>
                      {done ? '✅ ' : '◻️ '}
                      {isFa ? q.titleFa : q.titleEn}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--ts)' }}>{isFa ? q.descFa : q.descEn}</div>
                  </div>
                  <span className={'pill ' + (done ? 'ok' : 'user')}>+{q.xp} XP</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="settings-box" style={{ marginBottom: 0 }}>
          <div className="settings-head">📚 {isFa ? 'درس‌های کوتاه آموزشی' : 'Bite-Sized Lessons'}</div>
          <div className="settings-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {lessons.map((l: any) => {
              const done = career.completed_lessons.includes(l.id);
              return (
                <div key={l.id} className="os-ind-item" style={{ textAlign: 'start', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '8px', alignItems: 'center' }}>
                    <b style={{ color: '#fff', fontSize: '12px' }}>{isFa ? l.titleFa : l.titleEn}</b>
                    <span className="pill ok">+{l.xp} XP</span>
                  </div>
                  <p style={{ fontSize: '11px', color: 'var(--ts)', lineHeight: 1.7, margin: '6px 0' }}>{isFa ? l.contentFa : l.contentEn}</p>
                  <button className={'os-btn sm' + (done ? '' : ' primary')} onClick={() => completeLesson(l.id)} disabled={done}>
                    {done ? (isFa ? '✓ مطالعه شد' : '✓ Completed') : isFa ? 'تأیید مطالعه و دریافت XP' : 'Mark Read (+XP)'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
