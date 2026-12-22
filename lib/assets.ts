import type { AssetDef } from './types';
export const ASSETS: AssetDef[] = [
  { id:'gold_18k', nameFa:'Ø·Ù„Ø§ÛŒ Û±Û¸ Ø¹ÛŒØ§Ø±', nameEn:'Gold 18K', symbol:'XAU/IRT', icon:'ðŸ¥‡', unit:'toman', theme:'gold' },
  { id:'usd_irr', nameFa:'Ø¯Ù„Ø§Ø± Ø¢Ù…Ø±ÛŒÚ©Ø§', nameEn:'USD/IRR', symbol:'USD/IRR', icon:'ðŸ’µ', unit:'toman', theme:'usd' },
  { id:'tse_index', nameFa:'Ø´Ø§Ø®Øµ Ú©Ù„ Ø¨ÙˆØ±Ø³', nameEn:'TSE Index', symbol:'TEDPIX', icon:'ðŸ“ˆ', unit:'index', theme:'stock' },
  { id:'btc_usd', nameFa:'Ø¨ÛŒØªâ€ŒÚ©ÙˆÛŒÙ†', nameEn:'Bitcoin', symbol:'BTC/USD', icon:'â‚¿', unit:'usd', theme:'btc' },
  { id:'usdt_usd', nameFa:'ØªØªØ±', nameEn:'Tether', symbol:'USDT/USD', icon:'ðŸ’š', unit:'usd', theme:'tether' },
  { id:'car_median', nameFa:'Ø¨Ø§Ø²Ø§Ø± Ø®ÙˆØ¯Ø±Ùˆ', nameEn:'Car Market', symbol:'CAR', icon:'ðŸš—', unit:'toman', theme:'car' },
  { id:'housing_tehran', nameFa:'Ù…Ø³Ú©Ù† ØªÙ‡Ø±Ø§Ù†', nameEn:'Housing Tehran', symbol:'HOUSING', icon:'ðŸ ', unit:'toman', theme:'housing' },
  { id:'fund_avg', nameFa:'ØµÙ†Ø¯ÙˆÙ‚â€ŒÙ‡Ø§', nameEn:'Funds', symbol:'FUND', icon:'ðŸ’¼', unit:'toman', theme:'fund' },
];
export const THEME_COLORS: Record<string,string> = { gold:'#f5c542', usd:'#089981', stock:'#2962ff', btc:'#f7931a', tether:'#26a17b', car:'#a855f7', housing:'#06b6d4', fund:'#ec4899' };
export function getAsset(id:string){ return ASSETS.find(a => a.id === id); }