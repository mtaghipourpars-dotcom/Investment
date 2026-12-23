import type { Candle } from './types';
import { computeIndicators, lastNN } from './indicators';

export interface ExtraIndicatorRow {
  id: string;
  nameFa: string;
  nameEn: string;
  value: number | null;
  display: string;
  signal: 'bull' | 'bear' | 'neu';
  group: 'trend' | 'momentum' | 'volume' | 'volatility';
}

export interface PatternHit {
  id: string;
  nameFa: string;
  nameEn: string;
  type: 'bull' | 'bear' | 'neu';
  candleIndex: number;
  descFa: string;
  descEn: string;
}

export interface LevelsReport {
  pivot: number;
  r1: number;
  r2: number;
  s1: number;
  s2: number;
  fib: { level: string; price: number }[];
  supports: number[];
  resistances: number[];
}

function sma(v: number[], p: number): (number | null)[] {
  const o: (number | null)[] = [];
  let s = 0;
  for (let i = 0; i < v.length; i++) {
    s += v[i];
    if (i >= p) s -= v[i - p];
    o.push(i >= p - 1 ? s / p : null);
  }
  return o;
}

function ema(v: number[], p: number): (number | null)[] {
  const o: (number | null)[] = [];
  const k = 2 / (p + 1);
  let e = v[0] ?? 0;
  for (let i = 0; i < v.length; i++) {
    e = i === 0 ? v[i] : v[i] * k + e * (1 - k);
    o.push(i >= p - 1 ? e : null);
  }
  return o;
}

function fmt(n: number | null, dec = 2): string {
  if (n == null || !isFinite(n)) return '—';
  return Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : n.toFixed(dec);
}

