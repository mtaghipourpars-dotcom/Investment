import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/db';
import { getOrCreateCareer } from '@/lib/user-state';
import { CAREER_LEVELS, CAREER_LESSONS, CAREER_QUESTS, nextLevelInfo } from '@/lib/career-engine';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const career = getOrCreateCareer(user.id);
  const progress = nextLevelInfo(career.xp);
  const paperTxs = getStore().portfolio_txs.filter((t) => t.user_id === user.id && t.is_paper);
  return NextResponse.json({
    career,
    progress,
    levels: CAREER_LEVELS,
    quests: CAREER_QUESTS,
    lessons: CAREER_LESSONS,
    paperTxs,
  });
}
