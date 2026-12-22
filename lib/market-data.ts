import { ASSETS, getAsset } from './assets';
import { goldQuote, goldHistory, usdQuote, usdHistory, btcQuote, btcHistory, usdtQuote, usdtHistory, tseQuote, tseHistory } from './providers';
import { demoQuote, demoHistory, hasDemo } from './demo-data';
import { computeIndicators } from './indicators';
import type { Quote, Range, Indicators, Candle } from './types';

export interface Card { assetId:string; nameFa:string; nameEn:string; symbol:string; icon:string; theme:string; unit:'toman'|'usd'|'index'; status:'live'|'demo'|'unavailable'; quote?:Quote; sparkline?:number[]; reason?:string; }

export async function getDashboard(): Promise<{ cards:Card[]; updatedAt:string }> {
  const cards = await Promise.all(ASSETS.map(async (a): Promise<Card> => {
    let q: Quote|null = null; let hist: Candle[] = []; let st: 'live'|'demo'|'unavailable' = 'live';
    try { switch(a.id){ case 'gold_18k': q=await goldQuote(); break; case 'usd_irr': q=await usdQuote(); break; case 'btc_usd': q=await btcQuote(); break; case 'usdt_usd': q=await usdtQuote(); break; case 'tse_index': q=await tseQuote(); break; case 'car_median': case 'housing_tehran': case 'fund_avg': if(hasDemo(a.id)){ q=demoQuote(a.id); st='demo'; } break; } } catch {}
    if (!q) return { assetId:a.id, nameFa:a.nameFa, nameEn:a.nameEn, symbol:a.symbol, icon:a.icon, theme:a.theme, unit:a.unit, status:'unavailable', reason:a.id==='tse_index'?'TSETMC ÙÙ‚Ø· Ø¨Ù‡ IP Ø§ÛŒØ±Ø§Ù† Ù¾Ø§Ø³Ø® Ù…ÛŒâ€ŒØ¯Ù‡Ø¯':'Ù…Ù†Ø¨Ø¹ Ø¯Ø§Ø¯Ù‡ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª' };
    try { switch(a.id){ case 'gold_18k': { const h=await goldHistory('1d'); hist=h?.candles||[]; break; } case 'usd_irr': { const h=await usdHistory('1M'); hist=h?.candles||[]; break; } case 'btc_usd': { const h=await btcHistory('1d'); hist=h?.candles||[]; break; } case 'usdt_usd': { const h=await usdtHistory('1d'); hist=h?.candles||[]; break; } case 'tse_index': { const h=await tseHistory('1M'); hist=h?.candles||[]; break; } case 'car_median': case 'housing_tehran': case 'fund_avg': { const h=demoHistory(a.id,'1d'); hist=h?.candles||[]; break; } } } catch {}
    return { assetId:a.id, nameFa:a.nameFa, nameEn:a.nameEn, symbol:a.symbol, icon:a.icon, theme:a.theme, unit:a.unit, status:st, quote:q, sparkline:hist.slice(-48).map(c=>c.close) };
  }));
  return { cards, updatedAt:new Date().toISOString() };
}

export interface DetailData { ok:true; assetId:string; nameFa:string; nameEn:string; symbol:string; icon:string; unit:'toman'|'usd'|'index'; theme:string; status:'live'|'demo'; quote:Quote; candles:Candle[]; indicators:Indicators; meta:any; }

export async function getAssetDetail(id:string, range:Range): Promise<DetailData | null> {
  const a = getAsset(id); if (!a) return null;
  let q: Quote|null = null; let h: { candles:Candle[]; meta:any }|null = null; let st: 'live'|'demo' = 'live';
  try { switch(a.id){ case 'gold_18k': q=await goldQuote(); h=await goldHistory(range); break; case 'usd_irr': q=await usdQuote(); h=await usdHistory(range); break; case 'btc_usd': q=await btcQuote(); h=await btcHistory(range); break; case 'usdt_usd': q=await usdtQuote(); h=await usdtHistory(range); break; case 'tse_index': q=await tseQuote(); h=await tseHistory(range); break; case 'car_median': case 'housing_tehran': case 'fund_avg': q=demoQuote(a.id); h=demoHistory(a.id, range); st='demo'; break; } } catch {}
  if (!q || !h || h.candles.length < 2) return null;
  return { ok:true, assetId:a.id, nameFa:a.nameFa, nameEn:a.nameEn, symbol:a.symbol, icon:a.icon, unit:a.unit, theme:a.theme, status:st, quote:q, candles:h.candles, indicators:computeIndicators(h.candles), meta:h.meta };
}