import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { RISK_PROFILES } from '@/lib/risk-engine';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req);
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const rec = getStore().risk_profiles.get(user.id) || null;
  return NextResponse.json({
    profile: rec ? { ...rec, info: RISK_PROFILES[rec.profile] } : null,
  });
}
