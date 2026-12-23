import { getSessionUser, checkAccess } from '@/lib/auth';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';
import AuthRedirect from '@/components/AuthRedirect';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) return <AuthRedirect />;
  const lang = getLang();
  const access = checkAccess(user, '/settings');
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>⛔</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{t(lang, 'noAccess')}</div>
        </div>
      </div>
    );
  }
  const isFa = lang === 'fa';
  return (
    <div className="content">
      <div className="page-title">{isFa ? 'تنظیمات، منابع داده و معماری مقیاس‌پذیری' : 'Settings, Data Sources & Architecture'}</div>
      <div className="page-sub">{isFa ? 'Iranian Investment OS — فقط خواندنی و آموزشی' : 'Iranian Investment OS — Read-only & educational'}</div>

      <div className="settings-box" style={{ marginTop: '20px' }}>
        <div className="settings-head">📊 {isFa ? 'منابع داده ایران و وضعیت اتصال' : 'Iranian Data Sources & Status'}</div>
        <div className="os-table-wrap">
          <table className="settings-table">
            <thead><tr><th>{isFa ? 'بازار' : 'Market'}</th><th>{isFa ? 'منبع' : 'Source'}</th><th>{isFa ? 'فرکانس / کش' : 'Freq / TTL'}</th><th>{isFa ? 'وضعیت' : 'Mode'}</th></tr></thead>
            <tbody>
              <tr><td>🥇 {isFa ? 'طلای ۱۸ عیار' : 'Gold 18K'}</td><td><code>24ayar.gold / TGJU</code></td><td>60s</td><td><span className="pill ok">{isFa ? 'زنده + کش' : 'Live + Cache'}</span></td></tr>
              <tr><td>💵 {isFa ? 'دلار آمریکا' : 'USD'}</td><td><code>Navasan</code></td><td>60s</td><td><span className="pill ok">{isFa ? 'زنده + کش' : 'Live + Cache'}</span></td></tr>
              <tr><td>₿ {isFa ? 'بیت‌کوین / تتر' : 'BTC / USDT'}</td><td><code>CoinGecko</code></td><td>60s</td><td><span className="pill ok">{isFa ? 'زنده + کش' : 'Live + Cache'}</span></td></tr>
              <tr><td>📈 {isFa ? 'شاخص کل و سهام / کدال' : 'TSETMC / Codal'}</td><td><code>TSETMC / Codal</code></td><td>60s / Daily</td><td><span className="pill admin">{isFa ? 'نیاز به IP ایران (DEMO)' : 'Iran IP Req. (DEMO)'}</span></td></tr>
              <tr><td>📜 {isFa ? 'اخزا، ETF، سپرده، خودرو، مسکن' : 'Bonds, ETFs, CD, Auto, Housing'}</td><td><code>demo / adapter</code></td><td>Daily</td><td><span className="pill user">DEMO</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="settings-box">
        <div className="settings-head">🧮 {isFa ? 'فرمول‌های کلیدی کمی و تکنیکال' : 'Key Technical & Quant Formulas'}</div>
        <div className="settings-body" style={{ lineHeight: 2.1 }}>
          <div><b style={{ color: '#60a5fa' }}>RSI (14):</b> <code>100 - 100 / (1 + avgGain / avgLoss)</code></div>
          <div><b style={{ color: '#60a5fa' }}>MACD:</b> <code>EMA(12) - EMA(26) · Signal: EMA(9)</code></div>
          <div><b style={{ color: '#60a5fa' }}>Bollinger Bands:</b> <code>SMA(20) ± 2σ</code></div>
          <div><b style={{ color: '#60a5fa' }}>Sharpe / Sortino:</b> <code>(Rp - Rf) / σp · (Rp - Rf) / σ_downside</code></div>
          <div><b style={{ color: '#60a5fa' }}>Max Drawdown:</b> <code>max(1 - equity / peak)</code></div>
          <div><b style={{ color: '#60a5fa' }}>Fisher Real Return:</b> <code>(1 + nominal) / (1 + inflation) - 1</code></div>
        </div>
      </div>

      <div className="settings-box">
        <div className="settings-head">🏗️ {isFa ? 'الزامات مقیاس ۱٬۰۰۰ کاربر همزمان' : '1,000 Concurrent User Production Notes'}</div>
        <div className="settings-body" style={{ fontSize: '12px', lineHeight: 1.9, color: 'var(--ts)' }}>
          {isFa
            ? 'در محیط پیش‌نمایش حاضر، کش درون‌حافظه‌ای با TTL ۶۰ ثانیه و Request Coalescing فعال است. برای استقرار تولیدی با ۱٬۰۰۰ کاربر همزمان، جایگزینی لایه ذخیره با PostgreSQL/TimescaleDB + PgBouncer، Redis (نشست‌ها/قیمت داغ)، BullMQ و Worker مستقر روی VPS ایرانی (برای TSETMC/Codal) توصیه می‌شود.'
            : 'This preview runs cache-first with 60s TTL and request coalescing over an in-memory store. For 1,000+ concurrent production users, connect PostgreSQL/TimescaleDB + PgBouncer, Redis, BullMQ, and an Iran-based VPS ingestion worker for TSETMC/Codal.'}
        </div>
      </div>
    </div>
  );
}