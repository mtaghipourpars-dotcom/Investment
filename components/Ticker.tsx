'use client';
import { useLang } from '@/lib/i18n';
import { fmtPrice, fmtPct } from '@/lib/format';

export default function Ticker({ cards }: { cards: any[] }) {
  const { lang } = useLang();
  const items = cards.filter((c: any) => c.quote);
  if (!items.length) return <div className="ticker-bar" />;
  const html = items.map((c: any, i: number) => {
    const up = (c.quote.changePct || 0) >= 0;
    return (
      <div className="ticker-item" key={i}>
        <span className="t-sym">{c.symbol}</span>
        <span className="t-pr">{fmtPrice(c.quote.price, c.quote.unit, lang)}</span>
        <span className={'t-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}</span>
      </div>
    );
  });
  return <div className="ticker-bar"><div className="ticker-track">{html}{html}</div></div>;
}