import type { Candle, Quote, Range } from './types';

const BASES: Record<string, number> = {
  car_median: 520_000_000,
  housing_tehran: 220_000_000,
  fund_avg: 15_400,
  akhza_bond: 812_000,
  etf_equity: 24_800,
  cd_bank: 1_000_000,
  housing_regional: 92_000_000,
  car_imported: 3_450_000_000,
  gold_18k: 6_850_000,
  usd_irr: 89_200,
  tse_index: 2_845_000,
  btc_usd: 94_500,
  usdt_usd: 1.0,
};

const RP: Record<Range, { p: number; s: number }> = {
  '1d': { p: 24, s: 3600 },
  '1w': { p: 168, s: 3600 },
  '1M': { p: 30, s: 86400 },
  '3M': { p: 90, s: 86400 },
  '6M': { p: 26, s: 604800 },
  '1Y': { p: 52, s: 604800 },
  '3Y': { p: 36, s: 2592000 },
};

function hs(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function r32(s: number) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rd(n: number, b: number) {
  if (b <= 10) return Number(n.toFixed(4));
  return b < 1e6 ? Math.round(n) : Math.round(n / 1000) * 1000;
}

export function hasDemo(id: string) {
  return id in BASES;
}

export function demoQuote(id: string): Quote | null {
  const b = BASES[id];
  if (!b) return null;
  const d = Math.floor(Date.now() / 86400000);
  const r = r32(hs(id + ':q:' + d));
  const vol = id === 'usdt_usd' ? 0.25 : id === 'cd_bank' || id === 'akhza_bond' ? 1.1 : id === 'fund_avg' ? 0.9 : 5.2;
  const pct = (r() - 0.45) * vol;
  const abs = (b * pct) / 100;
  const p = b + abs;
  const unit = id === 'btc_usd' || id === 'usdt_usd' ? 'usd' : id === 'tse_index' ? 'index' : 'toman';
  return {
    price: rd(p, b),
    unit,
    changePct: Number(pct.toFixed(2)),
    changeAbs: rd(abs, b),
    high: rd(Math.max(p, b) * 1.01, b),
    low: rd(Math.min(p, b) * 0.99, b),
    updatedAt: new Date().toISOString(),
    source: 'demo',
    stale: true,
  };
}

export function demoHistory(id: string, range: Range) {
  const b = BASES[id];
  if (!b) return null;
  const d = Math.floor(Date.now() / 86400000);
  const c = RP[range];
  const r = r32(hs(id + ':h:' + range + ':' + d));
  const now = Math.floor(Date.now() / 1000 / c.s) * c.s;
  const cs: Candle[] = [];
  const volScale = id === 'usdt_usd' ? 0.002 : id === 'cd_bank' || id === 'fund_avg' ? 0.004 : id === 'akhza_bond' ? 0.006 : id === 'btc_usd' ? 0.032 : 0.018;
  const drift = id === 'usdt_usd' ? 0 : id === 'cd_bank' || id === 'fund_avg' || id === 'akhza_bond' ? 0.0012 : 0.0018;
  let p = b * (range === '3Y' ? 0.58 : range === '1Y' ? 0.72 : range === '6M' ? 0.85 : 0.93) * (0.96 + r() * 0.08);
  for (let i = c.p - 1; i >= 0; i--) {
    const v = p * (volScale * 0.35 + r() * volScale);
    const o = p;
    const cl = Math.max(b * 0.3, o * (1 + drift) + (r() - 0.48) * 2 * v);
    const hi = Math.max(o, cl) + r() * v * 0.55;
    const lo = Math.max(b * 0.25, Math.min(o, cl) - r() * v * 0.55);
    cs.push({
      time: now - i * c.s,
      open: rd(o, b),
      high: rd(hi, b),
      low: rd(lo, b),
      close: rd(cl, b),
      volume: Math.floor(r() * 1_500_000) + 12_000,
    });
    p = cl;
  }
  return {
    candles: cs,
    meta: { granularity: range === '1d' || range === '1w' ? 'hour' : 'day', requestedDays: c.p, availableDays: c.p, limited: false, demo: true },
  };
}