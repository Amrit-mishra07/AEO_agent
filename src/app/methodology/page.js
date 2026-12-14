import { DEMO_PATH } from '@/config/site';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import ScoreWeights from './ScoreWeights';

export const metadata = { title: 'How scoring works' };

export default function MethodologyPage() {
  return (
    <article className="container document guide">
      <h1>How scoring works</h1>
      <p className="intro">Answer engine optimization (AEO) helps AI tools find and quote your content. Each audit checks up to ten pages and scores your site out of 100.</p>
      <ScoreWeights/>
      <section>
        <h2>What counts as a citation?</h2>
        <p>When you add up to five queries, we ask Gemini to answer each one with Google Search. We compare your domain with the source links in the response.</p>
        <dl className="guide-list panel">
          <div><dt>A source link</dt><dd>Gemini lists your site as a source. A neutral citation earns 100 points.</dd></div>
          <div><dt>A brand mention</dt><dd>Gemini names your brand without linking to it. That earns 50 points, or 15 when live search falls back to an answer from the model alone.</dd></div>
          <div><dt>No mention</dt><dd>The response neither links to your site nor names your brand. This earns zero points.</dd></div>
        </dl>
        <p>Recommendations multiply the points by 1.2, up to 100. Criticism multiplies them by 0.3. The average is your AI visibility score. Citation frequency counts only links.</p>
      </section>
      <section>
        <h2>Reading your results</h2>
        <p>These queries give you a snapshot of Gemini. Answers can vary between runs, and other AI tools may cite different sites. Compare runs using the same questions.</p>
        <p>We read the HTML your server returns. If your site loads text with JavaScript, some content may be missing. Review generated code and rewrites before publishing. The llms.txt file is a proposed guide that crawlers may choose to use.</p>
        <Link className="btn btn-primary" href={DEMO_PATH}>View a sample report <ArrowUpRight size={17}/></Link>
      </section>
    </article>
  );
}
