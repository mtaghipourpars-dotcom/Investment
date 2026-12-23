import type { RiskLevel, RiskProfileKey } from './types';

export interface RiskQuestion {
  id: string;
  axis: 'tolerance' | 'capacity' | 'experience' | 'knowledge' | 'behavioral';
  axisFa: string;
  axisEn: string;
  qFa: string;
  qEn: string;
  options: { value: number; labelFa: string; labelEn: string }[];
}

export const RISK_QUESTIONS: RiskQuestion[] = [
  {
    id: 'q1', axis: 'tolerance', axisFa: 'تحمل ریسک', axisEn: 'Risk Tolerance',
    qFa: 'اگر ارزش پرتفوی شما در دو هفته ۶٪ افت کند، واکنش شما چیست؟',
    qEn: 'If your portfolio drops 6% in two weeks, what do you do?',
    options: [
      { value: 1, labelFa: 'فوراً همه را می‌فروشم تا بیشتر ضرر نکنم', labelEn: 'Sell everything immediately' },
      { value: 2, labelFa: 'بخشی از دارایی‌های پرریسک را کاهش می‌دهم', labelEn: 'Reduce risky holdings partially' },
      { value: 3, labelFa: 'نگه‌داری می‌کنم و منتظر بازیابی می‌مانم', labelEn: 'Hold and wait for recovery' },
      { value: 4, labelFa: 'فرصت خرید می‌دانم و بیشتر می‌خرم', labelEn: 'See an opportunity and buy more' },
    ],
  },
  {
    id: 'q2', axis: 'tolerance', axisFa: 'تحمل ریسک', axisEn: 'Risk Tolerance',
    qFa: 'حداکثر افت موقت سالانه که با آن احساس آرامش دارید چقدر است؟',
    qEn: 'What maximum temporary annual drawdown can you tolerate?',
    options: [
      { value: 1, labelFa: 'کمتر از ۵٪', labelEn: 'Less than 5%' },
      { value: 2, labelFa: 'بین ۵٪ تا ۱۵٪', labelEn: '5% to 15%' },
      { value: 3, labelFa: 'بین ۱۵٪ تا ۲۵٪', labelEn: '15% to 25%' },
      { value: 4, labelFa: 'بیش از ۲۵٪ برای بازده بالاتر', labelEn: 'Over 25% for higher returns' },
    ],
  },
  {
    id: 'q3', axis: 'capacity', axisFa: 'ظرفیت ریسک', axisEn: 'Risk Capacity',
    qFa: 'افق زمانی سرمایه‌گذاری شما چقدر است؟',
    qEn: 'What is your investment time horizon?',
    options: [
      { value: 1, labelFa: 'کمتر از ۱ سال', labelEn: 'Under 1 year' },
      { value: 2, labelFa: '۱ تا ۳ سال', labelEn: '1 to 3 years' },
      { value: 3, labelFa: '۳ تا ۵ سال', labelEn: '3 to 5 years' },
      { value: 4, labelFa: 'بیش از ۵ سال', labelEn: 'More than 5 years' },
    ],
  },
  {
    id: 'q4', axis: 'capacity', axisFa: 'ظرفیت ریسک', axisEn: 'Risk Capacity',
    qFa: 'وضعیت صندوق اضطراری و درآمد ماهانه شما چگونه است؟',
    qEn: 'How strong is your emergency fund and income stability?',
    options: [
      { value: 1, labelFa: 'صندوق اضطراری ندارم یا درآمد نامنظم است', labelEn: 'No emergency fund / irregular income' },
      { value: 2, labelFa: '۱ تا ۳ ماه هزینه ذخیره دارم', labelEn: '1–3 months of expenses saved' },
      { value: 3, labelFa: '۳ تا ۶ ماه هزینه ذخیره و درآمد پایدار', labelEn: '3–6 months saved & stable income' },
      { value: 4, labelFa: 'بیش از ۶ ماه ذخیره و جریان نقد مازاد', labelEn: '6+ months saved & surplus cashflow' },
    ],
  },
  {
    id: 'q5', axis: 'experience', axisFa: 'تجربه سرمایه‌گذاری', axisEn: 'Experience',
    qFa: 'چقدر سابقه فعالیت در بورس، طلا، ارز یا کریپتو دارید؟',
    qEn: 'How much experience do you have in stocks, gold, FX, or crypto?',
    options: [
      { value: 1, labelFa: 'تازه شروع کرده‌ام', labelEn: 'Just getting started' },
      { value: 2, labelFa: 'کمتر از ۱ سال', labelEn: 'Less than 1 year' },
      { value: 3, labelFa: '۱ تا ۳ سال', labelEn: '1 to 3 years' },
      { value: 4, labelFa: 'بیش از ۳ سال تجربه فعال', labelEn: 'Over 3 years active' },
    ],
  },
  {
    id: 'q6', axis: 'experience', axisFa: 'تجربه سرمایه‌گذاری', axisEn: 'Experience',
    qFa: 'در چرخه نزولی قبلی بازار چگونه عمل کردید؟',
    qEn: 'How did you act during the last market downturn?',
    options: [
      { value: 1, labelFa: 'تجربه نداشتم یا از بازار خارج شدم', labelEn: 'No experience / exited the market' },
      { value: 2, labelFa: 'به دارایی کم‌ریسک (سپرده/درآمد ثابت) رفتم', labelEn: 'Moved to fixed income / cash' },
      { value: 3, labelFa: 'پرتفوی را حفظ و بازتوازن کردم', labelEn: 'Held and rebalanced' },
      { value: 4, labelFa: 'به‌صورت پله‌ای دارایی اضافه کردم', labelEn: 'Added gradually (DCA)' },
    ],
  },
  {
    id: 'q7', axis: 'knowledge', axisFa: 'دانش مالی', axisEn: 'Financial Knowledge',
    qFa: 'آشنایی شما با نسبت P/E، نرخ بهره و تنوع‌بخشی چقدر است؟',
    qEn: 'How familiar are you with P/E, interest rates, and diversification?',
    options: [
      { value: 1, labelFa: 'مبتدی', labelEn: 'Beginner' },
      { value: 2, labelFa: 'مفاهیم پایه را می‌دانم', labelEn: 'Know basic concepts' },
      { value: 3, labelFa: 'متوسط — می‌توانم گزارش‌ها را بخوانم', labelEn: 'Intermediate — read reports' },
      { value: 4, labelFa: 'پیشرفته — تحلیل بنیادی و تکنیکال مسلط', labelEn: 'Advanced — fluent in analysis' },
    ],
  },
  {
    id: 'q8', axis: 'knowledge', axisFa: 'دانش مالی', axisEn: 'Financial Knowledge',
    qFa: 'اگر تورم ۴۰٪ و بازده سپرده بانکی ۲۲٪ باشد، بازده واقعی شما چیست؟',
    qEn: 'With 40% inflation and 22% deposit yield, your real return is:',
    options: [
      { value: 1, labelFa: 'مثبت ۲۲٪', labelEn: 'Positive 22%' },
      { value: 2, labelFa: 'نزدیک صفر', labelEn: 'Close to zero' },
      { value: 3, labelFa: 'منفی است (قدرت خرید کاهش می‌یابد)', labelEn: 'Negative (purchasing power drops)' },
      { value: 4, labelFa: 'حدود منفی ۱۲.۹٪ طبق رابطه فیشر', labelEn: 'Approx −12.9% via Fisher equation' },
    ],
  },
  {
    id: 'q9', axis: 'behavioral', axisFa: 'رفتار سرمایه‌گذاری', axisEn: 'Behavioral',
    qFa: 'چند بار در هفته عملکرد پرتفوی خود را بررسی می‌کنید؟',
    qEn: 'How often do you check your portfolio performance?',
    options: [
      { value: 1, labelFa: 'روزی چند بار با استرس', labelEn: 'Multiple times daily with stress' },
      { value: 2, labelFa: 'روزانه', labelEn: 'Daily' },
      { value: 3, labelFa: 'هفتگی یا ماهانه', labelEn: 'Weekly or monthly' },
      { value: 4, labelFa: 'طبق برنامه بازتوازن (فصلی)', labelEn: 'Per quarterly rebalance schedule' },
    ],
  },
  {
    id: 'q10', axis: 'behavioral', axisFa: 'رفتار سرمایه‌گذاری', axisEn: 'Behavioral',
    qFa: 'کدام سناریو را ترجیح می‌دهید؟',
    qEn: 'Which return scenario do you prefer?',
    options: [
      { value: 1, labelFa: 'بازده مطمئن ۲۸٪ با نوسان حداقل', labelEn: 'Steady 28% with minimal swings' },
      { value: 2, labelFa: 'بین ۲۰٪ تا ۴۰٪', labelEn: 'Range of 20% to 40%' },
      { value: 3, labelFa: 'بین ۵٪ تا ۶۵٪', labelEn: 'Range of 5% to 65%' },
      { value: 4, labelFa: 'بین −۱۵٪ تا ۹۵٪ برای رشد بلندمدت', labelEn: 'Range of −15% to 95% for long-term growth' },
    ],
  },
];

