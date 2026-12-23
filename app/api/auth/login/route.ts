import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  return NextResponse.json(
    { error: 'Legacy password login has been disabled. Use Firebase Authentication.' },
    { status: 410 }
  );
}