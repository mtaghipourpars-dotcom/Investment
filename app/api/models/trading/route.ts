import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { runTradingStrategies, type TradingStrategyKey } from '@/lib/quant-models';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'models-trading', requiredAction: 'models.run' });
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => ({}));
  const strategies: TradingStrategyKey[] = Array.isArray(body.strategies) ? (body.strategies as TradingStrategyKey[]) : ['momentum'];
  const weights = body.weights && typeof body.weights === 'object' ? body.weights : undefined;
  return NextResponse.json(runTradingStrategies(strategies, weights));
}
