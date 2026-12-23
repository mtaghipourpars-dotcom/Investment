import type { AssetDef } from './types';

export const ASSETS: AssetDef[] = [
  {
    id: 'gold_18k', nameFa: 'طلای ۱۸ عیار', nameEn: 'Gold 18K', symbol: 'XAU/IRT', icon: '🥇', unit: 'toman', theme: 'gold',
    category: 'metal', riskLevel: 'medium', horizon: 'medium', liquidity: 'high', minCapitalToman: 500_000,
    returns: { m1: 4.8, m3: 14.2, y1: 58.6 }, isCore: true,
    descFa: 'پوشش تورمی کلاسیک با نقدشوندگی بسیار بالا در بازار داخلی',
    descEn: 'Classic inflation hedge with high domestic liquidity',
  },
  {
    id: 'usd_irr', nameFa: 'دلار آمریکا', nameEn: 'USD / IRR', symbol: 'USD/IRR', icon: '💵', unit: 'toman', theme: 'usd',
    category: 'fx', riskLevel: 'medium', horizon: 'short', liquidity: 'high', minCapitalToman: 1_000_000,
    returns: { m1: 2.9, m3: 9.4, y1: 41.2 }, isCore: true,
    descFa: 'شاخص اصلی نرخ ارز آزاد و لنگر انتظارات تورمی',
    descEn: 'Benchmark free-market FX rate and inflation expectation anchor',
  },
  {
    id: 'tse_index', nameFa: 'شاخص کل بورس', nameEn: 'TSE Index', symbol: 'TEDPIX', icon: '📈', unit: 'index', theme: 'stock',
    category: 'equity', riskLevel: 'high', horizon: 'long', liquidity: 'medium', minCapitalToman: 500_000,
    returns: { m1: 6.1, m3: 12.8, y1: 36.5 }, isCore: true,
    descFa: 'دماسنج کل بازار سهام تهران (نیازمند IP ایران برای داده زنده)',
    descEn: 'Tehran Stock Exchange benchmark (requires Iran IP for live feed)',
  },
  {
    id: 'btc_usd', nameFa: 'بیت‌کوین', nameEn: 'Bitcoin', symbol: 'BTC/USD', icon: '₿', unit: 'usd', theme: 'btc',
    category: 'crypto', riskLevel: 'high', horizon: 'long', liquidity: 'high', minCapitalToman: 1_000_000,
    returns: { m1: 8.4, m3: 21.5, y1: 84.2 }, isCore: true,
    descFa: 'دارایی دیجیتال پرنوسان با همبستگی پایین‌تر با بورس تهران',
    descEn: 'High-volatility digital asset with lower correlation to Tehran equities',
  },
  {
    id: 'usdt_usd', nameFa: 'تتر', nameEn: 'Tether', symbol: 'USDT/USD', icon: '💚', unit: 'usd', theme: 'tether',
    category: 'crypto', riskLevel: 'low', horizon: 'short', liquidity: 'high', minCapitalToman: 500_000,
    returns: { m1: 0.1, m3: 0.2, y1: 0.4 }, isCore: true,
    descFa: 'استیبل‌کوین دلاری مناسب پارک نقدینگی دلاری ۲۴ ساعته',
    descEn: 'USD-pegged stablecoin suitable for 24/7 liquid cash management',
  },
  {
    id: 'car_median', nameFa: 'بازار خودرو داخلی', nameEn: 'Domestic Auto', symbol: 'CAR', icon: '🚗', unit: 'toman', theme: 'car',
    category: 'auto', riskLevel: 'medium', horizon: 'medium', liquidity: 'low', minCapitalToman: 400_000_000,
    returns: { m1: 3.1, m3: 8.7, y1: 32.4 }, isCore: true,
    descFa: 'شاخص میانه قیمت خودروهای پرتیراژ بازار داخل (داده نمایشی)',
    descEn: 'Median price index for domestic vehicles (demo data)',
  },
  {
    id: 'housing_tehran', nameFa: 'مسکن تهران', nameEn: 'Housing Tehran', symbol: 'HOUSING', icon: '🏠', unit: 'toman', theme: 'housing',
    category: 'real_estate', riskLevel: 'medium', horizon: 'long', liquidity: 'low', minCapitalToman: 2_500_000_000,
    returns: { m1: 2.2, m3: 7.1, y1: 29.8 }, isCore: true,
    descFa: 'متوسط قیمت هر متر مربع مسکن در تهران (داده نمایشی)',
    descEn: 'Average Tehran residential price per sqm (demo data)',
  },
  {
    id: 'fund_avg', nameFa: 'صندوق‌های درآمد ثابت', nameEn: 'Fixed-Income Funds', symbol: 'FUND', icon: '💼', unit: 'toman', theme: 'fund',
    category: 'fund', riskLevel: 'low', horizon: 'short', liquidity: 'high', minCapitalToman: 100_000,
    returns: { m1: 2.4, m3: 7.3, y1: 31.0 }, isCore: true,
    descFa: 'میانگین بازده صندوق‌های درآمد ثابت بدون ریسک بالا (داده نمایشی)',
    descEn: 'Average yield of Iranian fixed-income mutual funds (demo data)',
  },
  {
    id: 'akhza_bond', nameFa: 'اوراق بدهی / اخزا', nameEn: 'Treasury Bills (Akhza)', symbol: 'AKHZA', icon: '📜', unit: 'toman', theme: 'bond',
    category: 'fixed_income', riskLevel: 'low', horizon: 'medium', liquidity: 'high', minCapitalToman: 1_000_000,
    returns: { m1: 2.7, m3: 8.2, y1: 35.4 },
    descFa: 'اسناد خزانه اسلامی با بازده تا سررسید مشخص و تضمین دولتی (نمایشی)',
    descEn: 'Islamic treasury bills with known yield-to-maturity (demo data)',
  },
  {
    id: 'etf_equity', nameFa: 'صندوق‌های ETF سهامی', nameEn: 'Equity ETFs', symbol: 'ETF-EQ', icon: '🧺', unit: 'toman', theme: 'etf',
    category: 'fund', riskLevel: 'high', horizon: 'long', liquidity: 'high', minCapitalToman: 500_000,
    returns: { m1: 5.4, m3: 15.6, y1: 42.1 },
    descFa: 'صندوق‌های قابل معامله سهامی و اهرمی با تنوع‌بخشی آماده (نمایشی)',
    descEn: 'Diversified Tehran equity & leveraged ETFs (demo data)',
  },
  {
    id: 'cd_bank', nameFa: 'گواهی سپرده بانکی', nameEn: 'Bank Deposit Cert.', symbol: 'CD-IR', icon: '🏦', unit: 'toman', theme: 'cd',
    category: 'fixed_income', riskLevel: 'low', horizon: 'short', liquidity: 'medium', minCapitalToman: 1_000_000,
    returns: { m1: 2.5, m3: 7.5, y1: 30.0 },
    descFa: 'گواهی سپرده با نرخ سود اسمی ثابت و ریسک حداقل (نمایشی)',
    descEn: 'Fixed-rate Iranian bank deposit certificate (demo data)',
  },
  {
    id: 'housing_regional', nameFa: 'مسکن شهرهای بزرگ', nameEn: 'Regional Housing', symbol: 'HOUSE-REG', icon: '🏘️', unit: 'toman', theme: 'regional',
    category: 'real_estate', riskLevel: 'medium', horizon: 'long', liquidity: 'low', minCapitalToman: 1_200_000_000,
    returns: { m1: 1.9, m3: 6.4, y1: 26.5 },
    descFa: 'شاخص مسکن اصفهان، مشهد، شیراز و تبریز (داده نمایشی)',
    descEn: 'Composite housing index for major regional cities (demo data)',
  },
  {
    id: 'car_imported', nameFa: 'خودروی وارداتی', nameEn: 'Imported Auto', symbol: 'CAR-IMP', icon: '🚙', unit: 'toman', theme: 'imported',
    category: 'auto', riskLevel: 'high', horizon: 'medium', liquidity: 'low', minCapitalToman: 2_500_000_000,
    returns: { m1: 4.1, m3: 11.9, y1: 46.8 },
    descFa: 'شاخص خودروهای وارداتی با حساسیت بالا به دلار و تعرفه (نمایشی)',
    descEn: 'Imported auto index highly sensitive to FX and tariffs (demo data)',
  },
];

export const THEME_COLORS: Record<string,string> = {
  gold: '#f5c542',
  usd: '#089981',
  stock: '#2962ff',
  btc: '#f7931a',
  tether: '#26a17b',
  car: '#a855f7',
  housing: '#06b6d4',
  fund: '#ec4899',
  bond: '#14b8a6',
  etf: '#3b82f6',
  cd: '#6366f1',
  regional: '#0ea5e9',
  imported: '#e879f9',
};

export function getAsset(id: string) {
  return ASSETS.find((a) => a.id === id);
}