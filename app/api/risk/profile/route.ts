import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { RISK_PROFILES } from '@/lib/risk-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const rec = getStore().risk_profiles.get(user.id) || null;
  return NextResponse.json({
    profile: rec ? { ...rec, info: RISK_PROFILES[rec.profile] } : null,
  });
}
