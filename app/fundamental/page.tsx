'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/i18n';
import { FUNDAMENTAL_STOCKS } from '@/lib/fundamental-data';
import { fmtNum, fmtPct } from '@/lib/format';

export default function FundamentalHubPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [sector, setSector] = useState('all');
  const [minScore, setMinScore] = useState(0);
  const [search, setSearch] = useState('');

  const sectors = useMemo(() => {
    const map = new Map<string, string>();
    FUNDAMENTAL_STOCKS.forEach((s) => map.set(s.sectorFa, s.sectorEn));
    return Array.from(map.entries());
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FUNDAMENTAL_STOCKS.filter((s) => {
      if (sector !== 'all' && s.sectorFa !== sector) return false;
      if (s.score < minScore) return false;
      if (q && !s.symbol.toLowerCase().includes(q) && !s.nameFa.toLowerCase().includes(q) && !s.nameEn.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.score - a.score);
  }, [sector, minScore, search]);

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? 'تحلیل بنیادی و کدال' : 'Fundamental Analysis & Codal'}</div>
          <div className="page-sub">
            {isFa
              ? 'امتیاز بنیادی (۰ تا ۱۰۰)، ارزش‌گذاری منصفانه، مقایسه با صنعت و صورت‌های مالی (داده DEMO به‌دلیل نیاز به IP ایران برای کدال)'
              : 'Fundamental scores (0–100), fair value estimates, industry comparison & financial statements (DEMO data)'}
          </div>
        </div>
        <span className="pill admin">CODAL DEMO</span>
      </div>

      <div className="os-filters">
        <label className="os-filter">
          <span>{isFa ? 'جستجوی نماد' : 'Search'}</span>
          <input className="finput" style={{ width: '160px', padding: '6px 8px' }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isFa ? 'فولاد، فملی...' : 'Symbol...'} />
        </label>
        <label className="os-filter">
          <span>{isFa ? 'صنعت' : 'Sector'}</span>
          <select value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="all">{isFa ? 'همه صنایع' : 'All Sectors'}</option>
            {sectors.map(([fa, en]) => (
              <option key={fa} value={fa}>{isFa ? fa : en}</option>
            ))}
          </select>
        </label>
        <label className="os-filter">
          <span>{isFa ? 'حداقل امتیاز بنیادی' : 'Min Score'}: {minScore}</span>
          <input type="range" min={0} max={90} step={5} value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} />
        </label>
      </div>

      <div className="os-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{isFa ? 'نماد' : 'Symbol'}</th>
              <th>{isFa ? 'صنعت' : 'Sector'}</th>
              <th>{isFa ? 'قیمت (تومان)' : 'Price'}</th>
              <th>{isFa ? 'تغییر' : 'Chg'}</th>
              <th>P/E</th>
              <th>{isFa ? 'P/E صنعت' : 'Ind P/E'}</th>
              <th>P/B</th>
              <th>ROE %</th>
              <th>{isFa ? 'رشد فروش YoY' : 'Sales YoY'}</th>
              <th>{isFa ? 'ارزش منصفانه' : 'Fair Value'}</th>
              <th>{isFa ? 'امتیاز' : 'Score'}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => {
              const upside = ((s.fairValueToman - s.priceToman) / s.priceToman) * 100;
              return (
                <tr key={s.symbol}>
                  <td>
                    <Link href={'/fundamental/' + encodeURIComponent(s.symbol)} style={{ fontWeight: 800, color: '#60a5fa' }}>
                      {s.symbol}
                    </Link>
                    <div style={{ fontSize: '10px', color: 'var(--ts)' }}>{isFa ? s.nameFa : s.nameEn}</div>
                  </td>
                  <td>{isFa ? s.sectorFa : s.sectorEn}</td>
                  <td dir="ltr">{fmtNum(s.priceToman, 0, lang)}</td>
                  <td dir="ltr" className={s.changePct >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(s.changePct, lang)}</td>
                  <td dir="ltr">{s.pe > 0 ? s.pe.toFixed(1) : '—'}</td>
                  <td dir="ltr" style={{ color: 'var(--ts)' }}>{s.industryPe.toFixed(1)}</td>
                  <td dir="ltr">{s.pb.toFixed(2)}</td>
                  <td dir="ltr" className={s.roePct >= 20 ? 'txt-pos' : s.roePct < 0 ? 'txt-neg' : ''}>{s.roePct.toFixed(1)}%</td>
                  <td dir="ltr" className={s.salesYoYPct >= 0 ? 'txt-pos' : 'txt-neg'}>{fmtPct(s.salesYoYPct, lang)}</td>
                  <td dir="ltr">
                    <b>{fmtNum(s.fairValueToman, 0, lang)}</b>{' '}
                    <span style={{ fontSize: '10px' }} className={upside >= 0 ? 'txt-pos' : 'txt-neg'}>
                      ({upside >= 0 ? '+' : ''}{upside.toFixed(0)}%)
                    </span>
                  </td>
                  <td>
                    <span className={'pill ' + (s.score >= 80 ? 'ok' : s.score >= 60 ? 'admin' : 'off')}>
                      {s.score}/100
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
