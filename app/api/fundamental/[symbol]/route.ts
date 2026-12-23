import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getStockBySymbol } from '@/lib/fundamental-data';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { symbol: string } }) {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const stock = getStockBySymbol(params.symbol);
  if (!stock) return NextResponse.json({ error: 'Symbol not found' }, { status: 404 });
  return NextResponse.json({ stock, dataStatus: 'demo' });
}
