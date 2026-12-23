import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';
import { getStore } from '@/lib/db';
import { getDashboard, getAssetDetail } from '@/lib/market-data';
import { lastNN } from '@/lib/indicators';
import { awardQuest } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'alerts' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const s = getStore();
  const mine = s.alerts.filter((a) => a.user_id === user.id).sort((a, b) => b.id - a.id);

  // Evaluate active alerts server-side on read
  if (mine.some((a) => a.active && !a.triggered)) {
    const dash = await getDashboard();
    for (const al of mine) {
      if (!al.active || al.triggered) continue;
      if (al.kind === 'price') {
        const q = dash.cards.find((c) => c.assetId === al.asset_id)?.quote;
        if (!q) continue;
        if ((al.condition === 'above' && q.price >= al.threshold) || (al.condition === 'below' && q.price <= al.threshold)) {
          al.triggered = true;
          al.triggered_at = new Date().toISOString();
        }
      } else if (al.kind === 'technical') {
        const d = await getAssetDetail(al.asset_id, '1M');
        const rsi = d ? lastNN(d.indicators.rsi) : null;
        if (rsi == null) continue;
        if ((al.condition === 'rsi_below' && rsi <= al.threshold) || (al.condition === 'rsi_above' && rsi >= al.threshold)) {
          al.triggered = true;
          al.triggered_at = new Date().toISOString();
        }
      }
    }
  }

  return NextResponse.json({ alerts: mine });
}

export async function POST(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredAction: 'alerts.write' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json().catch(() => ({}));
  const s = getStore();
  const al = {
    id: s.nextAlertId++,
    user_id: user.id,
    asset_id: String(body.assetId || 'gold_18k'),
    kind: (['price', 'technical', 'fundamental', 'portfolio'].includes(body.kind) ? body.kind : 'price') as 'price' | 'technical' | 'fundamental' | 'portfolio',
    condition: (['above', 'below', 'rsi_below', 'rsi_above', 'event', 'drawdown_above'].includes(body.condition) ? body.condition : 'above') as 'above' | 'below' | 'rsi_below' | 'rsi_above' | 'event' | 'drawdown_above',
    threshold: Number(body.threshold || 0),
    channel: (['in_app', 'email', 'telegram'].includes(body.channel) ? body.channel : 'in_app') as 'in_app' | 'email' | 'telegram',
    note: String(body.note || '').slice(0, 140),
    active: true,
    triggered: false,
    triggered_at: null,
    created_at: new Date().toISOString(),
  };
  s.alerts.push(al);
  awardQuest(user.id, 'first_alert');
  return NextResponse.json({ ok: true, alert: al });
}

export async function PATCH(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'alerts', requiredAction: 'alerts.write' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const body = await req.json().catch(() => ({}));
  const s = getStore();
  const al = s.alerts.find((a) => a.id === Number(body.id) && a.user_id === user.id);
  if (!al) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (typeof body.active === 'boolean') al.active = body.active;
  if (body.reset) { al.triggered = false; al.triggered_at = null; }
  return NextResponse.json({ ok: true, alert: al });
}

export async function DELETE(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requiredPage: 'alerts', requiredAction: 'alerts.write' });
  if (!auth.ok) return auth.response;
  const user = { id: auth.ctx.numericId };
  const id = Number(new URL(req.url).searchParams.get('id'));
  const s = getStore();
  s.alerts = s.alerts.filter((a) => !(a.id === id && a.user_id === user.id));
  return NextResponse.json({ ok: true });
}
