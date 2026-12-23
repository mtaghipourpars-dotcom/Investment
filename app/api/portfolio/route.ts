import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { getAsset } from '@/lib/assets';
import { getDashboard } from '@/lib/market-data';
import { RISK_PROFILES } from '@/lib/risk-engine';
import { awardQuest, getOrCreateCareer } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

function buildSummary(userId: number, isPaper: boolean, priceMap: Map<string, number>) {
  const s = getStore();
  const txs = s.portfolio_txs
    .filter((t) => t.user_id === userId && t.is_paper === isPaper)
    .sort((a, b) => b.id - a.id);

  const agg = new Map<string, { qty: number; cost: number; dividends: number }>();
  for (const t of txs) {
    const cur = agg.get(t.asset_id) || { qty: 0, cost: 0, dividends: 0 };
    if (t.side === 'buy') {
      cur.qty += t.qty;
      cur.cost += t.qty * t.price_toman * (1 + t.fee_pct / 100);
      cur.dividends += t.dividend_toman || 0;
    } else {
      const avg = cur.qty > 0 ? cur.cost / cur.qty : t.price_toman;
      cur.qty -= t.qty;
      cur.cost -= t.qty * avg;
      cur.dividends += t.dividend_toman || 0;
    }
    agg.set(t.asset_id, cur);
  }

  let totalValue = 0;
  let totalCost = 0;
  let totalDiv = 0;
  let highRiskVal = 0;

  const positions = Array.from(agg.entries())
    .filter(([, v]) => v.qty > 1e-6)
    .map(([assetId, v]) => {
      const a = getAsset(assetId);
      const livePrice = priceMap.get(assetId) ?? (v.qty > 0 ? v.cost / v.qty : 0);
      const marketVal = Math.round(v.qty * livePrice);
      const pnl = Math.round(marketVal - v.cost + v.dividends);
      const returnPct = v.cost > 0 ? Number(((pnl / v.cost) * 100).toFixed(2)) : 0;
      totalValue += marketVal;
      totalCost += v.cost;
      totalDiv += v.dividends;
      if (a?.riskLevel === 'high') highRiskVal += marketVal;
      return {
        assetId,
        nameFa: a?.nameFa || assetId,
        nameEn: a?.nameEn || assetId,
        symbol: a?.symbol || assetId,
        icon: a?.icon || '📌',
        riskLevel: a?.riskLevel || 'medium',
        qty: Number(v.qty.toFixed(4)),
        avgPriceToman: Math.round(v.qty > 0 ? v.cost / v.qty : 0),
        currentPriceToman: Math.round(livePrice),
        marketValueToman: marketVal,
        pnlToman: pnl,
        dividendsToman: Math.round(v.dividends),
        returnPct,
        weightPct: 0,
      };
    });

  for (const p of positions) {
    p.weightPct = totalValue > 0 ? Number(((p.marketValueToman / totalValue) * 100).toFixed(1)) : 0;
  }
  positions.sort((a, b) => b.marketValueToman - a.marketValueToman);

  const riskRec = s.risk_profiles.get(userId);
  const targetHighPct = riskRec ? RISK_PROFILES[riskRec.profile].highRiskPct : 50;
  const actualHighPct = totalValue > 0 ? Number(((highRiskVal / totalValue) * 100).toFixed(1)) : 0;
  const concentrationMax = positions[0]?.weightPct ?? 0;

  return {
    positions,
    txs,
    totals: {
      valueToman: Math.round(totalValue),
      costToman: Math.round(totalCost),
      dividendsToman: Math.round(totalDiv),
      pnlToman: Math.round(totalValue - totalCost + totalDiv),
      returnPct: totalCost > 0 ? Number((((totalValue - totalCost + totalDiv) / totalCost) * 100).toFixed(2)) : 0,
      actualHighRiskPct: actualHighPct,
      targetHighRiskPct: targetHighPct,
      driftPct: Number((actualHighPct - targetHighPct).toFixed(1)),
      concentrationMaxPct: concentrationMax,
    },
  };
}

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'portfolio' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const dash = await getDashboard();
  const usdPrice = dash.cards.find((c) => c.assetId === 'usd_irr')?.quote?.price || 89_200;
  const priceMap = new Map<string, number>();
  for (const c of dash.cards) {
    if (!c.quote) continue;
    priceMap.set(c.assetId, c.unit === 'usd' ? c.quote.price * usdPrice : c.quote.price);
  }
  const s = getStore();
  const watchlist = Array.from(s.watchlists.get(user.id) || []);
  const career = getOrCreateCareer(user.id);

  return NextResponse.json({
    real: buildSummary(user.id, false, priceMap),
    paper: buildSummary(user.id, true, priceMap),
    paperCashToman: career.paper_cash_toman,
    watchlist,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'portfolio', requiredAction: 'portfolio.write' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json().catch(() => ({}));
  const s = getStore();

  // Watchlist toggle action
  if (body.action === 'toggle_watchlist') {
    const assetId = String(body.assetId || '');
    if (!getAsset(assetId)) return NextResponse.json({ error: 'Invalid asset' }, { status: 400 });
    let wl = s.watchlists.get(user.id);
    if (!wl) { wl = new Set(); s.watchlists.set(user.id, wl); }
    if (wl.has(assetId)) wl.delete(assetId);
    else wl.add(assetId);
    return NextResponse.json({ ok: true, watchlist: Array.from(wl) });
  }

  const assetId = String(body.assetId || '');
  if (!getAsset(assetId)) return NextResponse.json({ error: 'Invalid asset' }, { status: 400 });
  const side = body.side === 'sell' ? 'sell' : 'buy';
  const qty = Number(body.qty || 0);
  const priceToman = Number(body.priceToman || 0);
  if (!isFinite(qty) || qty <= 0 || !isFinite(priceToman) || priceToman <= 0) {
    return NextResponse.json({ error: 'مقدار و قیمت باید مثبت باشند' }, { status: 400 });
  }
  const tx = {
    id: s.nextTxId++,
    user_id: user.id,
    asset_id: assetId,
    side: side as 'buy' | 'sell',
    qty,
    price_toman: Math.round(priceToman),
    fee_pct: Math.max(0, Number(body.feePct || 0)),
    dividend_toman: Math.max(0, Number(body.dividendToman || 0)),
    tx_date: String(body.txDate || new Date().toISOString().slice(0, 10)),
    note: String(body.note || '').slice(0, 120),
    is_paper: false,
    created_at: new Date().toISOString(),
  };
  s.portfolio_txs.push(tx);
  if (side === 'buy') awardQuest(user.id, 'first_portfolio');
  return NextResponse.json({ ok: true, tx });
}

export async function DELETE(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'portfolio', requiredAction: 'portfolio.write' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const id = Number(new URL(req.url).searchParams.get('id'));
  const s = getStore();
  s.portfolio_txs = s.portfolio_txs.filter((t) => !(t.id === id && t.user_id === user.id));
  return NextResponse.json({ ok: true });
}
