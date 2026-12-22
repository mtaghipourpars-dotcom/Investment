import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const p = request.nextUrl.pathname;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', p);

  if (p === '/login' || p.startsWith('/api/auth') || p.startsWith('/_next')) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const session = request.cookies.get('bp_session')?.value;
  if (!session) {
    if (p.startsWith('/api/')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };