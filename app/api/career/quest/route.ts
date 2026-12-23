import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getOrCreateCareer } from '@/lib/user-state';
import { CAREER_LESSONS, computeLevel, nextLevelInfo } from '@/lib/career-engine';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'career', requiredAction: 'career.trade' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json().catch(() => ({}));
  const lessonId = String(body.lessonId || '');
  const lesson = CAREER_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });

  const career = getOrCreateCareer(user.id);
  if (!career.completed_lessons.includes(lessonId)) {
    career.completed_lessons.push(lessonId);
    career.xp += lesson.xp;
    career.level = computeLevel(career.xp).level;
    career.xp_history.push({ date: new Date().toISOString().slice(0, 10), xp: career.xp, reason: lessonId });
  }
  return NextResponse.json({ career, progress: nextLevelInfo(career.xp) });
}
