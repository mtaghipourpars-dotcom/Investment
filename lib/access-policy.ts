export interface Policy {
  access_from_date: string | null; access_to_date: string | null;
  access_from_time: string | null; access_to_time: string | null;
  permitted_weekdays: number[] | null; timezone: string;
}
export interface PolicyResult { ok:boolean; code?:string; message?:string; }

const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export function checkPolicy(policy: Policy, now: Date = new Date()): PolicyResult {
  const tz = policy.timezone || 'Asia/Tehran';
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit',
    weekday:'long', hour:'2-digit', minute:'2-digit', hour12:false,
  });
  const parts = fmt.formatToParts(now);
  const get = (t:string) => parts.find(p => p.type === t)?.value || '';
  const dateStr = get('year') + '-' + get('month') + '-' + get('day');
  const timeStr = get('hour') + ':' + get('minute');
  const weekdayIdx = DAY_NAMES.indexOf(get('weekday'));

  if (policy.access_from_date && dateStr < policy.access_from_date) return { ok:false, code:'BEFORE_START_DATE', message:'Access begins ' + policy.access_from_date };
  if (policy.access_to_date && dateStr > policy.access_to_date) return { ok:false, code:'AFTER_END_DATE', message:'Access ended ' + policy.access_to_date };
  if (policy.permitted_weekdays && policy.permitted_weekdays.length > 0 && !policy.permitted_weekdays.includes(weekdayIdx)) return { ok:false, code:'WEEKDAY_NOT_PERMITTED', message:'Day not permitted' };
  if (policy.access_from_time && timeStr < policy.access_from_time) return { ok:false, code:'BEFORE_START_TIME', message:'Access begins ' + policy.access_from_time };
  if (policy.access_to_time && timeStr >= policy.access_to_time) return { ok:false, code:'AFTER_END_TIME', message:'Access ended ' + policy.access_to_time };
  return { ok:true };
}

export function hasPageAccess(page: string, pages: string[]): boolean {
  if (!pages || pages.length === 0) return false;
  if (pages.includes('*')) return true;
  for (const p of pages) {
    if (p === page) return true;
    if (p.endsWith('/*') && page.startsWith(p.slice(0, -1))) return true;
  }
  return false;
}