import { NextResponse } from 'next/server';

// Preserve the destination. Pages and APIs always validate the session themselves.
export function proxy(request) {
  if ((process.env.AEO_API_KEY || process.env.GOOGLE_CLIENT_ID) && !request.cookies.has('aeo_session')) {
    const target = new URL('/sign-in', process.env.RENDER_EXTERNAL_URL || request.url);
    target.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(target);
  }
}

export const config = { matcher: ['/', '/history', '/compare', '/audit/:path*'] };
