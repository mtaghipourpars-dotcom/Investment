import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStockBySymbol } from '@/lib/fundamental-data';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: { symbol: string } }) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'fundamental' });
  if (!auth.ok) return auth.response;
  const stock = getStockBySymbol(params.symbol);
  if (!stock) return NextResponse.json({ error: 'Symbol not found' }, { status: 404 });
  return NextResponse.json({ stock, dataStatus: 'demo' });
}
