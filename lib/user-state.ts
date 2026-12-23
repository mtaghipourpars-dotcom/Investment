import { getStore } from './db';
import { CAREER_QUESTS, computeLevel } from './career-engine';
import type { UserCareerRecord } from './types';

export function getOrCreateCareer(userId: number): UserCareerRecord {
  const s = getStore();
  let c = s.careers.get(userId);
  if (!c) {
    c = {
      user_id: userId,
      xp: 0,
      level: 1,
      badges: [],
      completed_quests: [],
      completed_lessons: [],
      paper_cash_toman: 500_000_000, // 500M Toman virtual budget
      xp_history: [{ date: new Date().toISOString().slice(0, 10), xp: 0, reason: 'start' }],
    };
    s.careers.set(userId, c);
  }
  return c;
}

export function awardQuest(userId: number, questId: string) {
  const c = getOrCreateCareer(userId);
  if (c.completed_quests.includes(questId)) return c;
  const q = CAREER_QUESTS.find((x) => x.id === questId);
  if (!q) return c;
  c.completed_quests.push(questId);
  c.xp += q.xp;
  c.level = computeLevel(c.xp).level;
  if (q.badge && !c.badges.includes(q.badge)) c.badges.push(q.badge);
  c.xp_history.push({ date: new Date().toISOString().slice(0, 10), xp: c.xp, reason: questId });
  return c;
}
