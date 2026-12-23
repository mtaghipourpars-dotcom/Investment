import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getMarketOverview } from '@/lib/fundamental-data';
import { getDashboard } from '@/lib/market-data';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'analytics' });
  if (!auth.ok) return auth.response;
  const [overview, dash] = await Promise.all([getMarketOverview(), getDashboard()]);
  const usd = dash.cards.find((c) => c.assetId === 'usd_irr')?.quote;
  const gold = dash.cards.find((c) => c.assetId === 'gold_18k')?.quote;
  return NextResponse.json({
    ...overview,
    liveRefs: {
      usdToman: usd?.price ?? null,
      usdChangePct: usd?.changePct ?? null,
      usdSource: usd?.source ?? 'demo',
      goldToman: gold?.price ?? null,
      goldChangePct: gold?.changePct ?? null,
      goldSource: gold?.source ?? 'demo',
    },
  });
}
