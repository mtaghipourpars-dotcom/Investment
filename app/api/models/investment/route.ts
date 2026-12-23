import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { runInvestmentModel, type InvestmentModelKey } from '@/lib/quant-models';
import { awardQuest } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'models-investment' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const models = getStore()
    .saved_models.filter((m) => m.user_id === user.id && m.kind === 'investment')
    .sort((a, b) => b.id - a.id);
  return NextResponse.json({ models });
}

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'models-investment', requiredAction: 'models.run' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json();
  const modelKey = (body.modelKey || 'markowitz') as InvestmentModelKey;
  const capitalToman = Math.max(1_000_000, Number(body.capitalToman || 100_000_000));
  const horizonMonths = Math.max(12, Math.min(48, Number(body.horizonMonths || 24)));
  const riskLevel = (['low', 'medium', 'high'].includes(body.riskLevel) ? body.riskLevel : 'medium') as 'low' | 'medium' | 'high';
  const assetIds = Array.isArray(body.assetIds) ? body.assetIds.map(String) : ['gold_18k', 'usd_irr', 'tse_index', 'akhza_bond', 'fund_avg'];
  const result = runInvestmentModel({ modelKey, capitalToman, horizonMonths, riskLevel, assetIds });

  let saved = null;
  if (body.save) {
    const s = getStore();
    saved = {
      id: s.nextModelId++,
      user_id: user.id,
      name: String(body.name || modelKey).slice(0, 80),
      kind: 'investment' as const,
      model_key: modelKey,
      params: { capitalToman, horizonMonths, riskLevel, assetIds },
      result: { metrics: result.metrics, allocations: result.allocations },
      created_at: new Date().toISOString(),
    };
    s.saved_models.push(saved);
    awardQuest(user.id, 'first_backtest');
    if (modelKey === 'dca') awardQuest(user.id, 'steady_saver');
  }

  return NextResponse.json({ result, saved });
}

export async function DELETE(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'models-investment', requiredAction: 'models.run' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const url = new URL(req.url);
  const id = Number(url.searchParams.get('id'));
  const s = getStore();
  s.saved_models = s.saved_models.filter((m) => !(m.id === id && m.user_id === user.id));
  return NextResponse.json({ ok: true });
}
