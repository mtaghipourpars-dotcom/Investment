import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { getAsset } from '@/lib/assets';
import { getAssetPriceInToman } from '@/lib/market-data';
import { awardQuest, getOrCreateCareer } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'career', requiredAction: 'career.trade' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json().catch(() => ({}));
  const assetId = String(body.assetId || '');
  const side = body.side === 'sell' ? 'sell' : 'buy';
  const qty = Number(body.qty || 0);
  if (!getAsset(assetId) || !isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: 'Invalid trade input' }, { status: 400 });
  }
  const priceToman = await getAssetPriceInToman(assetId);
  if (priceToman <= 0) return NextResponse.json({ error: 'Price unavailable' }, { status: 400 });

  const s = getStore();
  const career = getOrCreateCareer(user.id);
  const notional = Math.round(qty * priceToman);

  if (side === 'buy') {
    if (notional > career.paper_cash_toman) {
      return NextResponse.json({ error: 'موجودی مجازی کافی نیست / Insufficient virtual cash' }, { status: 400 });
    }
    career.paper_cash_toman -= notional;
  } else {
    const held = s.portfolio_txs
      .filter((t) => t.user_id === user.id && t.is_paper && t.asset_id === assetId)
      .reduce((acc, t) => acc + (t.side === 'buy' ? t.qty : -t.qty), 0);
    if (qty > held + 1e-9) {
      return NextResponse.json({ error: 'مقدار دارایی برای فروش کافی نیست / Insufficient holding' }, { status: 400 });
    }
    career.paper_cash_toman += notional;
  }

  const tx = {
    id: s.nextTxId++,
    user_id: user.id,
    asset_id: assetId,
    side: side as 'buy' | 'sell',
    qty,
    price_toman: priceToman,
    fee_pct: 0,
    dividend_toman: 0,
    tx_date: new Date().toISOString().slice(0, 10),
    note: 'Paper Trade',
    is_paper: true,
    created_at: new Date().toISOString(),
  };
  s.portfolio_txs.push(tx);
  awardQuest(user.id, 'first_paper_trade');

  return NextResponse.json({ ok: true, tx, cashToman: career.paper_cash_toman });
}
