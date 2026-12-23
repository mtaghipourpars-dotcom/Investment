export interface CareerLevel {
  level: number;
  minXp: number;
  nameFa: string;
  nameEn: string;
  icon: string;
}

export interface CareerQuest {
  id: string;
  xp: number;
  badge?: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  href: string;
}

export interface CareerLesson {
  id: string;
  minLevel: number;
  xp: number;
  titleFa: string;
  titleEn: string;
  contentFa: string;
  contentEn: string;
}

export const CAREER_LEVELS: CareerLevel[] = [
  { level: 1, minXp: 0, nameFa: 'مبتدی', nameEn: 'Beginner', icon: '🌱' },
  { level: 2, minXp: 150, nameFa: 'کاوشگر', nameEn: 'Explorer', icon: '🧭' },
  { level: 3, minXp: 350, nameFa: 'تحلیلگر', nameEn: 'Analyst', icon: '🔍' },
  { level: 4, minXp: 600, nameFa: 'معامله‌گر', nameEn: 'Trader', icon: '⚡' },
  { level: 5, minXp: 900, nameFa: 'استراتژیست', nameEn: 'Strategist', icon: '♟️' },
  { level: 6, minXp: 1300, nameFa: 'مدیر پرتفوی', nameEn: 'Portfolio Manager', icon: '🏛️' },
  { level: 7, minXp: 1800, nameFa: 'سرمایه‌گذار حرفه‌ای', nameEn: 'Master Investor', icon: '👑' },
];

export const CAREER_QUESTS: CareerQuest[] = [
  { id: 'risk_profile', xp: 120, badge: 'سنجشگر ریسک', titleFa: 'پرسشنامه ریسک را کامل کن', titleEn: 'Complete risk assessment', descFa: 'پروفایل سرمایه‌گذاری شخصی‌ت را بساز', descEn: 'Create your personalized risk profile', href: '/risk' },
  { id: 'first_portfolio', xp: 150, badge: 'معمار پرتفوی', titleFa: 'اولین پرتفوی را بساز', titleEn: 'Create your first portfolio', descFa: 'یک تراکنش خرید در پرتفوی واقعی ثبت کن', descEn: 'Log a buy transaction in Portfolio', href: '/portfolio' },
  { id: 'first_backtest', xp: 180, badge: 'دانشمند داده', titleFa: 'اولین بک‌تست را اجرا کن', titleEn: 'Run your first backtest', descFa: 'یکی از ۷ مدل سرمایه‌گذاری را اجرا و ذخیره کن', descEn: 'Run and save an investment allocation model', href: '/models/investment' },
  { id: 'first_alert', xp: 100, badge: 'پایشگر هوشیار', titleFa: 'اولین آلرت را بساز', titleEn: 'Create your first alert', descFa: 'یک هشدار قیمتی یا تکنیکال فعال کن', descEn: 'Set a price or technical alert', href: '/alerts' },
  { id: 'first_screener', xp: 120, badge: 'شکارچی سیگنال', titleFa: 'اسکرینر تکنیکال را بررسی کن', titleEn: 'Explore the technical screener', descFa: 'فیلتر نمادها بر اساس RSI و الگوها', descEn: 'Scan symbols by RSI and candlestick patterns', href: '/technical' },
  { id: 'first_paper_trade', xp: 140, badge: 'معامله‌گر شبیه‌ساز', titleFa: 'اولین معامله مجازی (Paper Trade)', titleEn: 'Execute a paper trade', descFa: 'یک خرید یا فروش فرضی بدون ریسک انجام بده', descEn: 'Place a simulated risk-free trade', href: '/career' },
  { id: 'steady_saver', xp: 200, badge: 'انضباط مالی', titleFa: 'برنامه پس‌انداز ۳ ماهه DCA', titleEn: '3-month DCA discipline', descFa: 'یک مدل DCA در پرتفوی خود ثبت و پیگیری کن', descEn: 'Commit to a 3-month DCA plan', href: '/models/investment' },
];

export const CAREER_LESSONS: CareerLesson[] = [
  {
    id: 'l_inflation', minLevel: 1, xp: 60,
    titleFa: 'بازده واقعی در برابر تورم ایران', titleEn: 'Real Return vs. Inflation',
    contentFa: 'اگر تورم سالانه ۳۵٪ باشد، دارایی با بازده ۳۰٪ در واقع قدرت خرید شما را کاهش داده است. فرمول دقیق فیشر: (1 + بازده اسمی) / (1 + تورم) − 1.',
    contentEn: 'With 35% inflation, a 30% nominal return reduces purchasing power. Exact Fisher formula: (1 + nominal) / (1 + inflation) − 1.',
  },
  {
    id: 'l_diversify', minLevel: 1, xp: 60,
    titleFa: 'تنوع‌بخشی بین کلاس‌های دارایی', titleEn: 'Cross-Asset Diversification',
    contentFa: 'ترکیب دارایی‌های با همبستگی پایین (مثل صندوق درآمد ثابت، طلا و سهام) نوسان کل پرتفوی را بدون کاهش متناسب بازده کاهش می‌دهد.',
    contentEn: 'Combining lowly correlated assets (fixed income, gold, equities) lowers portfolio volatility without sacrificing proportional return.',
  },
  {
    id: 'l_pe', minLevel: 2, xp: 80,
    titleFa: 'خواندن P/E و مقایسه با صنعت', titleEn: 'Reading P/E vs. Industry',
    contentFa: 'نسبت P/E به‌تنهایی گویا نیست؛ همیشه آن را با میانگین صنعت، نرخ سود بدون ریسک (اخزا) و رشد EPS مقایسه کنید.',
    contentEn: 'Never evaluate P/E in isolation; compare against industry average, risk-free yield (Akhza), and EPS growth.',
  },
  {
    id: 'l_drawdown', minLevel: 3, xp: 100,
    titleFa: 'مدیریت حداکثر افت سرمایه (Max Drawdown)', titleEn: 'Managing Max Drawdown',
    contentFa: 'یک افت ۵۰٪ برای بازگشت به نقطه سر به سر نیازمند ۱۰۰٪ سود است. استفاده از حد ضرر و وزن‌دهی ریسک‌محور کلید بقا است.',
    contentEn: 'A 50% drawdown requires a 100% gain just to break even. Stop-losses and risk-based sizing protect long-term compounding.',
  },
];

export function computeLevel(xp: number): CareerLevel {
  let current = CAREER_LEVELS[0];
  for (const lvl of CAREER_LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
  }
  return current;
}

export function nextLevelInfo(xp: number) {
  const cur = computeLevel(xp);
  const next = CAREER_LEVELS.find((l) => l.level === cur.level + 1) || null;
  const pct = next
    ? Math.min(100, Math.round(((xp - cur.minXp) / Math.max(1, next.minXp - cur.minXp)) * 100))
    : 100;
  return { current: cur, next, progressPct: pct };
}
