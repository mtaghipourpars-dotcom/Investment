export interface FinancialPeriod {
  period: string;
  revenueB: number;
  netProfitB: number;
  assetsB: number;
  debtB: number;
  equityB: number;
  operatingCashB: number;
}

export interface FundamentalStock {
  symbol: string;
  nameFa: string;
  nameEn: string;
  sectorFa: string;
  sectorEn: string;
  priceToman: number;
  changePct: number;
  marketCapT: number; // Trillion Toman
  pe: number;
  industryPe: number;
  pb: number;
  ps: number;
  evEbitda: number;
  eps: number;
  netMarginPct: number;
  roePct: number;
  roaPct: number;
  salesMoMPct: number;
  salesYoYPct: number;
  profitGrowthPct: number;
  dps: number;
  divYieldPct: number;
  currentRatio: number;
  debtToAssets: number;
  realNetFlowB: number; // Billion Toman (daily net real-person inflow/outflow)
  score: number; // 0..100
  fairValueToman: number;
  dcfValueToman: number;
  codalAlerts: { date: string; titleFa: string; titleEn: string; severity: 'info' | 'high' }[];
  statements: FinancialPeriod[];
}

export const FUNDAMENTAL_STOCKS: FundamentalStock[] = [
  {
    symbol: 'فولاد', nameFa: 'فولاد مبارکه اصفهان', nameEn: 'Mobarakeh Steel',
    sectorFa: 'فلزات اساسی', sectorEn: 'Basic Metals',
    priceToman: 512, changePct: 2.4, marketCapT: 486, pe: 6.4, industryPe: 7.2, pb: 1.85, ps: 1.62, evEbitda: 4.9,
    eps: 80, netMarginPct: 26.8, roePct: 29.4, roaPct: 18.2, salesMoMPct: 8.4, salesYoYPct: 34.6, profitGrowthPct: 21.5,
    dps: 45, divYieldPct: 8.8, currentRatio: 1.72, debtToAssets: 0.36, realNetFlowB: 142.5, score: 86,
    fairValueToman: 615, dcfValueToman: 642,
    codalAlerts: [
      { date: '1405/09/25', titleFa: 'گزارش فعالیت ماهانه آذر — رشد ۸.۴٪ فروش', titleEn: 'Monthly sales report — +8.4% MoM', severity: 'high' },
      { date: '1405/09/12', titleFa: 'برنامه افزایش سرمایه از محل سود انباشته', titleEn: 'Capital increase proposal from retained earnings', severity: 'info' },
    ],
    statements: [
      { period: '1402', revenueB: 238000, netProfitB: 66200, assetsB: 312000, debtB: 118000, equityB: 194000, operatingCashB: 54100 },
      { period: '1403', revenueB: 289000, netProfitB: 79400, assetsB: 376000, debtB: 138000, equityB: 238000, operatingCashB: 67800 },
      { period: 'TTM', revenueB: 346000, netProfitB: 92700, assetsB: 432000, debtB: 155000, equityB: 277000, operatingCashB: 79200 },
    ],
  },
  {
    symbol: 'فملی', nameFa: 'ملی صنایع مس ایران', nameEn: 'NICICO Copper',
    sectorFa: 'فلزات اساسی', sectorEn: 'Basic Metals',
    priceToman: 685, changePct: 1.9, marketCapT: 616, pe: 7.1, industryPe: 7.2, pb: 2.34, ps: 2.15, evEbitda: 5.4,
    eps: 96, netMarginPct: 33.4, roePct: 34.1, roaPct: 22.8, salesMoMPct: 11.2, salesYoYPct: 41.2, profitGrowthPct: 28.4,
    dps: 58, divYieldPct: 8.5, currentRatio: 2.15, debtToAssets: 0.28, realNetFlowB: 198.2, score: 91,
    fairValueToman: 810, dcfValueToman: 845,
    codalAlerts: [
      { date: '1405/09/26', titleFa: 'رکورد تولید کاتد مس در ۹ ماهه نخست سال', titleEn: 'Record copper cathode output in 9M', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 148000, netProfitB: 49500, assetsB: 215000, debtB: 62000, equityB: 153000, operatingCashB: 44800 },
      { period: '1403', revenueB: 189000, netProfitB: 64100, assetsB: 268000, debtB: 76000, equityB: 192000, operatingCashB: 58300 },
      { period: 'TTM', revenueB: 242000, netProfitB: 80800, assetsB: 325000, debtB: 91000, equityB: 234000, operatingCashB: 71900 },
    ],
  },
  {
    symbol: 'شپنا', nameFa: 'پالایش نفت اصفهان', nameEn: 'Isfahan Refinery',
    sectorFa: 'پالایشگاهی', sectorEn: 'Refining',
    priceToman: 448, changePct: -1.1, marketCapT: 268, pe: 5.2, industryPe: 5.8, pb: 1.48, ps: 0.72, evEbitda: 3.9,
    eps: 86, netMarginPct: 9.8, roePct: 28.6, roaPct: 16.4, salesMoMPct: -2.1, salesYoYPct: 18.5, profitGrowthPct: 14.2,
    dps: 32, divYieldPct: 7.1, currentRatio: 1.42, debtToAssets: 0.44, realNetFlowB: -46.8, score: 74,
    fairValueToman: 525, dcfValueToman: 540,
    codalAlerts: [
      { date: '1405/09/18', titleFa: 'ابلاغ نرخ تسعیر جدید فرآورده‌ها', titleEn: 'Updated product FX pricing directive', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 312000, netProfitB: 28400, assetsB: 198000, debtB: 92000, equityB: 106000, operatingCashB: 24100 },
      { period: '1403', revenueB: 356000, netProfitB: 34200, assetsB: 234000, debtB: 104000, equityB: 130000, operatingCashB: 29800 },
      { period: 'TTM', revenueB: 398000, netProfitB: 39000, assetsB: 268000, debtB: 118000, equityB: 150000, operatingCashB: 34200 },
    ],
  },
  {
    symbol: 'شبندر', nameFa: 'پالایش نفت بندرعباس', nameEn: 'Bandar Abbas Refinery',
    sectorFa: 'پالایشگاهی', sectorEn: 'Refining',
    priceToman: 690, changePct: -0.6, marketCapT: 214, pe: 5.6, industryPe: 5.8, pb: 1.62, ps: 0.68, evEbitda: 4.1,
    eps: 123, netMarginPct: 8.6, roePct: 26.2, roaPct: 14.9, salesMoMPct: 1.5, salesYoYPct: 22.1, profitGrowthPct: 16.8,
    dps: 48, divYieldPct: 7.0, currentRatio: 1.38, debtToAssets: 0.46, realNetFlowB: -18.4, score: 72,
    fairValueToman: 790, dcfValueToman: 810,
    codalAlerts: [
      { date: '1405/09/15', titleFa: 'گزارش پیشرفت طرح ارتقای کیفیت بنزین', titleEn: 'Gasoline quality upgrade progress report', severity: 'info' },
    ],
    statements: [
      { period: '1402', revenueB: 265000, netProfitB: 21200, assetsB: 175000, debtB: 84000, equityB: 91000, operatingCashB: 18400 },
      { period: '1403', revenueB: 298000, netProfitB: 25400, assetsB: 204000, debtB: 95000, equityB: 109000, operatingCashB: 22100 },
      { period: 'TTM', revenueB: 332000, netProfitB: 28600, assetsB: 228000, debtB: 105000, equityB: 123000, operatingCashB: 25900 },
    ],
  },
  {
    symbol: 'فارس', nameFa: 'صنایع پتروشیمی خلیج فارس', nameEn: 'Persian Gulf Petrochem',
    sectorFa: 'پتروشیمی', sectorEn: 'Petrochemicals',
    priceToman: 1240, changePct: 1.4, marketCapT: 845, pe: 8.4, industryPe: 8.1, pb: 2.9, ps: 2.4, evEbitda: 6.2,
    eps: 147, netMarginPct: 24.5, roePct: 31.2, roaPct: 15.8, salesMoMPct: 6.2, salesYoYPct: 38.4, profitGrowthPct: 24.1,
    dps: 95, divYieldPct: 7.7, currentRatio: 1.54, debtToAssets: 0.49, realNetFlowB: 88.6, score: 83,
    fairValueToman: 1420, dcfValueToman: 1465,
    codalAlerts: [
      { date: '1405/09/24', titleFa: 'آگهی زمان‌بندی پرداخت سود سهام سال مالی', titleEn: 'Dividend payout schedule published', severity: 'info' },
    ],
    statements: [
      { period: '1402', revenueB: 412000, netProfitB: 96400, assetsB: 620000, debtB: 312000, equityB: 308000, operatingCashB: 82500 },
      { period: '1403', revenueB: 498000, netProfitB: 118000, assetsB: 745000, debtB: 368000, equityB: 377000, operatingCashB: 101200 },
      { period: 'TTM', revenueB: 572000, netProfitB: 140100, assetsB: 862000, debtB: 422000, equityB: 440000, operatingCashB: 122400 },
    ],
  },
  {
    symbol: 'وبملت', nameFa: 'بانک ملت', nameEn: 'Bank Mellat',
    sectorFa: 'بانکداری', sectorEn: 'Banking',
    priceToman: 294, changePct: 3.1, marketCapT: 392, pe: 4.8, industryPe: 5.5, pb: 1.35, ps: 1.4, evEbitda: 4.2,
    eps: 61, netMarginPct: 22.1, roePct: 28.4, roaPct: 3.1, salesMoMPct: 4.8, salesYoYPct: 44.2, profitGrowthPct: 36.5,
    dps: 22, divYieldPct: 7.5, currentRatio: 1.18, debtToAssets: 0.89, realNetFlowB: 215.4, score: 82,
    fairValueToman: 358, dcfValueToman: 372,
    codalAlerts: [
      { date: '1405/09/27', titleFa: 'ترازنامه ماهانه — رشد ۴۴٪ درآمد تسهیلات', titleEn: 'Monthly balance sheet — +44% lending revenue', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 192000, netProfitB: 41000, assetsB: 1580000, debtB: 1410000, equityB: 170000, operatingCashB: 38200 },
      { period: '1403', revenueB: 254000, netProfitB: 56200, assetsB: 1980000, debtB: 1765000, equityB: 215000, operatingCashB: 49500 },
      { period: 'TTM', revenueB: 318000, netProfitB: 70200, assetsB: 2340000, debtB: 2082000, equityB: 258000, operatingCashB: 62800 },
    ],
  },
  {
    symbol: 'وتجارت', nameFa: 'بانک تجارت', nameEn: 'Tejarat Bank',
    sectorFa: 'بانکداری', sectorEn: 'Banking',
    priceToman: 186, changePct: 1.2, marketCapT: 212, pe: 5.9, industryPe: 5.5, pb: 1.18, ps: 1.12, evEbitda: 5.1,
    eps: 31, netMarginPct: 16.4, roePct: 19.8, roaPct: 2.2, salesMoMPct: 3.1, salesYoYPct: 29.8, profitGrowthPct: 19.4,
    dps: 12, divYieldPct: 6.5, currentRatio: 1.12, debtToAssets: 0.9, realNetFlowB: 64.2, score: 68,
    fairValueToman: 214, dcfValueToman: 222,
    codalAlerts: [
      { date: '1405/09/20', titleFa: 'گزارش تسعیر دارایی‌های ارزی دوره ۹ ماهه', titleEn: '9M FX asset revaluation notice', severity: 'info' },
    ],
    statements: [
      { period: '1402', revenueB: 124000, netProfitB: 19800, assetsB: 1120000, debtB: 1015000, equityB: 105000, operatingCashB: 16400 },
      { period: '1403', revenueB: 158000, netProfitB: 26100, assetsB: 1360000, debtB: 1230000, equityB: 130000, operatingCashB: 21800 },
      { period: 'TTM', revenueB: 191000, netProfitB: 31300, assetsB: 1580000, debtB: 1422000, equityB: 158000, operatingCashB: 27100 },
    ],
  },
  {
    symbol: 'خودرو', nameFa: 'ایران خودرو', nameEn: 'Iran Khodro',
    sectorFa: 'خودرو', sectorEn: 'Automotive',
    priceToman: 242, changePct: -2.4, marketCapT: 145, pe: 0, industryPe: 11.4, pb: 2.4, ps: 0.45, evEbitda: 14.2,
    eps: -18, netMarginPct: -6.2, roePct: -11.4, roaPct: -3.5, salesMoMPct: -4.2, salesYoYPct: 14.1, profitGrowthPct: -8.5,
    dps: 0, divYieldPct: 0, currentRatio: 0.88, debtToAssets: 0.78, realNetFlowB: -124.6, score: 42,
    fairValueToman: 210, dcfValueToman: 205,
    codalAlerts: [
      { date: '1405/09/22', titleFa: 'تجدید ارزیابی دارایی‌ها در دست بررسی کارشناس', titleEn: 'Asset revaluation under appraisal', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 210000, netProfitB: -18200, assetsB: 320000, debtB: 254000, equityB: 66000, operatingCashB: -9400 },
      { period: '1403', revenueB: 242000, netProfitB: -15800, assetsB: 365000, debtB: 288000, equityB: 77000, operatingCashB: -6800 },
      { period: 'TTM', revenueB: 268000, netProfitB: -16600, assetsB: 398000, debtB: 310000, equityB: 88000, operatingCashB: -5200 },
    ],
  },
  {
    symbol: 'خساپا', nameFa: 'سایپا', nameEn: 'SAIPA',
    sectorFa: 'خودرو', sectorEn: 'Automotive',
    priceToman: 178, changePct: -1.8, marketCapT: 98, pe: 0, industryPe: 11.4, pb: 2.1, ps: 0.38, evEbitda: 15.8,
    eps: -14, netMarginPct: -7.1, roePct: -13.2, roaPct: -4.1, salesMoMPct: -2.9, salesYoYPct: 11.4, profitGrowthPct: -12.0,
    dps: 0, divYieldPct: 0, currentRatio: 0.82, debtToAssets: 0.82, realNetFlowB: -82.3, score: 38,
    fairValueToman: 155, dcfValueToman: 148,
    codalAlerts: [
      { date: '1405/09/19', titleFa: 'اطلاعیه شفاف‌سازی وضعیت زیان انباشته', titleEn: 'Accumulated loss disclosure notice', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 162000, netProfitB: -14100, assetsB: 248000, debtB: 204000, equityB: 44000, operatingCashB: -7800 },
      { period: '1403', revenueB: 184000, netProfitB: -13200, assetsB: 278000, debtB: 229000, equityB: 49000, operatingCashB: -6200 },
      { period: 'TTM', revenueB: 204000, netProfitB: -14500, assetsB: 302000, debtB: 248000, equityB: 54000, operatingCashB: -5900 },
    ],
  },
  {
    symbol: 'شستا', nameFa: 'سرمایه‌گذاری تأمین اجتماعی', nameEn: 'SHASTA Holding',
    sectorFa: 'چندرشته‌ای', sectorEn: 'Conglomerate',
    priceToman: 162, changePct: 0.8, marketCapT: 325, pe: 7.4, industryPe: 7.6, pb: 1.42, ps: 1.15, evEbitda: 5.9,
    eps: 22, netMarginPct: 18.4, roePct: 21.6, roaPct: 12.1, salesMoMPct: 3.6, salesYoYPct: 26.2, profitGrowthPct: 17.8,
    dps: 14, divYieldPct: 8.6, currentRatio: 1.65, debtToAssets: 0.34, realNetFlowB: 41.2, score: 77,
    fairValueToman: 194, dcfValueToman: 201,
    codalAlerts: [
      { date: '1405/09/21', titleFa: 'صورت وضعیت پرتفوی بورسی آذرماه', titleEn: 'Monthly portfolio valuation update', severity: 'info' },
    ],
    statements: [
      { period: '1402', revenueB: 198000, netProfitB: 35200, assetsB: 382000, debtB: 132000, equityB: 250000, operatingCashB: 31400 },
      { period: '1403', revenueB: 234000, netProfitB: 42100, assetsB: 446000, debtB: 152000, equityB: 294000, operatingCashB: 37800 },
      { period: 'TTM', revenueB: 274000, netProfitB: 50400, assetsB: 512000, debtB: 174000, equityB: 338000, operatingCashB: 44100 },
    ],
  },
  {
    symbol: 'وغدیر', nameFa: 'سرمایه‌گذاری غدیر', nameEn: 'Ghadir Holding',
    sectorFa: 'چندرشته‌ای', sectorEn: 'Conglomerate',
    priceToman: 1880, changePct: 1.5, marketCapT: 294, pe: 6.8, industryPe: 7.6, pb: 1.54, ps: 1.38, evEbitda: 5.2,
    eps: 276, netMarginPct: 24.1, roePct: 25.2, roaPct: 14.4, salesMoMPct: 5.1, salesYoYPct: 31.8, profitGrowthPct: 22.6,
    dps: 165, divYieldPct: 8.8, currentRatio: 1.84, debtToAssets: 0.31, realNetFlowB: 58.7, score: 84,
    fairValueToman: 2210, dcfValueToman: 2285,
    codalAlerts: [
      { date: '1405/09/23', titleFa: 'تحقق ۱۱۲٪ بودجه درآمد سود تقسیمی زیرمجموعه‌ها', titleEn: '112% subsidiary dividend target achieved', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 156000, netProfitB: 36800, assetsB: 312000, debtB: 98000, equityB: 214000, operatingCashB: 33200 },
      { period: '1403', revenueB: 189000, netProfitB: 44900, assetsB: 368000, debtB: 114000, equityB: 254000, operatingCashB: 40600 },
      { period: 'TTM', revenueB: 226000, netProfitB: 54400, assetsB: 422000, debtB: 131000, equityB: 291000, operatingCashB: 48900 },
    ],
  },
  {
    symbol: 'کگل', nameFa: 'معدنی و صنعتی گل‌گهر', nameEn: 'Golgohar Mining',
    sectorFa: 'معدنی', sectorEn: 'Mining',
    priceToman: 426, changePct: 2.8, marketCapT: 362, pe: 6.9, industryPe: 7.4, pb: 2.12, ps: 1.92, evEbitda: 5.1,
    eps: 62, netMarginPct: 31.2, roePct: 30.8, roaPct: 20.1, salesMoMPct: 9.6, salesYoYPct: 37.4, profitGrowthPct: 25.3,
    dps: 38, divYieldPct: 8.9, currentRatio: 2.04, debtToAssets: 0.27, realNetFlowB: 112.4, score: 88,
    fairValueToman: 515, dcfValueToman: 538,
    codalAlerts: [
      { date: '1405/09/26', titleFa: 'افزایش نرخ فروش گندله در بورس کالا', titleEn: 'Higher iron pellet settlement price on IME', severity: 'high' },
    ],
    statements: [
      { period: '1402', revenueB: 118000, netProfitB: 35600, assetsB: 182000, debtB: 51000, equityB: 131000, operatingCashB: 32400 },
      { period: '1403', revenueB: 146000, netProfitB: 44800, assetsB: 218000, debtB: 59000, equityB: 159000, operatingCashB: 41200 },
      { period: 'TTM', revenueB: 178000, netProfitB: 55600, assetsB: 258000, debtB: 69000, equityB: 189000, operatingCashB: 50400 },
    ],
  },
];

