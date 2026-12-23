import { ASSETS, getAsset } from './assets';
import { cachedFetch } from './cache';
import { goldQuote, goldHistory, usdQuote, usdHistory, btcQuote, btcHistory, usdtQuote, usdtHistory, tseQuote, tseHistory } from './providers';
import { demoQuote, demoHistory, hasDemo } from './demo-data';
import { computeIndicators } from './indicators';
import type { Quote, Range, Indicators, Candle, AssetCategory, RiskLevel, Horizon, Liquidity } from './types';

export interface Card {
  assetId: string;
  nameFa: string;
  nameEn: string;
  symbol: string;
  icon: string;
  theme: string;
  unit: 'toman' | 'usd' | 'index';
  category: AssetCategory;
  riskLevel: RiskLevel;
  horizon: Horizon;
  liquidity: Liquidity;
  minCapitalToman: number;
  returns: { m1: number; m3: number; y1: number };
  descFa: string;
  descEn: string;
  isCore?: boolean;
  status: 'live' | 'demo' | 'delayed' | 'unavailable';
  quote?: Quote;
  sparkline?: number[];
  reason?: string;
}

const LIVE_IDS = new Set(['gold_18k', 'usd_irr', 'btc_usd', 'usdt_usd', 'tse_index']);

async function loadAssetQuote(id: string): Promise<{ q: Quote | null; status: 'live' | 'demo' | 'delayed' }> {
  if (LIVE_IDS.has(id)) {
    const q = await cachedFetch<Quote | null>('q:' + id, 60, async () => {
      try {
        switch (id) {
          case 'gold_18k': return await goldQuote();
          case 'usd_irr': return await usdQuote();
          case 'btc_usd': return await btcQuote();
          case 'usdt_usd': return await usdtQuote();
          case 'tse_index': return await tseQuote();
          default: return null;
        }
      } catch {
        return null;
      }
    });
    if (q) return { q, status: 'live' };
    // Graceful delayed/demo fallback clearly flagged when upstream is unreachable (e.g., Iran-IP-only TSETMC)
    if (hasDemo(id)) {
      const dq = demoQuote(id);
      if (dq) return { q: { ...dq, source: id === 'tse_index' ? 'DEMO (Iran IP req.)' : 'DEMO (delayed)', stale: true }, status: 'delayed' };
    }
    return { q: null, status: 'delayed' };
  }
  return { q: hasDemo(id) ? demoQuote(id) : null, status: 'demo' };
}

async function loadAssetHistory(id: string, range: Range): Promise<{ candles: Candle[]; meta: any } | null> {
  if (LIVE_IDS.has(id)) {
    const h = await cachedFetch<{ candles: Candle[]; meta: any } | null>(`h:${id}:${range}`, 300, async () => {
      try {
        switch (id) {
          case 'gold_18k': return await goldHistory(range);
          case 'usd_irr': return await usdHistory(range);
          case 'btc_usd': return await btcHistory(range);
          case 'usdt_usd': return await usdtHistory(range);
          case 'tse_index': return await tseHistory(range);
          default: return null;
        }
      } catch {
        return null;
      }
    });
    if (h && h.candles.length >= 2) return h;
  }
  return hasDemo(id) ? demoHistory(id, range) : null;
}

export async function getDashboard(): Promise<{ cards: Card[]; updatedAt: string }> {
  return cachedFetch('dashboard:all', 30, async () => {
    const cards = await Promise.all(
      ASSETS.map(async (a): Promise<Card> => {
        const histRange: Range = a.id === 'usd_irr' || a.id === 'tse_index' ? '1M' : '1d';
        const [{ q, status }, hist] = await Promise.all([
          loadAssetQuote(a.id),
          loadAssetHistory(a.id, histRange),
        ]);
        if (!q) {
          return {
            assetId: a.id, nameFa: a.nameFa, nameEn: a.nameEn, symbol: a.symbol, icon: a.icon, theme: a.theme,
            unit: a.unit, category: a.category, riskLevel: a.riskLevel, horizon: a.horizon, liquidity: a.liquidity,
            minCapitalToman: a.minCapitalToman, returns: a.returns, descFa: a.descFa, descEn: a.descEn, isCore: a.isCore,
            status: 'unavailable',
            reason: a.id === 'tse_index' ? 'TSETMC فقط به IP ایران پاسخ می‌دهد' : 'منبع داده در دسترس نیست',
          };
        }
        return {
          assetId: a.id, nameFa: a.nameFa, nameEn: a.nameEn, symbol: a.symbol, icon: a.icon, theme: a.theme,
          unit: a.unit, category: a.category, riskLevel: a.riskLevel, horizon: a.horizon, liquidity: a.liquidity,
          minCapitalToman: a.minCapitalToman, returns: a.returns, descFa: a.descFa, descEn: a.descEn, isCore: a.isCore,
          status,
          quote: q,
          sparkline: (hist?.candles || []).slice(-48).map((c) => c.close),
        };
      })
    );
    return { cards, updatedAt: new Date().toISOString() };
  }, 10);
}

export async function getAssetPriceInToman(assetId: string): Promise<number> {
  const [{ q }, usd] = await Promise.all([loadAssetQuote(assetId), loadAssetQuote('usd_irr')]);
  if (!q) return 0;
  if (q.unit === 'usd') {
    const rate = usd.q?.price || 89_200;
    return Math.round(q.price * rate);
  }
  return Math.round(q.price);
}

export interface DetailData {
  ok: true;
  assetId: string;
  nameFa: string;
  nameEn: string;
  symbol: string;
  icon: string;
  unit: 'toman' | 'usd' | 'index';
  theme: string;
  status: 'live' | 'demo' | 'delayed';
  quote: Quote;
  candles: Candle[];
  indicators: Indicators;
  meta: any;
}

export async function getAssetDetail(id: string, range: Range): Promise<DetailData | null> {
  const a = getAsset(id);
  if (!a) return null;
  const [{ q, status }, h] = await Promise.all([loadAssetQuote(a.id), loadAssetHistory(a.id, range)]);
  if (!q || !h || h.candles.length < 2) return null;
  return {
    ok: true,
    assetId: a.id,
    nameFa: a.nameFa,
    nameEn: a.nameEn,
    symbol: a.symbol,
    icon: a.icon,
    unit: a.unit,
    theme: a.theme,
    status,
    quote: q,
    candles: h.candles,
    indicators: computeIndicators(h.candles),
    meta: h.meta,
  };
}