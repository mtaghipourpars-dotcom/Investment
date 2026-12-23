export type Range = '1d'|'1w'|'1M'|'3M'|'6M'|'1Y'|'3Y';
export type Unit = 'toman'|'usd'|'index';
export type Lang = 'fa'|'en';
export type RiskLevel = 'low'|'medium'|'high';
export type Horizon = 'short'|'medium'|'long';
export type Liquidity = 'high'|'medium'|'low';
export type AssetCategory = 'metal'|'fx'|'equity'|'crypto'|'fixed_income'|'real_estate'|'auto'|'fund';

export interface Candle { time:number; open:number; high:number; low:number; close:number; volume:number; }
export interface Quote { price:number; unit:Unit; changePct:number|null; changeAbs:number|null; high:number|null; low:number|null; updatedAt:string; source:string; stale:boolean; }
export interface AssetDef {
  id:string;
  nameFa:string;
  nameEn:string;
  symbol:string;
  icon:string;
  unit:Unit;
  theme:string;
  category:AssetCategory;
  riskLevel:RiskLevel;
  horizon:Horizon;
  liquidity:Liquidity;
  minCapitalToman:number;
  returns:{ m1:number; m3:number; y1:number };
  descFa:string;
  descEn:string;
  isCore?:boolean;
}
export interface Indicators {
  rsi:(number|null)[]; macdLine:(number|null)[]; macdSignal:(number|null)[]; macdHist:(number|null)[];
  bbUpper:(number|null)[]; bbLower:(number|null)[]; bbMid:(number|null)[];
  ma20:(number|null)[]; ma50:(number|null)[];
  stochK:(number|null)[]; stochD:(number|null)[];
  atr:(number|null)[]; obv:number[]; adx:(number|null)[];
}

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

export type RiskProfileKey = 'conservative'|'moderate_conservative'|'moderate_aggressive'|'aggressive';
export interface RiskProfileRecord {
  user_id:number;
  score:number;
  profile:RiskProfileKey;
  axis_scores:Record<string,number>;
  answers:Record<string,number>;
  assessed_at:string;
}

export interface PortfolioTx {
  id:number;
  user_id:number;
  asset_id:string;
  side:'buy'|'sell';
  qty:number;
  price_toman:number;
  fee_pct:number;
  dividend_toman:number;
  tx_date:string;
  note:string;
  is_paper:boolean;
  created_at:string;
}

export interface SavedModelRecord {
  id:number;
  user_id:number;
  name:string;
  kind:'investment'|'trading';
  model_key:string;
  params:Record<string,any>;
  result:Record<string,any>;
  created_at:string;
}

export interface UserCareerRecord {
  user_id:number;
  xp:number;
  level:number;
  badges:string[];
  completed_quests:string[];
  completed_lessons:string[];
  paper_cash_toman:number;
  xp_history:{ date:string; xp:number; reason:string }[];
}

export interface AlertRecord {
  id:number;
  user_id:number;
  asset_id:string;
  kind:'price'|'technical'|'fundamental'|'portfolio';
  condition:'above'|'below'|'rsi_below'|'rsi_above'|'event'|'drawdown_above';
  threshold:number;
  channel:'in_app'|'email'|'telegram';
  note:string;
  active:boolean;
  triggered:boolean;
  triggered_at:string|null;
  created_at:string;
}