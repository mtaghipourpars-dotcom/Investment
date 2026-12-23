import { ASSETS } from './assets';
import { FUNDAMENTAL_STOCKS } from './fundamental-data';

export type InvestmentModelKey =
  | 'markowitz'
  | 'mvs'
  | 'risk_parity'
  | 'core_satellite'
  | 'dca'
  | 'constant_weight'
  | 'hybrid';

export interface InvestmentModelDef {
  key: InvestmentModelKey;
  nameFa: string;
  nameEn: string;
  descFa: string;
  descEn: string;
  riskTag: 'low' | 'medium' | 'high';
}

export const INVESTMENT_MODELS: InvestmentModelDef[] = [
  { key: 'markowitz', nameFa: 'مارکویتز (Mean-Variance)', nameEn: 'Markowitz Mean-Variance', descFa: 'بهینه‌سازی کلاسیک نسبت بازده به نوسان پرتفوی', descEn: 'Classic Sharpe-maximizing mean-variance optimization', riskTag: 'medium' },
  { key: 'mvs', nameFa: 'میانگین-واریانس-چولگی (MVS)', nameEn: 'Mean-Variance-Skewness', descFa: 'اصلاح‌شده برای ریسک دم‌چپ و تورم بازار ایران', descEn: 'Adjusted for fat-tail skewness in Iranian markets', riskTag: 'medium' },
  { key: 'risk_parity', nameFa: 'برابری ریسک (Risk Parity)', nameEn: 'Risk Parity', descFa: 'سهم برابر هر کلاس دارایی در نوسان کل پرتفوی', descEn: 'Equal risk contribution across asset classes', riskTag: 'low' },
  { key: 'core_satellite', nameFa: 'هسته و ماهواره (Core-Satellite)', nameEn: 'Core-Satellite', descFa: '۷۰٪ هسته امن (اخزا/طلا/درآمد ثابت) + ۳۰٪ رشد', descEn: '70% defensive core + 30% high-growth satellites', riskTag: 'low' },
  { key: 'dca', nameFa: 'خرید مرحله‌ای (DCA)', nameEn: 'Dollar-Cost Averaging', descFa: 'کاهش ریسک زمان‌بندی با ورود منظم ماهانه', descEn: 'Reduces timing risk through scheduled entries', riskTag: 'low' },
  { key: 'constant_weight', nameFa: 'بازتوازن دوره‌ای (Constant-Weight)', nameEn: 'Constant-Weight Rebalancing', descFa: 'تنظیم وزن‌ها در دوره‌های ثابت و فروش سقف/خرید کف', descEn: 'Periodic rebalancing capturing volatility premium', riskTag: 'medium' },
  { key: 'hybrid', nameFa: 'مدل هیبریدی بورس تهران', nameEn: 'Hybrid Iran Model', descFa: 'ترکیب مومنتوم، پوشش تورم و درآمد ثابت برای بازار ایران', descEn: 'Combines momentum, inflation hedge, and fixed income', riskTag: 'high' },
];

const MODEL_RISK_VOL: Record<string, number> = {
  gold_18k: 19,
  usd_irr: 17,
  tse_index: 32,
  btc_usd: 54,
  usdt_usd: 3,
  car_median: 21,
  housing_tehran: 15,
  fund_avg: 4,
  akhza_bond: 6,
  etf_equity: 29,
  cd_bank: 2,
  housing_regional: 14,
  car_imported: 26,
};

