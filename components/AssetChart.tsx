'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';
import type { Candle, Indicators, Range } from '@/lib/types';
import { fmtNum } from '@/lib/format';

export default function AssetChart({ candles, indicators, assetId, range }: { candles: Candle[]; indicators: Indicators; assetId: string; range: Range; theme: string; }) {
  const router = useRouter();
  const { t } = useLang();
  const [tool, setTool] = useState('cursor');
  const wrapRef = useRef<HTMLDivElement>(null);
  const drawRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef(false);
  const tempRef = useRef<SVGLineElement|null>(null);

  const RANGES: { v: Range; l: string }[] = [
    { v: '1d', l: t('r1d') }, { v: '1w', l: t('r1w') }, { v: '1M', l: t('r1M') },
    { v: '3M', l: t('r3M') }, { v: '6M', l: t('r6M') }, { v: '1Y', l: t('r1Y') }, { v: '3Y', l: t('r3Y') },
  ];

  useEffect(() => {
    const w = wrapRef.current, draw = drawRef.current;
    if (!w || !draw) return;
    function getPt(e: MouseEvent) {
      const r = w!.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 380 };
    }
    function down(e: MouseEvent) {
      if (tool === 'cursor') return;
      e.preventDefault();
      const p = getPt(e);
      const NS = 'http://www.w3.org/2000/svg';
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('stroke', '#60a5fa'); ln.setAttribute('stroke-width', '1.5');
      if (tool === 'hline') { ln.setAttribute('x1', '0'); ln.setAttribute('x2', '1000'); ln.setAttribute('y1', String(p.y)); ln.setAttribute('y2', String(p.y)); ln.setAttribute('stroke-dasharray', '5,3'); draw!.appendChild(ln); return; }
      if (tool === 'vline') { ln.setAttribute('y1', '0'); ln.setAttribute('y2', '380'); ln.setAttribute('x1', String(p.x)); ln.setAttribute('x2', String(p.x)); ln.setAttribute('stroke-dasharray', '5,3'); draw!.appendChild(ln); return; }
      ln.setAttribute('x1', String(p.x)); ln.setAttribute('y1', String(p.y)); ln.setAttribute('x2', String(p.x)); ln.setAttribute('y2', String(p.y));
      draw!.appendChild(ln); tempRef.current = ln; drawingRef.current = true;
    }
    function move(e: MouseEvent) {
      if (!drawingRef.current || !tempRef.current) return;
      const p = getPt(e);
      tempRef.current.setAttribute('x2', String(p.x)); tempRef.current.setAttribute('y2', String(p.y));
    }
    function up() { drawingRef.current = false; tempRef.current = null; }
    w.addEventListener('mousedown', down); w.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    return () => { w.removeEventListener('mousedown', down); w.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
  }, [tool]);

  function clearDrawings() { if (drawRef.current) drawRef.current.innerHTML = ''; }
  function changeRange(r: Range) { router.push('/asset/' + assetId + '?range=' + r); }

  const W = 1000, H = 380;
  const pad = { top: 24, right: 16, bottom: 24, left: 64 };
  const cw = (W - pad.left - pad.right) / candles.length;
  const bodyW = cw * 0.65;
  const minP = Math.min(...candles.map(c => c.low));
  const maxP = Math.max(...candles.map(c => c.high));
  const rangeP = maxP - minP || 1;
  const yP = (p: number) => pad.top + (H - pad.top - pad.bottom) - ((p - minP) / rangeP) * (H - pad.top - pad.bottom);

  const grid: JSX.Element[] = [];
  for (let i = 0; i <= 4; i++) {
    const yy = pad.top + ((H - pad.top - pad.bottom) / 4) * i;
    const pv = maxP - (rangeP / 4) * i;
    grid.push(<line key={'gl'+i} x1={pad.left} y1={yy} x2={W-pad.right} y2={yy} stroke="rgba(255,255,255,.04)" strokeWidth="1"/>);
    grid.push(<text key={'gt'+i} x={pad.left-8} y={yy+4} fill="#565a66" fontSize="10" textAnchor="end">{fmtNum(pv, 0, 'en')}</text>);
  }

  const cndEls = candles.map((c, i) => {
    const x = pad.left + i * cw + cw/2;
    const up = c.close >= c.open;
    const color = up ? '#089981' : '#f23645';
    const bt = yP(Math.max(c.open, c.close));
    const bb = yP(Math.min(c.open, c.close));
    const bh = Math.max(2, bb - bt);
    return (
      <g key={i} className="cnd" style={{ animationDelay: (0.04 + i*0.025)+'s', transformOrigin: x+'px '+bb+'px' }}>
        <line x1={x} y1={yP(c.high)} x2={x} y2={yP(c.low)} stroke={color} strokeWidth="1.2"/>
        <rect x={x-bodyW/2} y={bt} width={bodyW} height={bh} fill={color} rx="1"/>
      </g>
    );
  });

  const ma20Pts = candles.map((c, i) => { const v = indicators.ma20[i]; return v == null ? null : pad.left+i*cw+cw/2+','+yP(v); }).filter(Boolean).join(' L ');
  const ma50Pts = candles.map((c, i) => { const v = indicators.ma50[i]; return v == null ? null : pad.left+i*cw+cw/2+','+yP(v); }).filter(Boolean).join(' L ');
  const lastRsi = (() => { for (let i = indicators.rsi.length-1; i >= 0; i--) if (indicators.rsi[i] != null) return indicators.rsi[i]; return null; })();
  const lastMacd = (() => { for (let i = indicators.macdLine.length-1; i >= 0; i--) if (indicators.macdLine[i] != null) return indicators.macdLine[i]; return null; })();
  const rsiPath = indicators.rsi.map((v, i) => v == null ? null : (i/(indicators.rsi.length-1)*240).toFixed(1)+','+(90-(v/100)*90).toFixed(1)).filter(Boolean).join(' L ');
  const macdBars: JSX.Element[] = [];
  const macdLinePath = (() => { const vals = indicators.macdLine.filter((x): x is number => x != null); if (!vals.length) return ''; const mx = Math.max(...vals.map(Math.abs)) || 1; return indicators.macdLine.map((v, i) => v == null ? null : (i/(indicators.macdLine.length-1)*240).toFixed(1)+','+(45-(v/mx)*40).toFixed(1)).filter(Boolean).join(' L '); })();
  { const vals = indicators.macdHist.filter((x): x is number => x != null); const mx = Math.max(...vals.map(Math.abs)) || 1; indicators.macdHist.forEach((v, i) => { if (v == null) return; const x = (i/(indicators.macdHist.length-1))*240; const y = 45-(v/mx)*40; const h = Math.abs(y-45); macdBars.push(<rect key={i} x={x-1.5} y={Math.min(y,45)} width="3" height={h} fill={v >= 0 ? '#089981' : '#f23645'} opacity=".7"/>); }); }

  return (
    <>
      <div className="ctb">
        <div className="rtabs">{RANGES.map((r) => (<button key={r.v} className={'rbtn'+(r.v === range ? ' active' : '')} onClick={() => changeRange(r.v)}>{r.l}</button>))}</div>
        <div className="dtools">
          <button className={'tbtn'+(tool === 'cursor' ? ' active' : '')} onClick={() => setTool('cursor')} title={t('toolCursor')}>🖱️</button>
          <button className={'tbtn'+(tool === 'trendline' ? ' active' : '')} onClick={() => setTool('trendline')} title={t('toolTrend')}>📈</button>
          <button className={'tbtn'+(tool === 'hline' ? ' active' : '')} onClick={() => setTool('hline')} title={t('toolH')}>➖</button>
          <button className={'tbtn'+(tool === 'vline' ? ' active' : '')} onClick={() => setTool('vline')} title={t('toolV')}>📏</button>
          <button className="tbtn" onClick={clearDrawings} title={t('toolClear')}>🗑️</button>
        </div>
      </div>
      <div className="chw" ref={wrapRef}>
        <div className="chlg">
          <span><span className="lgd" style={{ background: '#089981' }}></span> {t('bull')}</span>
          <span><span className="lgd" style={{ background: '#f23645' }}></span> {t('bear')}</span>
          <span><span className="lgd" style={{ background: '#2962ff' }}></span> MA20</span>
          <span><span className="lgd" style={{ background: '#ff9800' }}></span> MA50</span>
        </div>
        <svg viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none">
          {grid}
          {cndEls}
          {ma20Pts && <path d={'M '+ma20Pts} fill="none" stroke="#2962ff" strokeWidth="1.6" opacity=".9" className="cnd" style={{ animationDelay: '.85s' }}/>}
          {ma50Pts && <path d={'M '+ma50Pts} fill="none" stroke="#ff9800" strokeWidth="1.6" opacity=".9" className="cnd" style={{ animationDelay: '1s' }}/>}
        </svg>
        <svg ref={drawRef} viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, pointerEvents: tool === 'cursor' ? 'none' : 'auto' }}></svg>
      </div>
      <div className="ipanes">
        <div className="ipane">
          <div className="ip-h"><div className="ip-t"><span className="ip-d" style={{ background: '#ff9800' }}></span> RSI (14)</div><span className={'ip-v '+(lastRsi == null ? 'neu' : lastRsi > 70 ? 'bear' : lastRsi < 30 ? 'bull' : 'neu')}>{lastRsi == null ? '—' : lastRsi.toFixed(1)}</span></div>
          <div className="ip-c"><svg viewBox="0 0 240 90" preserveAspectRatio="none"><line x1="0" y1="27" x2="240" y2="27" stroke="rgba(242,54,69,.25)" strokeDasharray="3,3" strokeWidth="1"/><line x1="0" y1="63" x2="240" y2="63" stroke="rgba(8,153,129,.25)" strokeDasharray="3,3" strokeWidth="1"/>{rsiPath && <path d={'M '+rsiPath} fill="none" stroke="#ff9800" strokeWidth="1.5"/>}</svg></div>
        </div>
        <div className="ipane">
          <div className="ip-h"><div className="ip-t"><span className="ip-d" style={{ background: '#2962ff' }}></span> MACD</div><span className={'ip-v '+(lastMacd == null ? 'neu' : lastMacd >= 0 ? 'bull' : 'bear')}>{lastMacd == null ? '—' : (lastMacd >= 0 ? '+' : '') + lastMacd.toFixed(0)}</span></div>
          <div className="ip-c"><svg viewBox="0 0 240 90" preserveAspectRatio="none"><line x1="0" y1="45" x2="240" y2="45" stroke="rgba(255,255,255,.08)" strokeWidth="1"/>{macdBars}{macdLinePath && <path d={'M '+macdLinePath} fill="none" stroke="#2962ff" strokeWidth="1.2" opacity=".9"/>}</svg></div>
        </div>
      </div>
    </>
  );
}