'use client';
import { useLang } from '@/lib/i18n';
import { fmtNum } from '@/lib/format';
import type { Indicators, Candle } from '@/lib/types';

function ln(a: (number|null)[]): number|null { for (let i = a.length-1; i >= 0; i--) if (a[i] != null) return a[i]; return null; }

export default function IndicatorList({ indicators, candles, price }: { indicators: Indicators; candles: Candle[]; price: number }) {
  const { lang, t } = useLang();
  const last = candles[candles.length-1];
  const lastRsi = ln(indicators.rsi);
  const lastMacd = ln(indicators.macdLine);
  const lastStoch = ln(indicators.stochK);
  const lastAtr = ln(indicators.atr);
  const lastMa20 = ln(indicators.ma20);
  const lastMa50 = ln(indicators.ma50);
  const lastAdx = ln(indicators.adx);
  const lastBbU = ln(indicators.bbUpper);
  const lastBbL = ln(indicators.bbLower);
  const lastObv = indicators.obv[indicators.obv.length-1] || 0;
  const vol = last.volume;
  const bbSt = lastBbU && lastBbL ? (price > lastBbU ? t('indAbove') : price < lastBbL ? t('indBelow') : t('indInside')) : '—';
  const bbSig = lastBbU && lastBbL ? (price > lastBbU ? 'bear' : price < lastBbL ? 'bull' : 'neu') : 'neu';
  const rows = [
    { name: 'RSI (14)', val: lastRsi?.toFixed(1) ?? '—', sig: lastRsi == null ? 'neu' : lastRsi > 70 ? 'bear' : lastRsi < 30 ? 'bull' : 'neu', color: '#ff9800' },
    { name: 'MACD', val: lastMacd == null ? '—' : (lastMacd >= 0 ? '+' : '') + lastMacd.toFixed(0), sig: lastMacd == null ? 'neu' : lastMacd >= 0 ? 'bull' : 'bear', color: '#2962ff' },
    { name: 'Bollinger', val: bbSt, sig: bbSig, color: '#06b6d4' },
    { name: 'MA (20)', val: lastMa20 != null ? fmtNum(lastMa20, 0, 'en') : '—', sig: lastMa20 == null ? 'neu' : price > lastMa20 ? 'bull' : 'bear', color: '#3b82f6' },
    { name: 'MA (50)', val: lastMa50 != null ? fmtNum(lastMa50, 0, 'en') : '—', sig: lastMa50 == null ? 'neu' : price > lastMa50 ? 'bull' : 'bear', color: '#ff9800' },
    { name: 'Stochastic', val: lastStoch?.toFixed(1) ?? '—', sig: lastStoch == null ? 'neu' : lastStoch > 80 ? 'bear' : lastStoch < 20 ? 'bull' : 'neu', color: '#ec4899' },
    { name: 'ATR (14)', val: lastAtr != null ? fmtNum(lastAtr, 0, 'en') : '—', sig: 'neu', color: '#089981' },
    { name: 'ADX (14)', val: lastAdx?.toFixed(1) ?? '—', sig: lastAdx == null ? 'neu' : lastAdx > 25 ? 'bull' : 'neu', color: '#9ca3af' },
    { name: 'OBV', val: (lastObv >= 0 ? '+' : '') + (lastObv/1e9).toFixed(1) + 'B', sig: 'neu', color: '#a855f7' },
    { name: t('kpiVol'), val: vol > 1e9 ? (vol/1e9).toFixed(1)+'B' : vol > 1e6 ? (vol/1e6).toFixed(1)+'M' : vol.toFixed(0), sig: 'neu', color: '#f97316' },
  ];
  const buy = rows.filter(r => r.sig === 'bull').length;
  const sell = rows.filter(r => r.sig === 'bear').length;
  const neu = rows.filter(r => r.sig === 'neu').length;
  const marker = (sell / rows.length) * 100;
  const lbl = (s: string) => s === 'bull' ? '▲ ' + t('sigBuy') : s === 'bear' ? '▼ ' + t('sigSell') : '● ' + t('sigNeu');
  return (
    <>
      <div className="scard">
        <div className="sttl">{t('indRating')}</div>
        <div className="gauge">
          <span className="glb">{t('indSell')}</span>
          <div className="gbar"><div className="gmk" style={{ left: marker + '%' }}></div></div>
          <span className="glb">{t('indBuy')}</span>
        </div>
        <div className="gcnt">
          <div className="gci"><div className="c sell">{fmtNum(sell, 0, lang)}</div><div className="l">{t('indSell')}</div></div>
          <div className="gci"><div className="c neu">{fmtNum(neu, 0, lang)}</div><div className="l">{t('indNeutral')}</div></div>
          <div className="gci"><div className="c buy">{fmtNum(buy, 0, lang)}</div><div className="l">{t('indBuy')}</div></div>
        </div>
      </div>
      <div className="scard" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="sttl" style={{ padding: '12px 14px 8px', margin: 0 }}>{t('indTitle')}</div>
        <div className="ilist">
          {rows.map((r, i) => (
            <div key={i} className="irow">
              <div className="il"><span className="idot" style={{ background: r.color }}></span><span className="inm">{r.name}</span></div>
              <div className="ir"><span className={'iv ' + r.sig}>{r.val}</span><span className={'isig ' + r.sig}>{lbl(r.sig)}</span></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}