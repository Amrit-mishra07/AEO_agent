import { isAuthorized } from '@/lib/audit-access';

export function proxy(request) {
  if (!isAuthorized(request.headers)) {
    return new Response('Sign in with username aeo and the configured access key.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="AEO Agent", charset="UTF-8"',
        'Cache-Control': 'no-store',
      },
    });
  }
}

export const config = { matcher: ['/', '/history', '/compare', '/audit/:path*'] };
