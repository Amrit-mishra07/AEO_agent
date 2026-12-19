import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import Waves from '@/components/home/Waves';
import { viewer } from '@/lib/audit-access';
import { dailyLimit } from '@/lib/usage';
import SignIn from './SignIn';
import './signin.css';

export const metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignInPage({ searchParams }) {
  const { next } = await searchParams;
  let destination = '/';
  if (typeof next === 'string' && /^\/(?:history|compare|audit\/[\w-]+)?(?:\?.*)?$/.test(next)) destination = next;
  if (viewer(await headers())) redirect(destination);
  return (
    <section className="signin">
      <Waves/>
      <div className="signin-card">
        <span className="logomark" aria-hidden="true"/>
        <h1>Sign in to AEO Agent</h1>
        <p>See where Gemini cites your site and track your progress over time.</p>
        <SignIn clientId={process.env.GOOGLE_CLIENT_ID} operator={!!process.env.AEO_API_KEY} destination={destination}/>
        <div className="signin-meta"><LockKeyhole size={14}/> Private history · {dailyLimit()} free audits a day</div>
        <Link href="/demo">Explore a sample report <ArrowUpRight size={16}/></Link>
      </div>
    </section>
  );
}
