import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { scoreRiskAssessment } from '@/lib/risk-engine';
import { awardQuest } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'risk', requiredAction: 'risk.assess' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json();
  const answers = body?.answers && typeof body.answers === 'object' ? body.answers : {};
  const scored = scoreRiskAssessment(answers);
  const record = {
    user_id: user.id,
    score: scored.score,
    profile: scored.profile,
    axis_scores: scored.axisScores,
    answers,
    assessed_at: new Date().toISOString(),
  };
  getStore().risk_profiles.set(user.id, record);
  awardQuest(user.id, 'risk_profile');
  return NextResponse.json({ profile: { ...record, info: scored.info } });
}
