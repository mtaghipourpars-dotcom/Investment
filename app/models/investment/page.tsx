'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { authFetch } from '@/lib/auth-client';
import { ASSETS } from '@/lib/assets';
import { INVESTMENT_MODELS, type InvestmentModelKey } from '@/lib/quant-models';
import { fmtNum } from '@/lib/format';

export default function InvestmentModelsPage() {
  const { lang } = useLang();
  const isFa = lang === 'fa';
  const [modelKey, setModelKey] = useState<InvestmentModelKey>('hybrid');
  const [capital, setCapital] = useState(200_000_000);
  const [horizon, setHorizon] = useState(24);
  const [risk, setRisk] = useState<'low' | 'medium' | 'high'>('medium');
  const [assetIds, setAssetIds] = useState<string[]>(['gold_18k', 'usd_irr', 'tse_index', 'akhza_bond', 'fund_avg', 'etf_equity']);
  const [modelName, setModelName] = useState('');
  const [result, setResult] = useState<any>(null);
  const [savedModels, setSavedModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function loadSaved() {
    const r = await authFetch('/api/models/investment');
    if (r.ok) {
      const d = await r.json();
      setSavedModels(d.models || []);
    }
  }

  async function runModel(save = false) {
    setLoading(true);
    try {
      const r = await authFetch('/api/models/investment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelKey,
          capitalToman: capital,
          horizonMonths: horizon,
          riskLevel: risk,
          assetIds,
          save,
          name: modelName || INVESTMENT_MODELS.find((m) => m.key === modelKey)?.nameFa,
        }),
      });
      const d = await r.json();
      setResult(d.result);
      if (save) {
        setModelName('');
        loadSaved();
      }
    } finally {
      setLoading(false);
    }
  }

  async function deleteSaved(id: number) {
    await authFetch('/api/models/investment?id=' + id, { method: 'DELETE' });
    loadSaved();
  }

  useEffect(() => {
    loadSaved();
    runModel(false);
  }, []);

  function toggleAsset(id: string) {
    setAssetIds((prev) => (prev.includes(id) ? (prev.length > 2 ? prev.filter((x) => x !== id) : prev) : [...prev, id]));
  }

  // SVG path builders
  const curve = result?.curve || [];
  const cMax = curve.length ? Math.max(...curve.map((p: any) => Math.max(p.model, p.benchmark))) * 1.05 : 200;
  const cMin = curve.length ? Math.min(...curve.map((p: any) => Math.min(p.model, p.benchmark))) * 0.95 : 80;
  const mkPath = (field: string) =>
    curve.length > 1
      ? 'M ' +
        curve
          .map((p: any, i: number) => `${(30 + (i / (curve.length - 1)) * 540).toFixed(1)},${(190 - ((p[field] - cMin) / (cMax - cMin || 1)) * 165).toFixed(1)}`)
          .join(' L ')
      : '';

  const mc = result?.monteCarlo || [];
  const mcMax = mc.length ? Math.max(...mc.map((x: any) => x.p90)) * 1.05 : capital * 2;
  const mcMin = mc.length ? Math.min(...mc.map((x: any) => x.p10)) * 0.95 : capital * 0.8;
  const mcPath = (field: string) =>
    mc.length > 1
      ? 'M ' +
        mc
          .map((p: any, i: number) => `${(30 + (i / (mc.length - 1)) * 540).toFixed(1)},${(190 - ((p[field] - mcMin) / (mcMax - mcMin || 1)) * 165).toFixed(1)}`)
          .join(' L ')
      : '';

  return (
    <div className="content">
      <div className="os-header">
        <div>
          <div className="page-title">{isFa ? '۷ مدل سرمایه‌گذاری و بهینه‌سازی پرتفوی' : '7 Investment & Portfolio Models'}</div>
          <div className="page-sub">
            {isFa
              ? 'مارکویتز، MVS، برابری ریسک، هسته-ماهواره، DCA، بازتوازن دوره‌ای و هیبریدی بورس تهران + شبیه‌سازی مونت‌کارلو (بک‌تست آموزشی / DEMO)'
              : 'Markowitz, MVS, Risk Parity, Core-Satellite, DCA, Constant-Weight & Hybrid Iran model with Monte Carlo simulation'}
          </div>
        </div>
        <span className="pill admin">DEMO BACKTEST</span>
      </div>

      {/* Model Selector Cards */}
      <div className="os-model-grid">
        {INVESTMENT_MODELS.map((m) => (
          <button
            key={m.key}
            onClick={() => setModelKey(m.key)}
            className={'os-model-card' + (modelKey === m.key ? ' active' : '')}
          >
            <div style={{ fontWeight: 800, color: '#fff', fontSize: '12px' }}>{isFa ? m.nameFa : m.nameEn}</div>
            <div style={{ fontSize: '11px', color: 'var(--ts)', marginTop: '4px' }}>{isFa ? m.descFa : m.descEn}</div>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="settings-box" style={{ marginTop: '14px' }}>
        <div className="settings-body">
          <div className="os-filters" style={{ margin: 0, border: 'none', padding: 0, background: 'transparent' }}>
            <label className="os-filter">
              <span>{isFa ? 'سرمایه اولیه (تومان)' : 'Initial Capital (Toman)'}</span>
              <input className="finput" style={{ width: '160px', padding: '6px 8px' }} type="number" step={10000000} value={capital} onChange={(e) => setCapital(Number(e.target.value))} />
            </label>
            <label className="os-filter">
              <span>{isFa ? 'افق زمانی (ماه)' : 'Horizon (months)'}</span>
              <input className="finput" style={{ width: '90px', padding: '6px 8px' }} type="number" min={12} max={48} value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} />
            </label>
            <label className="os-filter">
              <span>{isFa ? 'سطح ریسک' : 'Risk Level'}</span>
              <select value={risk} onChange={(e) => setRisk(e.target.value as any)}>
                <option value="low">{isFa ? 'کم (محافظه‌کار)' : 'Low'}</option>
                <option value="medium">{isFa ? 'متوسط' : 'Medium'}</option>
                <option value="high">{isFa ? 'زیاد (جسور)' : 'High'}</option>
              </select>
            </label>
            <label className="os-filter">
              <span>{isFa ? 'نام مدل برای ذخیره' : 'Model Name'}</span>
              <input className="finput" style={{ width: '170px', padding: '6px 8px' }} value={modelName} onChange={(e) => setModelName(e.target.value)} placeholder={isFa ? 'مثلاً پرتفوی ۱۴۰۶' : 'My Portfolio'} />
            </label>
            <button className="os-btn primary" onClick={() => runModel(false)} disabled={loading}>{isFa ? 'اجرای بک‌تست' : 'Run Backtest'}</button>
            <button className="os-btn" onClick={() => runModel(true)} disabled={loading}>{isFa ? '💾 ذخیره مدل' : '💾 Save Model'}</button>
          </div>
          <div className="os-chip-row">
            {ASSETS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => toggleAsset(a.id)}
                className={'os-chip' + (assetIds.includes(a.id) ? ' active' : '')}
              >
                {a.icon} {isFa ? a.nameFa : a.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      {result && (
        <>
          {/* Metrics */}
          <div className="os-kpi-grid" style={{ marginTop: '14px' }}>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'بازده مورد انتظار سالانه' : 'Expected Return'}</div><div className="kpi-val up">{result.metrics.expectedReturnPct}%</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'نوسان (انحراف معیار)' : 'Volatility'}</div><div className="kpi-val">{result.metrics.volatilityPct}%</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'حداکثر افت (Max DD)' : 'Max Drawdown'}</div><div className="kpi-val dn">-{result.metrics.maxDrawdownPct}%</div></div>
            <div className="os-kpi"><div className="kpi-label">Sharpe / Sortino</div><div className="kpi-val">{result.metrics.sharpe} / {result.metrics.sortino}</div></div>
            <div className="os-kpi"><div className="kpi-label">{isFa ? 'میانه مونت‌کارلو (۱ سال)' : 'Monte Carlo P50 (1Y)'}</div><div className="kpi-val" style={{ fontSize: '15px' }}>{fmtNum(result.metrics.projectedFinalToman, 0, lang)}</div></div>
          </div>

          {/* Allocation Bars */}
          <div className="settings-box" style={{ marginTop: '14px' }}>
            <div className="settings-head">⚖️ {isFa ? 'وزن‌های پیشنهادی پرتفوی' : 'Recommended Asset Weights'}</div>
            <div className="settings-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {result.allocations.map((a: any) => (
                <div key={a.assetId} className="os-alloc-row">
                  <div style={{ width: '170px', fontWeight: 700, fontSize: '12px' }}>{a.icon} {isFa ? a.nameFa : a.nameEn}</div>
                  <div className="os-bar-bg">
                    <div className="os-bar-fill" style={{ width: `${Math.min(100, a.weightPct)}%` }}></div>
                  </div>
                  <div dir="ltr" style={{ width: '56px', textAlign: 'right', fontWeight: 800 }}>{a.weightPct}%</div>
                  <div dir="ltr" style={{ width: '130px', textAlign: 'right', fontSize: '11px', color: 'var(--ts)' }}>{fmtNum(a.amountToman, 0, lang)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Backtest + Monte Carlo Charts */}
          <div className="os-two-col">
            <div className="settings-box" style={{ marginBottom: 0 }}>
              <div className="settings-head">📈 {isFa ? 'بک‌تست در برابر شاخص کل (پایه = ۱۰۰)' : 'Backtest vs TEDPIX (Base = 100)'}</div>
              <div className="settings-body">
                <svg viewBox="0 0 600 210" style={{ width: '100%', height: '210px' }}>
                  <path d={mkPath('benchmark')} fill="none" stroke="#787b86" strokeWidth="1.6" strokeDasharray="4,3" />
                  <path d={mkPath('model')} fill="none" stroke="#089981" strokeWidth="2.4" />
                </svg>
                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '11px', color: 'var(--ts)' }}>
                  <span><span className="lgd" style={{ background: '#089981', marginLeft: '4px' }}></span> {isFa ? 'مدل انتخابی' : 'Model'}</span>
                  <span><span className="lgd" style={{ background: '#787b86', marginLeft: '4px' }}></span> {isFa ? 'شاخص کل (TEDPIX)' : 'Benchmark'}</span>
                </div>
              </div>
            </div>

            <div className="settings-box" style={{ marginBottom: 0 }}>
              <div className="settings-head">🎲 {isFa ? 'شبیه‌سازی مونت‌کارلو (۱۲ ماه — P10 / P50 / P90)' : 'Monte Carlo Fan (12M — P10 / P50 / P90)'}</div>
              <div className="settings-body">
                <svg viewBox="0 0 600 210" style={{ width: '100%', height: '210px' }}>
                  <path d={mcPath('p90')} fill="none" stroke="#2962ff" strokeWidth="1.8" />
                  <path d={mcPath('p50')} fill="none" stroke="#089981" strokeWidth="2.4" />
                  <path d={mcPath('p10')} fill="none" stroke="#f23645" strokeWidth="1.8" strokeDasharray="4,3" />
                </svg>
                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '11px', color: 'var(--ts)' }}>
                  <span><span className="lgd" style={{ background: '#2962ff', marginLeft: '4px' }}></span> P90 ({fmtNum(mc[mc.length - 1]?.p90 || 0, 0, lang)})</span>
                  <span><span className="lgd" style={{ background: '#089981', marginLeft: '4px' }}></span> P50</span>
                  <span><span className="lgd" style={{ background: '#f23645', marginLeft: '4px' }}></span> P10 ({fmtNum(mc[mc.length - 1]?.p10 || 0, 0, lang)})</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Saved Models */}
      {savedModels.length > 0 && (
        <div className="settings-box" style={{ marginTop: '14px' }}>
          <div className="settings-head">📂 {isFa ? 'مدل‌های ذخیره‌شده شما' : 'Your Saved Models'}</div>
          <div className="os-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{isFa ? 'نام' : 'Name'}</th>
                  <th>{isFa ? 'مدل' : 'Key'}</th>
                  <th>{isFa ? 'بازده' : 'Return'}</th>
                  <th>{isFa ? 'ریسک' : 'Vol'}</th>
                  <th>Sharpe</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {savedModels.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 700, color: '#fff' }}>{m.name}</td>
                    <td>{m.model_key}</td>
                    <td dir="ltr" className="txt-pos">{m.result?.metrics?.expectedReturnPct}%</td>
                    <td dir="ltr">{m.result?.metrics?.volatilityPct}%</td>
                    <td dir="ltr">{m.result?.metrics?.sharpe}</td>
                    <td><button className="admin-btn danger" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => deleteSaved(m.id)}>{isFa ? 'حذف' : 'Delete'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
