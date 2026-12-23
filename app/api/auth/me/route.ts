import { NextResponse } from 'next/server';
import { verifyAndLoadCaller } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const result = await verifyAndLoadCaller(req);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, reason: result.reason },
      { status: result.status }
    );
  }
  const { ctx } = result;
  return NextResponse.json({
    uid: ctx.uid,
    email: ctx.email,
    emailVerified: ctx.emailVerified,
    isPrimaryAdmin: ctx.isPrimaryAdmin,
    authorized: ctx.decision.allowed,
    reason: ctx.decision.reason,
    effectivePermissions: ctx.decision.effectivePermissions,
    user: ctx.userRecord,
    serverTimeIso: ctx.serverTimeIso,
  });
}