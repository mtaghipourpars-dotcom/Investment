import { NextResponse } from 'next/server';
import { requireAuthorizedRequest } from '@/lib/server-auth';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requireAdmin: true });
  if (!auth.ok) return auth.response;
  return NextResponse.json(
    { error: 'User management now runs directly on Firestore via BASIS_02 AdminAccessSection.' },
    { status: 410 }
  );
}

export async function DELETE(req: Request) {
  const auth = await requireAuthorizedRequest(req, { requireAdmin: true });
  if (!auth.ok) return auth.response;
  return NextResponse.json(
    { error: 'User management now runs directly on Firestore via BASIS_02 AdminAccessSection.' },
    { status: 410 }
  );
}