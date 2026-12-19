import { NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { createHash } from 'node:crypto';
import { SESSION, MAX_AGE, startSession, endSession, operatorKey, viewer, protectedApp } from '@/lib/audit-access';

const google = new OAuth2Client();
const denied = () => NextResponse.json({ error: 'Sign-in failed. Check your details and try again.' }, { status: 401 });

function sameOrigin(request) {
  const expected = process.env.RENDER_EXTERNAL_URL || process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.protocol + '//' + (request.headers.get('host') || request.nextUrl.host);
  return request.headers.get('origin') === new URL(expected).origin;
}

export async function GET(request) {
  const account = viewer(request.headers);
  const signedIn = Boolean(account && protectedApp());
  return NextResponse.json({ signedIn }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request) {
  if (!sameOrigin(request) || !request.headers.get('content-type')?.startsWith('application/json')) return denied();
  const body = await request.json().catch(() => null);
  const audience = process.env.GOOGLE_CLIENT_ID;
  let account;
  if (audience && typeof body?.credential === 'string' && body.credential.length < 8192) {
    try {
      const ticket = await google.verifyIdToken({ idToken: body.credential, audience });
      const claims = ticket.getPayload();
      if (!claims?.sub || claims.email_verified !== true) return denied();
      account = 'google-' + createHash('sha256').update(claims.sub).digest('hex');
    } catch {
      return denied();
    }
  } else if (operatorKey(body?.key)) {
    account = 'operator';
  } else return denied();

  endSession(request.headers);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION, startSession(account), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: MAX_AGE,
    secure: request.headers.get('origin').startsWith('https://'),
  });
  return response;
}

export function DELETE(request) {
  if (!sameOrigin(request)) return denied();
  endSession(request.headers);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION);
  return response;
}