export const RISK_PROFILES: Record<
  RiskProfileKey,
  {
    key: RiskProfileKey;
    labelFa: string;
    labelEn: string;
    riskFa: string;
    riskEn: string;
    lowRiskPct: number;
    highRiskPct: number;
    color: string;
    maxAssetRisk: RiskLevel;
    summaryFa: string;
    summaryEn: string;
  }
> = {
  conservative: {
    key: 'conservative', labelFa: 'محافظه‌کار', labelEn: 'Conservative', riskFa: 'کم', riskEn: 'Low',
    lowRiskPct: 80, highRiskPct: 20, color: '#14b8a6', maxAssetRisk: 'low',
    summaryFa: 'تمرکز بر حفظ سرمایه، نقدشوندگی بالا و ابزارهای کم‌نوسان (اخزا، صندوق درآمد ثابت، سپرده و بخش محدودی طلا).',
    summaryEn: 'Focus on capital preservation, high liquidity, and low-volatility assets (Akhza, fixed-income funds, CDs, small gold hedge).',
  },
  moderate_conservative: {
    key: 'moderate_conservative', labelFa: 'متعادل-محافظه‌کار', labelEn: 'Moderate Conservative', riskFa: 'متوسط-کم', riskEn: 'Low-Medium',
    lowRiskPct: 60, highRiskPct: 40, color: '#3b82f6', maxAssetRisk: 'medium',
    summaryFa: 'ترکیب متعادل ابزارهای درآمد ثابت با طلا، ارز و سهم محدودی از صندوق‌های سهامی.',
    summaryEn: 'Balanced mix of fixed income with gold, FX hedges, and modest equity ETF exposure.',
  },
  moderate_aggressive: {
    key: 'moderate_aggressive', labelFa: 'متعادل-جسور', labelEn: 'Moderate Aggressive', riskFa: 'متوسط-زیاد', riskEn: 'Medium-High',
    lowRiskPct: 40, highRiskPct: 60, color: '#f59e0b', maxAssetRisk: 'high',
    summaryFa: 'اولویت رشد سرمایه بالاتر از تورم با تنوع بین بورس، طلا، صندوق‌های ETF و بخش دفاعی.',
    summaryEn: 'Growth above inflation via diversified equities, gold, ETFs, and a defensive cushion.',
  },
  aggressive: {
    key: 'aggressive', labelFa: 'جسور', labelEn: 'Aggressive', riskFa: 'زیاد', riskEn: 'High',
    lowRiskPct: 20, highRiskPct: 80, color: '#f23645', maxAssetRisk: 'high',
    summaryFa: 'حداکثر پتانسیل رشد بلندمدت در بازارهای سهامی و پرنوسان با پذیرش افت‌های مقطعی.',
    summaryEn: 'Maximum long-term growth across equities and volatile assets with higher drawdown tolerance.',
  },
};

export function scoreRiskAssessment(answers: Record<string, number>) {
  const axisScores: Record<string, number> = { tolerance: 0, capacity: 0, experience: 0, knowledge: 0, behavioral: 0 };
  let total = 0;
  for (const q of RISK_QUESTIONS) {
    const val = Math.max(1, Math.min(4, Number(answers[q.id] || 1)));
    total += val;
    axisScores[q.axis] += val;
  }
  const profile: RiskProfileKey =
    total <= 14 ? 'conservative' : total <= 22 ? 'moderate_conservative' : total <= 30 ? 'moderate_aggressive' : 'aggressive';
  return { score: total, profile, axisScores, info: RISK_PROFILES[profile] };
}

export function isAssetCompatible(assetRisk: RiskLevel, profileKey?: RiskProfileKey | null): boolean {
  if (!profileKey) return true;
  if (profileKey === 'conservative') return assetRisk === 'low';
  if (profileKey === 'moderate_conservative') return assetRisk !== 'high';
  return true;
}
