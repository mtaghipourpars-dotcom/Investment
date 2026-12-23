import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { runTradingStrategies, type TradingStrategyKey } from '@/lib/quant-models';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const strategies: TradingStrategyKey[] = Array.isArray(body.strategies) ? (body.strategies as TradingStrategyKey[]) : ['momentum'];
  const weights = body.weights && typeof body.weights === 'object' ? body.weights : undefined;
  return NextResponse.json(runTradingStrategies(strategies, weights));
}
