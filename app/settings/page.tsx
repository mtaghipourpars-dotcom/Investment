import { redirect } from 'next/navigation';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/dict';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const lang = getLang();
  const access = checkAccess(user, '/settings');
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize:'24px', marginBottom:'8px' }}>⛔</div>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#fff' }}>{t(lang, 'noAccess')}</div>
        </div>
      </div>
    );
  }
  const isFa = lang === 'fa';
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'settingsTitle')}</div>
      <div className="page-sub">{t(lang, 'settingsSub')}</div>
      <div className="settings-box" style={{ marginTop:'20px' }}>
        <div className="settings-head">📊 {isFa ? 'منابع داده' : 'Data Sources'}</div>
        <div className="settings-body">
          <table className="settings-table">
            <thead><tr><th>{isFa ? 'بازار' : 'Market'}</th><th>{isFa ? 'منبع' : 'Source'}</th><th>{isFa ? 'فرکانس' : 'Freq'}</th><th>{isFa ? 'نوع' : 'Type'}</th></tr></thead>
            <tbody>
              <tr><td>🥇 {isFa ? 'طلای ۱۸ عیار' : 'Gold 18K'}</td><td><code>24ayar.gold</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>💵 {isFa ? 'دلار آمریکا' : 'USD'}</td><td><code>Navasan</code></td><td>{isFa ? 'هر ۳۰ دقیقه' : '30m'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>📈 {isFa ? 'شاخص کل' : 'TSE Index'}</td><td><code>TSETMC</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'IP ایران' : 'Iran IP'}</span></td></tr>
              <tr><td>₿ {isFa ? 'بیت‌کوین' : 'Bitcoin'}</td><td><code>CoinGecko</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>💚 {isFa ? 'تتر' : 'Tether'}</td><td><code>CoinGecko</code></td><td>{isFa ? 'هر ۶۰ ثانیه' : '60s'}</td><td><span className="pill ok">{isFa ? 'زنده' : 'Live'}</span></td></tr>
              <tr><td>🚗 {isFa ? 'خودرو' : 'Car'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
              <tr><td>🏠 {isFa ? 'مسکن' : 'Housing'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
              <tr><td>💼 {isFa ? 'صندوق‌ها' : 'Funds'}</td><td><code>demo</code></td><td>{isFa ? 'روزانه' : 'Daily'}</td><td><span className="pill user">DEMO</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="settings-box">
        <div className="settings-head">🧮 {isFa ? 'فرمول‌ها' : 'Formulas'}</div>
        <div className="settings-body" style={{ lineHeight:2 }}>
          <div><b style={{ color:'#60a5fa' }}>RSI:</b> <code>100 - 100/(1 + avgGain/avgLoss)</code></div>
          <div><b style={{ color:'#60a5fa' }}>MACD:</b> <code>EMA(12) - EMA(26)</code></div>
          <div><b style={{ color:'#60a5fa' }}>Bollinger:</b> <code>SMA(20) ± 2σ</code></div>
          <div><b style={{ color:'#60a5fa' }}>Stochastic:</b> <code>(C-L14)/(H14-L14)·100</code></div>
        </div>
      </div>
    </div>
  );
}