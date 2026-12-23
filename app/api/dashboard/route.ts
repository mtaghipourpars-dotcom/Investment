import { NextResponse } from 'next/server';
import { getDashboard } from '@/lib/market-data';
import { requireAuthorizedRequest } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'home' });
  if (!auth.ok) return auth.response;
  const data = await getDashboard();
  return NextResponse.json(data);
}