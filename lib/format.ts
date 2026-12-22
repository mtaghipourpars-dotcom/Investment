import type { Lang } from './types';
export function fmtNum(n: number, max = 0, lang: Lang = 'fa'): string {
  if (!isFinite(n)) return '—';
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: max }).format(n);
}
export function fmtPrice(n: number, unit: 'toman'|'usd'|'index', lang: Lang = 'fa'): string {
  const num = fmtNum(n, unit === 'usd' ? 2 : 0, lang);
  if (unit === 'usd') return '$' + num;
  if (unit === 'index') return num;
  return num + (lang === 'fa' ? ' تومان' : ' T');
}
export function fmtPct(p: number|null|undefined, lang: Lang = 'fa'): string {
  if (p == null || !isFinite(p)) return '—';
  const a = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(Math.abs(p));
  return (p > 0 ? '+' : p < 0 ? '−' : '') + a + (lang === 'fa' ? '٪' : '%');
}