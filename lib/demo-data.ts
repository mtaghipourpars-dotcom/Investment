import type { Candle, Quote, Range } from './types';
const BASES: Record<string,number> = { car_median:520_000_000, housing_tehran:220_000_000, fund_avg:15_400 };
const RP: Record<Range,{p:number;s:number}> = { '1d':{p:24,s:3600},'1w':{p:168,s:3600},'1M':{p:30,s:86400},'3M':{p:90,s:86400},'6M':{p:26,s:604800},'1Y':{p:52,s:604800},'3Y':{p:36,s:2592000} };
function hs(s:string){ let h=2166136261; for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);} return h>>>0; }
function r32(s:number){ return ()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; }
function rd(n:number,b:number){ return b<1e6?Math.round(n):Math.round(n/1000)*1000; }
export function hasDemo(id:string){ return id in BASES; }
export function demoQuote(id:string): Quote | null {
  const b = BASES[id]; if (!b) return null;
  const d = Math.floor(Date.now()/86400000); const r = r32(hs(id+':q:'+d));
  const pct = (r()-0.5)*6; const abs = b*pct/100; const p = b+abs;
  return { price:rd(p,b), unit:'toman', changePct:Number(pct.toFixed(2)), changeAbs:rd(abs,b), high:rd(Math.max(p,b)*1.01,b), low:rd(Math.min(p,b)*0.99,b), updatedAt:new Date().toISOString(), source:'demo', stale:true };
}
export function demoHistory(id:string, range:Range){
  const b = BASES[id]; if (!b) return null;
  const d = Math.floor(Date.now()/86400000); const c = RP[range]; const r = r32(hs(id+':h:'+range+':'+d));
  const now = Math.floor(Date.now()/1000/c.s)*c.s; const cs: Candle[] = []; let p = b*(0.88+r()*0.24);
  for (let i=c.p-1;i>=0;i--){ const v=p*(0.005+r()*0.02); const o=p; const cl=Math.max(b*0.5,o+(r()-0.5)*2*v); const hi=Math.max(o,cl)+r()*v*0.5; const lo=Math.max(b*0.4,Math.min(o,cl)-r()*v*0.5);
    cs.push({ time:now-i*c.s, open:rd(o,b), high:rd(hi,b), low:rd(lo,b), close:rd(cl,b), volume:Math.floor(r()*1e6)+5000 }); p=cl; }
  return { candles:cs, meta:{ granularity:'day', requestedDays:c.p, availableDays:c.p, limited:false } };
}