export function computeExtendedTechnical(cs: Candle[]) {
  const base = computeIndicators(cs);
  const n = cs.length;
  const closes = cs.map((c) => c.close);
  const highs = cs.map((c) => c.high);
  const lows = cs.map((c) => c.low);
  const vols = cs.map((c) => c.volume || 1);
  const last = cs[n - 1];
  const lastClose = last?.close ?? 0;

  // EMA 9 / 21
  const ema9 = lastNN(ema(closes, Math.min(9, n)));
  const ema21 = lastNN(ema(closes, Math.min(21, n)));
  const sma10 = lastNN(sma(closes, Math.min(10, n)));
  const sma30 = lastNN(sma(closes, Math.min(30, n)));

  // Ichimoku (9, 26, 52 adaptive for short series)
  const sliceMid = (len: number) => {
    const start = Math.max(0, n - len);
    const hi = Math.max(...highs.slice(start));
    const lo = Math.min(...lows.slice(start));
    return (hi + lo) / 2;
  };
  const tenkan = sliceMid(9);
  const kijun = sliceMid(26);
  const senkouA = (tenkan + kijun) / 2;
  const senkouB = sliceMid(52);

  // Williams %R (14)
  const wLen = Math.min(14, n);
  const wHi = Math.max(...highs.slice(n - wLen));
  const wLo = Math.min(...lows.slice(n - wLen));
  const willR = wHi === wLo ? -50 : ((wHi - lastClose) / (wHi - wLo)) * -100;

  // CCI (20)
  const cLen = Math.min(20, n);
  const tps = cs.slice(n - cLen).map((c) => (c.high + c.low + c.close) / 3);
  const tpMean = tps.reduce((a, b) => a + b, 0) / tps.length;
  const mad = tps.reduce((a, b) => a + Math.abs(b - tpMean), 0) / tps.length || 1;
  const cci = (tps[tps.length - 1] - tpMean) / (0.015 * mad);

  // ROC (12)
  const rocIdx = Math.max(0, n - 13);
  const roc = closes[rocIdx] ? ((lastClose - closes[rocIdx]) / closes[rocIdx]) * 100 : 0;

  // MFI (14)
  let posFlow = 0;
  let negFlow = 0;
  for (let i = Math.max(1, n - 14); i < n; i++) {
    const tp = (cs[i].high + cs[i].low + cs[i].close) / 3;
    const prevTp = (cs[i - 1].high + cs[i - 1].low + cs[i - 1].close) / 3;
    const mf = tp * (cs[i].volume || 1);
    if (tp >= prevTp) posFlow += mf;
    else negFlow += mf;
  }
  const mfi = negFlow === 0 ? 100 : 100 - 100 / (1 + posFlow / negFlow);

  // VWAP
  let sumPV = 0;
  let sumV = 0;
  for (let i = Math.max(0, n - 30); i < n; i++) {
    const tp = (cs[i].high + cs[i].low + cs[i].close) / 3;
    const v = cs[i].volume || 1;
    sumPV += tp * v;
    sumV += v;
  }
  const vwap = sumV > 0 ? sumPV / sumV : lastClose;

  // Chaikin Money Flow (20)
  let cmfNum = 0;
  let cmfDen = 0;
  for (let i = Math.max(0, n - 20); i < n; i++) {
    const c = cs[i];
    const span = c.high - c.low;
    const mfm = span === 0 ? 0 : (c.close - c.low - (c.high - c.close)) / span;
    const v = c.volume || 1;
    cmfNum += mfm * v;
    cmfDen += v;
  }
  const cmf = cmfDen === 0 ? 0 : cmfNum / cmfDen;

  // Donchian (20)
  const dStart = Math.max(0, n - 20);
  const donHigh = Math.max(...highs.slice(dStart));
  const donLow = Math.min(...lows.slice(dStart));

  // Keltner Channels (EMA20 ± 1.5*ATR)
  const atrVal = lastNN(base.atr) ?? (last.high - last.low);
  const keltMid = ema21 ?? lastClose;
  const keltUpper = keltMid + 1.5 * atrVal;
  const keltLower = keltMid - 1.5 * atrVal;

  // Aroon (25)
  const aLen = Math.min(25, n);
  const aHighSlice = highs.slice(n - aLen);
  const aLowSlice = lows.slice(n - aLen);
  const hiIdx = aHighSlice.lastIndexOf(Math.max(...aHighSlice));
  const loIdx = aLowSlice.lastIndexOf(Math.min(...aLowSlice));
  const aroonUp = ((hiIdx + 1) / aLen) * 100;
  const aroonDown = ((loIdx + 1) / aLen) * 100;

  // Parabolic SAR approximation
  let sar = lows[Math.max(0, n - 10)] ?? lastClose;
  let af = 0.02;
  let ep = highs[Math.max(0, n - 10)] ?? lastClose;
  let bullSar = true;
  for (let i = Math.max(1, n - 20); i < n; i++) {
    sar = sar + af * (ep - sar);
    if (bullSar) {
      if (lows[i] < sar) { bullSar = false; sar = ep; ep = lows[i]; af = 0.02; }
      else if (highs[i] > ep) { ep = highs[i]; af = Math.min(0.2, af + 0.02); }
    } else {
      if (highs[i] > sar) { bullSar = true; sar = ep; ep = highs[i]; af = 0.02; }
      else if (lows[i] < ep) { ep = lows[i]; af = Math.min(0.2, af + 0.02); }
    }
  }

  // SuperTrend approximation (HL2 ± 2.5*ATR)
  const hl2 = (last.high + last.low) / 2;
  const stLine = lastClose >= hl2 ? hl2 - 2.5 * atrVal : hl2 + 2.5 * atrVal;
  const stBull = lastClose >= stLine;

  // Ultimate Oscillator (simplified 7/14/28)
  const bpSum = (len: number) => {
    let bp = 0, tr = 0;
    for (let i = Math.max(1, n - len); i < n; i++) {
      const prevC = cs[i - 1].close;
      const minLC = Math.min(cs[i].low, prevC);
      const maxHC = Math.max(cs[i].high, prevC);
      bp += cs[i].close - minLC;
      tr += maxHC - minLC;
    }
    return tr === 0 ? 0.5 : bp / tr;
  };
  const ultOsc = ((4 * bpSum(7) + 2 * bpSum(14) + bpSum(28)) / 7) * 100;

  // Pivot & Fibonacci
  const periodHi = Math.max(...highs.slice(Math.max(0, n - 30)));
  const periodLo = Math.min(...lows.slice(Math.max(0, n - 30)));
  const prev = cs[Math.max(0, n - 2)];
  const pivot = (prev.high + prev.low + prev.close) / 3;
  const r1 = 2 * pivot - prev.low;
  const s1 = 2 * pivot - prev.high;
  const r2 = pivot + (prev.high - prev.low);
  const s2 = pivot - (prev.high - prev.low);
  const span = periodHi - periodLo || 1;

  const levels: LevelsReport = {
    pivot,
    r1,
    r2,
    s1,
    s2,
    fib: [
      { level: '0.0%', price: periodHi },
      { level: '23.6%', price: periodHi - span * 0.236 },
      { level: '38.2%', price: periodHi - span * 0.382 },
      { level: '50.0%', price: periodHi - span * 0.5 },
      { level: '61.8%', price: periodHi - span * 0.618 },
      { level: '78.6%', price: periodHi - span * 0.786 },
      { level: '100%', price: periodLo },
    ],
    supports: [s1, periodHi - span * 0.618, s2].sort((a, b) => b - a),
    resistances: [r1, r2, periodHi].sort((a, b) => a - b),
  };

  // Volume avg
  const avgVol = vols.slice(Math.max(0, n - 20)).reduce((a, b) => a + b, 0) / Math.min(20, n);
  const volRatio = avgVol > 0 ? (last.volume || 0) / avgVol : 1;

  const rsiVal = lastNN(base.rsi);
  const macdVal = lastNN(base.macdLine);
  const adxVal = lastNN(base.adx);
  const stochVal = lastNN(base.stochK);

  const rows: ExtraIndicatorRow[] = [
    { id: 'ema9', nameFa: 'میانگین نمایی ۹', nameEn: 'EMA (9)', value: ema9, display: fmt(ema9, 0), signal: ema9 != null && lastClose > ema9 ? 'bull' : 'bear', group: 'trend' },
    { id: 'ema21', nameFa: 'میانگین نمایی ۲۱', nameEn: 'EMA (21)', value: ema21, display: fmt(ema21, 0), signal: ema21 != null && lastClose > ema21 ? 'bull' : 'bear', group: 'trend' },
    { id: 'sma10', nameFa: 'میانگین ساده ۱۰', nameEn: 'SMA (10)', value: sma10, display: fmt(sma10, 0), signal: sma10 != null && lastClose > sma10 ? 'bull' : 'bear', group: 'trend' },
    { id: 'sma30', nameFa: 'میانگین ساده ۳۰', nameEn: 'SMA (30)', value: sma30, display: fmt(sma30, 0), signal: sma30 != null && lastClose > sma30 ? 'bull' : 'bear', group: 'trend' },
    { id: 'tenkan', nameFa: 'ایچیموکو تنکان', nameEn: 'Ichimoku Tenkan', value: tenkan, display: fmt(tenkan, 0), signal: tenkan >= kijun ? 'bull' : 'bear', group: 'trend' },
    { id: 'kijun', nameFa: 'ایچیموکو کیجون', nameEn: 'Ichimoku Kijun', value: kijun, display: fmt(kijun, 0), signal: lastClose >= kijun ? 'bull' : 'bear', group: 'trend' },
    { id: 'kumo', nameFa: 'ابر کومو (Senkou A/B)', nameEn: 'Ichimoku Kumo', value: senkouA, display: fmt(senkouA, 0) + ' / ' + fmt(senkouB, 0), signal: lastClose > Math.max(senkouA, senkouB) ? 'bull' : lastClose < Math.min(senkouA, senkouB) ? 'bear' : 'neu', group: 'trend' },
    { id: 'psar', nameFa: 'پارابولیک سار', nameEn: 'Parabolic SAR', value: sar, display: fmt(sar, 0), signal: bullSar ? 'bull' : 'bear', group: 'trend' },
    { id: 'supertrend', nameFa: 'سوپرترند', nameEn: 'SuperTrend', value: stLine, display: fmt(stLine, 0), signal: stBull ? 'bull' : 'bear', group: 'trend' },
    { id: 'aroon', nameFa: 'آرون (Up/Down)', nameEn: 'Aroon (25)', value: aroonUp - aroonDown, display: `${aroonUp.toFixed(0)} / ${aroonDown.toFixed(0)}`, signal: aroonUp > 70 && aroonDown < 30 ? 'bull' : aroonDown > 70 && aroonUp < 30 ? 'bear' : 'neu', group: 'trend' },
    { id: 'cci', nameFa: 'شاخص کانال کالا (CCI)', nameEn: 'CCI (20)', value: cci, display: fmt(cci, 1), signal: cci < -100 ? 'bull' : cci > 100 ? 'bear' : 'neu', group: 'momentum' },
    { id: 'willr', nameFa: 'ویلیامز %R', nameEn: 'Williams %R (14)', value: willR, display: fmt(willR, 1), signal: willR < -80 ? 'bull' : willR > -20 ? 'bear' : 'neu', group: 'momentum' },
    { id: 'roc', nameFa: 'نرخ تغییر (ROC 12)', nameEn: 'ROC (12)', value: roc, display: fmt(roc, 2) + '%', signal: roc > 0.5 ? 'bull' : roc < -0.5 ? 'bear' : 'neu', group: 'momentum' },
    { id: 'ult', nameFa: 'اسیلاتور نهایی', nameEn: 'Ultimate Osc.', value: ultOsc, display: fmt(ultOsc, 1), signal: ultOsc < 30 ? 'bull' : ultOsc > 70 ? 'bear' : 'neu', group: 'momentum' },
    { id: 'mfi', nameFa: 'شاخص جریان پول (MFI)', nameEn: 'MFI (14)', value: mfi, display: fmt(mfi, 1), signal: mfi < 25 ? 'bull' : mfi > 75 ? 'bear' : 'neu', group: 'volume' },
    { id: 'vwap', nameFa: 'VWAP (حجمی)', nameEn: 'VWAP', value: vwap, display: fmt(vwap, 0), signal: lastClose >= vwap ? 'bull' : 'bear', group: 'volume' },
    { id: 'cmf', nameFa: 'جریان پول چایکین (CMF)', nameEn: 'CMF (20)', value: cmf, display: fmt(cmf, 2), signal: cmf > 0.05 ? 'bull' : cmf < -0.05 ? 'bear' : 'neu', group: 'volume' },
    { id: 'volratio', nameFa: 'نسبت حجم به میانگین', nameEn: 'Volume Ratio', value: volRatio, display: fmt(volRatio, 2) + 'x', signal: volRatio > 1.3 ? 'bull' : 'neu', group: 'volume' },
    { id: 'donchian', nameFa: 'کانال دونچیان (۲۰)', nameEn: 'Donchian (20)', value: donHigh, display: `${fmt(donLow, 0)} - ${fmt(donHigh, 0)}`, signal: lastClose >= donHigh * 0.995 ? 'bull' : lastClose <= donLow * 1.005 ? 'bear' : 'neu', group: 'volatility' },
    { id: 'keltner', nameFa: 'کانال کلتنر', nameEn: 'Keltner Channel', value: keltMid, display: `${fmt(keltLower, 0)} - ${fmt(keltUpper, 0)}`, signal: lastClose > keltUpper ? 'bull' : lastClose < keltLower ? 'bear' : 'neu', group: 'volatility' },
  ];

  // Candlestick pattern detection on last 5 candles
  const patterns: PatternHit[] = [];
  const startP = Math.max(1, n - 5);
  for (let i = startP; i < n; i++) {
    const c = cs[i];
    const p = cs[i - 1];
    const body = Math.abs(c.close - c.open);
    const range = c.high - c.low || 1;
    const upperWick = c.high - Math.max(c.open, c.close);
    const lowerWick = Math.min(c.open, c.close) - c.low;

    if (body <= range * 0.1) {
      patterns.push({
        id: 'doji-' + i, nameFa: 'دوجی (Doji)', nameEn: 'Doji', type: 'neu', candleIndex: i,
        descFa: 'بی‌تصمیمی بازار و احتمال تغییر جهت روند', descEn: 'Market indecision; potential reversal watch',
      });
    } else if (lowerWick > body * 2 && upperWick < body * 0.5) {
      patterns.push({
        id: 'hammer-' + i, nameFa: 'چکش (Hammer)', nameEn: 'Hammer', type: 'bull', candleIndex: i,
        descFa: 'رد شدن قیمت پایین‌تر و نشانه بازگشت صعودی', descEn: 'Lower price rejection signaling bullish reversal',
      });
    } else if (upperWick > body * 2 && lowerWick < body * 0.5) {
      patterns.push({
        id: 'star-' + i, nameFa: 'ستاره ثاقب (Shooting Star)', nameEn: 'Shooting Star', type: 'bear', candleIndex: i,
        descFa: 'فشار فروش در سقف و هشدار اصلاح', descEn: 'Upper wick rejection warning of pullback',
      });
    }

    const pBody = Math.abs(p.close - p.open);
    if (p.close < p.open && c.close > c.open && c.close >= p.open && c.open <= p.close && body > pBody) {
      patterns.push({
        id: 'bull-eng-' + i, nameFa: 'پوشای صعودی (Bullish Engulfing)', nameEn: 'Bullish Engulfing', type: 'bull', candleIndex: i,
        descFa: 'کندل سبز قدرتمند که کندل قبلی را کامل پوشانده است', descEn: 'Strong bullish candle engulfing previous bear candle',
      });
    } else if (p.close > p.open && c.close < c.open && c.open >= p.close && c.close <= p.open && body > pBody) {
      patterns.push({
        id: 'bear-eng-' + i, nameFa: 'پوشای نزولی (Bearish Engulfing)', nameEn: 'Bearish Engulfing', type: 'bear', candleIndex: i,
        descFa: 'کندل قرمز قدرتمند که کندل صعودی قبلی را پوشانده است', descEn: 'Strong bearish candle engulfing previous bull candle',
      });
    }
  }

  return {
    base,
    summary: { rsi: rsiVal, macd: macdVal, adx: adxVal, stoch: stochVal, mfi, cci, willR, roc, cmf, volRatio },
    rows,
    patterns: patterns.slice(-6).reverse(),
    levels,
  };
}
