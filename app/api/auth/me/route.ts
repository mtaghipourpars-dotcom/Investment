import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const u = getSessionUser();
  if (!u) return NextResponse.json({ user: null });
  return NextResponse.json({
    user: {
      id: u.id, name: u.name, email: u.email, role: u.role, status: u.status,
      permitted_pages: u.permitted_pages, permitted_weekdays: u.permitted_weekdays,
      access_from_date: u.access_from_date, access_to_date: u.access_to_date,
      access_from_time: u.access_from_time, access_to_time: u.access_to_time,
    },
  });
}