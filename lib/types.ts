export type Range = '1d'|'1w'|'1M'|'3M'|'6M'|'1Y'|'3Y';
export type Unit = 'toman'|'usd'|'index';
export type Lang = 'fa'|'en';

export interface Candle { time:number; open:number; high:number; low:number; close:number; volume:number; }
export interface Quote { price:number; unit:Unit; changePct:number|null; changeAbs:number|null; high:number|null; low:number|null; updatedAt:string; source:string; stale:boolean; }
export interface AssetDef { id:string; nameFa:string; nameEn:string; symbol:string; icon:string; unit:Unit; theme:string; }
export interface Indicators { rsi:(number|null)[]; macdLine:(number|null)[]; macdSignal:(number|null)[]; macdHist:(number|null)[]; bbUpper:(number|null)[]; bbLower:(number|null)[]; bbMid:(number|null)[]; ma20:(number|null)[]; ma50:(number|null)[]; stochK:(number|null)[]; stochD:(number|null)[]; atr:(number|null)[]; obv:number[]; adx:(number|null)[]; }

export type UserStatus = 'active'|'inactive'|'suspended';
export type UserRole = 'admin'|'user';

export interface User {
  id:number; email:string; name:string; role:UserRole; status:UserStatus;
  permitted_pages:string[]; permitted_weekdays:number[]|null;
  access_from_date:string|null; access_to_date:string|null;
  access_from_time:string|null; access_to_time:string|null;
}
export interface FullUser extends User { sessionId:string; }
export interface AccessResult { ok:boolean; code?:string; message?:string; }