export function getStockBySymbol(symbol: string): FundamentalStock | undefined {
  const clean = decodeURIComponent(symbol).trim().toLowerCase();
  return FUNDAMENTAL_STOCKS.find(
    (s) => s.symbol.toLowerCase() === clean || s.nameEn.toLowerCase().includes(clean)
  );
}

export function getMarketOverview() {
  const sectorMap = new Map<string, { sectorFa: string; sectorEn: string; weight: number; changeSum: number; flowSum: number; count: number }>();
  for (const s of FUNDAMENTAL_STOCKS) {
    const cur = sectorMap.get(s.sectorFa) || { sectorFa: s.sectorFa, sectorEn: s.sectorEn, weight: 0, changeSum: 0, flowSum: 0, count: 0 };
    cur.weight += s.marketCapT;
    cur.changeSum += s.changePct;
    cur.flowSum += s.realNetFlowB;
    cur.count += 1;
    sectorMap.set(s.sectorFa, cur);
  }
  const sectors = Array.from(sectorMap.values()).map((x) => ({
    sectorFa: x.sectorFa,
    sectorEn: x.sectorEn,
    marketCapT: x.weight,
    changePct: Number((x.changeSum / x.count).toFixed(2)),
    weekChangePct: Number(((x.changeSum / x.count) * 2.1 + 0.6).toFixed(2)),
    realFlowB: Number(x.flowSum.toFixed(1)),
  }));

  const totalRealFlow = FUNDAMENTAL_STOCKS.reduce((a, b) => a + b.realNetFlowB, 0);
  const flowDays = [
    { day: 'شنبه', dayEn: 'Sat', realB: 312, legalB: -312 },
    { day: 'یکشنبه', dayEn: 'Sun', realB: -148, legalB: 148 },
    { day: 'دوشنبه', dayEn: 'Mon', realB: 428, legalB: -428 },
    { day: 'سه‌شنبه', dayEn: 'Tue', realB: 196, legalB: -196 },
    { day: 'چهارشنبه', dayEn: 'Wed', realB: Math.round(totalRealFlow), legalB: -Math.round(totalRealFlow) },
  ];

  const events = [
    { date: '1405/10/02', symbol: 'فملی', typeFa: 'گزارش ماهانه', typeEn: 'Monthly Report', titleFa: 'انتشار فروش ماهانه دی‌ماه روی کدال', titleEn: 'Codal monthly sales release' },
    { date: '1405/10/05', symbol: 'وبملت', typeFa: 'افزایش سرمایه', typeEn: 'Capital Increase', titleFa: 'مجمع فوق‌العاده بررسی افزایش سرمایه', titleEn: 'EGM for capital increase review' },
    { date: '1405/10/08', symbol: 'فولاد', typeFa: 'مجمع عمومی', typeEn: 'AGM', titleFa: 'گزارش هیئت‌مدیره و سیاست تقسیم سود', titleEn: 'Board report and dividend outlook' },
    { date: '1405/10/11', symbol: 'کگل', typeFa: 'تقسیم سود', typeEn: 'Dividend', titleFa: 'واریز سود نقدی سهامداران حقیقی', titleEn: 'Retail shareholder cash dividend payout' },
    { date: '1405/10/14', symbol: 'شپنا', typeFa: 'اطلاعیه کدال', typeEn: 'Codal Notice', titleFa: 'اعلام نرخ‌های جدید خوراک پالایشگاه', titleEn: 'Refinery feedstock rate announcement' },
  ];

  const pulse = {
    tedpix: 2_845_120,
    tedpixPct: 1.42,
    equalWeight: 892_410,
    equalWeightPct: 1.88,
    ifb: 27_418,
    ifbPct: 0.94,
    valueT: 14.8, // Trillion Toman
    realNetFlowB: Math.round(totalRealFlow),
    dataStatus: 'demo' as const,
  };

  const macro = [
    { id: 'cpi', labelFa: 'تورم سالانه (CPI)', labelEn: 'Annual CPI Inflation', value: '35.4%', noteFa: 'مرکز آمار (نمایشی)', noteEn: 'SCI (DEMO)' },
    { id: 'bank', labelFa: 'نرخ سود سپرده بانکی', labelEn: 'Bank Deposit Rate', value: '22.5%', noteFa: 'بانک مرکزی (نمایشی)', noteEn: 'CBI (DEMO)' },
    { id: 'ytm', labelFa: 'بازده اخزا (YTM)', labelEn: 'Akhza Yield (YTM)', value: '35.1%', noteFa: 'بازار بدهی (نمایشی)', noteEn: 'Bond Market (DEMO)' },
    { id: 'pe', labelFa: 'میانگین P/E بازار', labelEn: 'Market Avg P/E', value: '6.8x', noteFa: 'بورس تهران (نمایشی)', noteEn: 'TSE (DEMO)' },
  ];

  const bestSector = [...sectors].sort((a, b) => b.changePct - a.changePct)[0];
  const worstSector = [...sectors].sort((a, b) => a.changePct - b.changePct)[0];

  const summaryFa = `در نمای تحلیلی امروز، خالص ورود پول حقیقی ${pulse.realNetFlowB >= 0 ? 'مثبت' : 'منفی'} (${Math.abs(pulse.realNetFlowB)} میلیارد تومان) برآورد می‌شود. گروه «${bestSector.sectorFa}» با ${bestSector.changePct >= 0 ? '+' : ''}${bestSector.changePct}% پیشتاز بازدهی و گروه «${worstSector.sectorFa}» با ${worstSector.changePct}% ضعیف‌ترین عملکرد را داشته‌اند. نسبت P/E میانگین نمادهای بزرگ برابر ۶.۸ است. (داده تحلیلی بورس به‌دلیل نیاز به IP ایران در حالت DEMO نمایش داده می‌شود.)`;
  const summaryEn = `Today's market pulse shows net retail inflow of ${pulse.realNetFlowB}B Toman (DEMO). "${bestSector.sectorEn}" leads at ${bestSector.changePct >= 0 ? '+' : ''}${bestSector.changePct}% while "${worstSector.sectorEn}" lags at ${worstSector.changePct}%. Large-cap average P/E stands at 6.8x. (TSE/Codal feeds require an Iran IP and are shown in DEMO mode.)`;

  return { pulse, sectors, flowDays, macro, events, summaryFa, summaryEn, updatedAt: new Date().toISOString() };
}
