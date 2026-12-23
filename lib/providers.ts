import type { Candle, Quote, Range } from './types';

const NAV = 'https://raw.githubusercontent.com/HosseinOdd/Navasan-API/main/data';
const TGJU = 'https://24ayar.gold/api/rates.php';
const CG = 'https://api.coingecko.com/api/v3';
const TSE = 'https://cdn.tsetmc.com/api';
const TSE_INS = '32097828799138957';

async function jget(u: string, revalidate = 120, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(u, {
      next: { revalidate },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function goldQuote(): Promise<Quote | null> {
  try {
    const j = await jget(TGJU + '?ids=gold18', 60, 2500);
    const g = j?.data?.find((x: any) => x.id === 'gold18');
    if (!g) return null;
    return {
      price: Number(g.price),
      unit: 'toman',
      changePct: g.change_pct ?? null,
      changeAbs: g.change ?? null,
      high: g.high ?? null,
      low: g.low ?? null,
      updatedAt: new Date().toISOString(),
      source: '24ayar.gold',
      stale: !!j.stale,
    };
  } catch {
    return null;
  }
}

export async function goldHistory(range: Range) {
  try {
    const d = range === '1d' ? 2 : range === '1w' ? 7 : range === '1M' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : range === '1Y' ? 365 : 800;
    const j = await jget(TGJU + '?history=gold18&days=' + d, 300, 2500);
    const a = j?.data;
    if (!Array.isArray(a) || a.length < 2) return null;
    const cs: Candle[] = a
      .map((r: any) => ({
        time: Math.floor(Date.parse(r.date) / 1000),
        open: Number(r.open),
        high: Number(r.high),
        low: Number(r.low),
        close: Number(r.close),
        volume: 0,
      }))
      .filter((c: Candle) => isFinite(c.time) && c.close > 0)
      .sort((a: Candle, b: Candle) => a.time - b.time);
    return { candles: cs, meta: { granularity: 'day', requestedDays: d, availableDays: a.length, limited: a.length < d } };
  } catch {
    return null;
  }
}

export async function usdQuote(): Promise<Quote | null> {
  try {
    const j = await jget(NAV + '/fiat.json', 120, 2500);
    const r = j?.usd;
    if (!r) return null;
    return {
      price: r.value / 10,
      unit: 'toman',
      changePct: r.change_pct ?? null,
      changeAbs: r.change_val ? r.change_val / 10 : null,
      high: null,
      low: null,
      updatedAt: new Date(r.date ? r.date * 1000 : Date.now()).toISOString(),
      source: 'Navasan',
      stale: false,
    };
  } catch {
    return null;
  }
}

export async function usdHistory(range: Range) {
  try {
    const l = await jget('https://api.github.com/repos/HosseinOdd/Navasan-API/contents/data/history', 3600, 2500);
    if (!Array.isArray(l)) return null;
    const f = l.filter((x: any) => x.name && x.name.endsWith('.json')).sort((a: any, b: any) => a.name.localeCompare(b.name));
    const d = range === '1d' ? 2 : range === '1w' ? 7 : range === '1M' ? 14 : 14;
    const t = f.slice(-Math.max(d, 2));
    const rs = await Promise.all(
      t.map(async (fx: any) => {
        try {
          const jj = await jget(fx.download_url, 3600, 2000);
          return { t: Date.parse(jj?.timestamp || jj?.date), v: jj?.fiat?.usd?.value };
        } catch {
          return null;
        }
      })
    );
    const pts = rs.filter((x): x is { t: number; v: number } => !!(x && x.v && x.t)).sort((a, b) => a.t - b.t);
    if (pts.length < 2) return null;
    const cs: Candle[] = pts.map((p, i) => {
      const pr = i > 0 ? pts[i - 1].v : p.v;
      return { time: Math.floor(p.t / 1000), open: pr / 10, high: Math.max(pr, p.v) / 10, low: Math.min(pr, p.v) / 10, close: p.v / 10, volume: 0 };
    });
    return {
      candles: cs,
      meta: {
        granularity: 'day',
        requestedDays: d,
        availableDays: pts.length,
        limited: pts.length < d,
        from: new Date(pts[0].t).toISOString().slice(0, 10),
        to: new Date(pts[pts.length - 1].t).toISOString().slice(0, 10),
      },
    };
  } catch {
    return null;
  }
}

async function cgQuote(id: string): Promise<Quote | null> {
  try {
    const j = await jget(CG + '/simple/price?ids=' + id + '&vs_currencies=usd&include_24hr_change=true', 60, 2500);
    const c = j?.[id];
    if (!c || typeof c.usd !== 'number') return null;
    return {
      price: c.usd,
      unit: 'usd',
      changePct: c.usd_24h_change ?? null,
      changeAbs: null,
      high: null,
      low: null,
      updatedAt: new Date().toISOString(),
      source: 'CoinGecko',
      stale: false,
    };
  } catch {
    return null;
  }
}

async function cgHist(id: string, range: Range) {
  try {
    const d = range === '1d' ? 1 : range === '1w' ? 7 : range === '1M' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : range === '1Y' ? 365 : 1095;
    const j = await jget(CG + '/coins/' + id + '/market_chart?vs_currency=usd&days=' + d, 300, 2500);
    const ps: any[] = j?.prices;
    if (!Array.isArray(ps) || ps.length < 2) return null;
    const t = d <= 1 ? 96 : d <= 7 ? 168 : d <= 30 ? 60 : d <= 90 ? 90 : d <= 180 ? 180 : d <= 365 ? 52 : 36;
    const b = Math.max(1, Math.floor(ps.length / t));
    const cs: Candle[] = [];
    for (let i = 0; i < ps.length; i += b) {
      const s = ps.slice(i, i + b);
      if (!s.length) continue;
      const ys = s.map((p: any) => Number(p[1])).filter((n: number) => isFinite(n));
      if (!ys.length) continue;
      cs.push({ time: Math.floor(Number(s[0][0]) / 1000), open: ys[0], high: Math.max(...ys), low: Math.min(...ys), close: ys[ys.length - 1], volume: 0 });
    }
    return { candles: cs, meta: { granularity: d <= 1 ? 'hour' : 'day', requestedDays: d, availableDays: d, limited: d > 365 } };
  } catch {
    return null;
  }
}

export async function btcQuote() { return cgQuote('bitcoin'); }
export async function btcHistory(r: Range) { return cgHist('bitcoin', r); }
export async function usdtQuote() { return cgQuote('tether'); }
export async function usdtHistory(r: Range) { return cgHist('tether', r); }

export async function tseQuote(): Promise<Quote | null> {
  try {
    const j = await jget(TSE + '/Index/GetIndexB1LastAll/SelectedIndexes/1', 60, 1800);
    const a = j?.indexB1;
    if (!Array.isArray(a)) return null;
    const r = a.find((x: any) => String(x.insCode) === TSE_INS) || a.find((x: any) => String(x.lVal30 || '').includes('کل'));
    if (!r) return null;
    return {
      price: Number(r.xDrNivJIdx004 ?? 0),
      unit: 'index',
      changePct: r.xVarIdxJRfV ?? null,
      changeAbs: r.indexChange ?? null,
      high: null,
      low: null,
      updatedAt: new Date().toISOString(),
      source: 'TSETMC',
      stale: false,
    };
  } catch {
    return null;
  }
}

export async function tseHistory(range: Range) {
  try {
    const j = await jget(TSE + '/ClosingPrice/GetChartData/' + TSE_INS + '/D', 300, 1800);
    const a = j?.closingPriceChartData;
    if (!Array.isArray(a) || a.length < 2) return null;
    const d = range === '1d' ? 1 : range === '1w' ? 7 : range === '1M' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : range === '1Y' ? 365 : 1095;
    const cut = Date.now() / 1000 - d * 86400;
    let cs: Candle[] = a
      .map((r: any) => {
        const s = String(r.dEven || '');
        const t = Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8))) / 1000;
        const cl = Number(r.pDrCotVal ?? r.pClosing ?? r.pl ?? 0);
        const o = Number(r.pFirst ?? r.pf ?? cl);
        return { time: t, open: o, high: Number(r.pMax ?? Math.max(o, cl)), low: Number(r.pMin ?? Math.min(o, cl)), close: cl, volume: Number(r.qTotCap ?? 0) };
      })
      .filter((c: Candle) => c.time > 0 && c.close > 0)
      .sort((a: Candle, b: Candle) => a.time - b.time)
      .filter((c: Candle) => c.time >= cut);
    if (cs.length < 2) return null;
    if (d >= 180) {
      const bd = d >= 365 ? 30 : 7;
      const m = new Map<number, Candle>();
      for (const c of cs) {
        const b = Math.floor(c.time / (bd * 86400)) * bd * 86400;
        const cur = m.get(b);
        if (!cur) m.set(b, { ...c, time: b });
        else { cur.high = Math.max(cur.high, c.high); cur.low = Math.min(cur.low, c.low); cur.close = c.close; cur.volume += c.volume; }
      }
      cs = Array.from(m.values()).sort((a, b) => a.time - b.time);
    }
    return { candles: cs, meta: { granularity: 'day', requestedDays: d, availableDays: cs.length, limited: false } };
  } catch {
    return null;
  }
}