function seededRand(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(rand: () => number) {
  const u1 = Math.max(1e-6, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function runInvestmentModel(params: {
  modelKey: InvestmentModelKey;
  capitalToman: number;
  horizonMonths: number;
  riskLevel: 'low' | 'medium' | 'high';
  assetIds: string[];
}) {
  const selected = ASSETS.filter((a) => params.assetIds.includes(a.id));
  const pool = selected.length >= 2 ? selected : ASSETS.slice(0, 5);
  const riskBoost = params.riskLevel === 'high' ? 1.45 : params.riskLevel === 'low' ? 0.55 : 1.0;

  // Score raw weights by model rule
  const raw = pool.map((a) => {
    const ret = a.returns.y1;
    const vol = MODEL_RISK_VOL[a.id] ?? 20;
    const isSafe = a.riskLevel === 'low' || a.id === 'akhza_bond' || a.id === 'fund_avg' || a.id === 'cd_bank';
    switch (params.modelKey) {
      case 'risk_parity':
        return 1 / Math.max(3, vol);
      case 'core_satellite':
        return isSafe ? 3.2 / riskBoost : (ret / 20) * riskBoost;
      case 'mvs':
        return Math.max(0.2, (ret / vol) * (a.liquidity === 'high' ? 1.25 : 0.85) * (isSafe ? 1.15 / riskBoost : riskBoost));
      case 'dca':
        return Math.max(0.3, 1 + (a.riskLevel === 'medium' ? 0.5 : a.riskLevel === 'low' ? 0.4 / riskBoost : 0.4 * riskBoost));
      case 'constant_weight':
        return 1;
      case 'hybrid':
        return Math.max(0.25, (a.returns.m3 * 0.45 + ret * 0.55) / Math.max(8, vol) * (a.category === 'metal' || a.category === 'fx' ? 1.35 : 1.0) * (isSafe ? 0.9 / riskBoost : riskBoost));
      case 'markowitz':
      default:
        return Math.max(0.2, Math.pow(Math.max(1, ret) / Math.max(4, vol), riskBoost));
    }
  });

  const sumW = raw.reduce((x, y) => x + y, 0) || 1;
  const allocations = pool
    .map((a, i) => ({
      assetId: a.id,
      nameFa: a.nameFa,
      nameEn: a.nameEn,
      symbol: a.symbol,
      icon: a.icon,
      weightPct: Number(((raw[i] / sumW) * 100).toFixed(1)),
      amountToman: Math.round((params.capitalToman * raw[i]) / sumW),
      expectedReturnPct: a.returns.y1,
      volatilityPct: MODEL_RISK_VOL[a.id] ?? 20,
    }))
    .sort((a, b) => b.weightPct - a.weightPct);

  const expRet = allocations.reduce((s, a) => s + (a.weightPct / 100) * a.expectedReturnPct, 0);
  // Portfolio volatility with mild diversification benefit (avg corr ~ 0.42)
  const weightedVol = allocations.reduce((s, a) => s + (a.weightPct / 100) * a.volatilityPct, 0);
  const vol = weightedVol * 0.82;
  const rf = 24; // Iran risk-free approximation %
  const sharpe = vol > 0 ? (expRet - rf) / vol : 0;

  // Deterministic 36-month backtest curve vs TEDPIX benchmark
  const months = Math.max(12, Math.min(48, params.horizonMonths));
  const seed = params.modelKey.split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 97 + pool.length * 13;
  const rand = seededRand(seed);
  const curve: { month: number; model: number; benchmark: number }[] = [];
  let modelEq = 100;
  let benchEq = 100;
  let peak = 100;
  let maxDd = 0;
  const mMu = expRet / 100 / 12;
  const mSig = vol / 100 / Math.sqrt(12);
  const bMu = 0.365 / 12;
  const bSig = 0.32 / Math.sqrt(12);

  const downsideRets: number[] = [];
  for (let m = 0; m <= months; m++) {
    curve.push({ month: m, model: Number(modelEq.toFixed(2)), benchmark: Number(benchEq.toFixed(2)) });
    if (m === months) break;
    const z = normal(rand);
    const rModel = params.modelKey === 'dca'
      ? mMu * 0.92 + z * mSig * 0.78
      : mMu + z * mSig;
    const rBench = bMu + (z * 0.65 + normal(rand) * 0.35) * bSig;
    modelEq *= Math.max(0.75, 1 + rModel);
    benchEq *= Math.max(0.72, 1 + rBench);
    if (rModel < 0) downsideRets.push(rModel);
    if (modelEq > peak) peak = modelEq;
    const dd = (peak - modelEq) / peak;
    if (dd > maxDd) maxDd = dd;
  }

  const downStd = downsideRets.length
    ? Math.sqrt(downsideRets.reduce((s, x) => s + x * x, 0) / downsideRets.length) * Math.sqrt(12) * 100
    : vol * 0.6;
  const sortino = downStd > 0 ? (expRet - rf) / downStd : 0;

  // Monte Carlo (160 paths) P10 / P50 / P90
  const mcPaths: number[][] = [];
  const mcRand = seededRand(seed + 777);
  for (let p = 0; p < 160; p++) {
    const path = [params.capitalToman];
    let v = params.capitalToman;
    for (let m = 1; m <= 12; m++) {
      v *= Math.max(0.7, 1 + mMu + normal(mcRand) * mSig);
      path.push(v);
    }
    mcPaths.push(path);
  }
  const monteCarlo = Array.from({ length: 13 }, (_, m) => {
    const col = mcPaths.map((p) => p[m]).sort((a, b) => a - b);
    return {
      month: m,
      p10: Math.round(col[Math.floor(col.length * 0.1)]),
      p50: Math.round(col[Math.floor(col.length * 0.5)]),
      p90: Math.round(col[Math.floor(col.length * 0.9)]),
    };
  });

  return {
    modelKey: params.modelKey,
    allocations,
    metrics: {
      expectedReturnPct: Number(expRet.toFixed(1)),
      volatilityPct: Number(vol.toFixed(1)),
      maxDrawdownPct: Number((maxDd * 100).toFixed(1)),
      sharpe: Number(sharpe.toFixed(2)),
      sortino: Number(sortino.toFixed(2)),
      projectedFinalToman: monteCarlo[12].p50,
    },
    curve,
    monteCarlo,
    dataNotice: 'DEMO_BACKTEST',
  };
}

export type TradingStrategyKey =
  | 'momentum'
  | 'contrarian'
  | 'ma_cross'
  | 'rsi_div'
  | 'breakout'
  | 'macd_trend'
  | 'bb_reversion'
  | 'volume_spike'
  | 'order_book';

export interface TradingStrategyDef {
  key: TradingStrategyKey;
  nameFa: string;
  nameEn: string;
  ruleFa: string;
  ruleEn: string;
  baseWinRate: number;
  baseSharpe: number;
  baseSortino: number;
  baseProfitFactor: number;
  baseMaxDd: number;
  annualReturnPct: number;
}

export const TRADING_STRATEGIES: TradingStrategyDef[] = [
  { key: 'momentum', nameFa: 'مومنتوم (اعتبارسنجی‌شده در بورس تهران)', nameEn: 'Momentum', ruleFa: 'خرید نمادهای با بازده ۳ ماهه مثبت و قدرت نسبی برتر؛ حد ضرر ۷٪', ruleEn: 'Buy top 3M relative strength leaders; 7% stop-loss', baseWinRate: 58, baseSharpe: 1.48, baseSortino: 2.04, baseProfitFactor: 1.82, baseMaxDd: 14.2, annualReturnPct: 54.6 },
  { key: 'contrarian', nameFa: 'معکوس / بازگشت به میانگین', nameEn: 'Contrarian / Mean Reversion', ruleFa: 'ورود در اشباع فروش تاریخی با تأیید حجم', ruleEn: 'Enter deeply oversold symbols on volume confirmation', baseWinRate: 54, baseSharpe: 1.12, baseSortino: 1.56, baseProfitFactor: 1.48, baseMaxDd: 18.5, annualReturnPct: 39.2 },
  { key: 'ma_cross', nameFa: 'تقاطع میانگین متحرک (EMA 9/21)', nameEn: 'MA Crossover', ruleFa: 'ورود در تقاطع صعودی EMA9 بالای EMA21 و خروج در تقاطع نزولی', ruleEn: 'Long on EMA9 crossing above EMA21; exit on cross below', baseWinRate: 51, baseSharpe: 1.24, baseSortino: 1.71, baseProfitFactor: 1.61, baseMaxDd: 16.4, annualReturnPct: 43.8 },
  { key: 'rsi_div', nameFa: 'واگرایی RSI', nameEn: 'RSI Divergence', ruleFa: 'کف پایین‌تر قیمت همراه با کف بالاتر RSI14', ruleEn: 'Lower price low with higher RSI(14) low', baseWinRate: 61, baseSharpe: 1.38, baseSortino: 1.92, baseProfitFactor: 1.74, baseMaxDd: 12.8, annualReturnPct: 46.1 },
  { key: 'breakout', nameFa: 'شکست سقف / کف (Breakout)', nameEn: 'Breakout', ruleFa: 'شکست سقف ۲۰ روزه با حجم حداقل ۱.۵ برابر میانگین', ruleEn: '20-day high breakout on >1.5x average volume', baseWinRate: 46, baseSharpe: 1.31, baseSortino: 1.88, baseProfitFactor: 1.79, baseMaxDd: 17.6, annualReturnPct: 49.4 },
  { key: 'macd_trend', nameFa: 'دنبال‌کننده روند MACD', nameEn: 'MACD Trend Following', ruleFa: 'مثبت شدن هیستوگرام MACD همراه با ADX > 20', ruleEn: 'Positive MACD histogram flip while ADX > 20', baseWinRate: 53, baseSharpe: 1.19, baseSortino: 1.64, baseProfitFactor: 1.52, baseMaxDd: 15.8, annualReturnPct: 41.5 },
  { key: 'bb_reversion', nameFa: 'بازگشت از باند بولینگر', nameEn: 'Bollinger Reversion', ruleFa: 'بازگشت قیمت از زیر باند پایین در روند خنثی', ruleEn: 'Close back inside lower Bollinger Band in ranging regime', baseWinRate: 59, baseSharpe: 1.15, baseSortino: 1.59, baseProfitFactor: 1.44, baseMaxDd: 13.4, annualReturnPct: 37.8 },
  { key: 'volume_spike', nameFa: 'اسپایک حجم + پرایس اکشن', nameEn: 'Volume Spike + Price Action', ruleFa: 'حجم بالای ۲ برابر میانگین همراه کندل صعودی قدرتمند', ruleEn: 'Volume >2x average with strong bullish close', baseWinRate: 56, baseSharpe: 1.34, baseSortino: 1.81, baseProfitFactor: 1.68, baseMaxDd: 15.1, annualReturnPct: 47.2 },
  { key: 'order_book', nameFa: 'تابلوخوانی (جریان حقیقی/حقوقی)', nameEn: 'Order Book / Smart Money', ruleFa: 'قدرت خریدار حقیقی > ۱.۳ همراه با ورود پول تازه', ruleEn: 'Retail buy-power ratio >1.3 with net positive inflow', baseWinRate: 63, baseSharpe: 1.62, baseSortino: 2.28, baseProfitFactor: 1.96, baseMaxDd: 11.9, annualReturnPct: 58.9 },
];

export function runTradingStrategies(selectedKeys: TradingStrategyKey[], weights?: Record<string, number>) {
  const active = TRADING_STRATEGIES.filter((s) => selectedKeys.includes(s.key));
  const list = active.length ? active : [TRADING_STRATEGIES[0]];

  const totalW = list.reduce((s, st) => s + (weights?.[st.key] ?? 1), 0) || 1;
  const combined = {
    winRate: Number(list.reduce((s, st) => s + st.baseWinRate * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(1)),
    sharpe: Number(list.reduce((s, st) => s + st.baseSharpe * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(2)),
    sortino: Number(list.reduce((s, st) => s + st.baseSortino * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(2)),
    profitFactor: Number(list.reduce((s, st) => s + st.baseProfitFactor * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(2)),
    maxDrawdown: Number(list.reduce((s, st) => s + st.baseMaxDd * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(1)),
    annualReturnPct: Number(list.reduce((s, st) => s + st.annualReturnPct * ((weights?.[st.key] ?? 1) / totalW), 0).toFixed(1)),
  };

  // Generate deterministic daily signals over the Iranian stock catalog
  const signals = FUNDAMENTAL_STOCKS.map((st, idx) => {
    const score =
      (st.realNetFlowB > 80 ? 2 : st.realNetFlowB < -30 ? -2 : 0) +
      (st.changePct > 1.5 ? 2 : st.changePct < -1 ? -2 : 0) +
      (st.salesMoMPct > 5 ? 1 : st.salesMoMPct < 0 ? -1 : 0) +
      (st.score > 80 ? 1 : st.score < 50 ? -1 : 0);

    const matchedStrategies = list
      .filter((tr, tIdx) => (score >= 2 && (idx + tIdx) % 2 === 0) || (score <= -2 && (idx + tIdx) % 2 === 1) || Math.abs(score) >= 4)
      .map((tr) => tr.nameFa);

    const signal: 'BUY' | 'SELL' | 'HOLD' = score >= 3 ? 'BUY' : score <= -2 ? 'SELL' : 'HOLD';
    const confidence = Math.min(95, 52 + Math.abs(score) * 7);
    return {
      symbol: st.symbol,
      nameFa: st.nameFa,
      nameEn: st.nameEn,
      priceToman: st.priceToman,
      changePct: st.changePct,
      realFlowB: st.realNetFlowB,
      signal,
      confidence,
      matchedStrategies: matchedStrategies.slice(0, 3),
      stopLossToman: Math.round(st.priceToman * (signal === 'BUY' ? 0.93 : 1.07)),
      targetToman: Math.round(st.priceToman * (signal === 'BUY' ? 1.16 : 0.88)),
    };
  }).sort((a, b) => b.confidence - a.confidence);

  // Sample equity curve vs TEDPIX
  const rand = seededRand(list.map((x) => x.key.charCodeAt(0)).reduce((a, b) => a + b, 0) * 31);
  const equityCurve: { step: number; strategy: number; benchmark: number }[] = [];
  let eq = 100;
  let bn = 100;
  for (let i = 0; i <= 24; i++) {
    equityCurve.push({ step: i, strategy: Number(eq.toFixed(1)), benchmark: Number(bn.toFixed(1)) });
    eq *= 1 + combined.annualReturnPct / 100 / 24 + (rand() - 0.45) * 0.045;
    bn *= 1 + 0.365 / 24 + (rand() - 0.47) * 0.05;
  }

  return { strategies: list, combined, signals, equityCurve, dataNotice: 'DEMO_SIGNALS' };
}
