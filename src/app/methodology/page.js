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
        <p>We ask Gemini to answer up to five questions with Google Search. When Search is unavailable or gives no attributed sources, Gemini can propose links from the question alone. We check a matching link with URL Context.</p>
        <dl className="guide-list panel">
          <div><dt>Google Search citation</dt><dd>Google attributes part of the answer to a search result on your domain. A neutral citation earns 100 points.</dd></div>
          <div><dt>Verified link</dt><dd>Gemini suggests a link to your site, retrieves the page with URL Context and returns a passage attributed to that URL or matched verbatim on the crawled page. A neutral verified link earns 50 points.</dd></div>
          <div><dt>A brand mention</dt><dd>Gemini names your brand without linking to it. That earns 50 points, or 15 when live search falls back to an answer from the model alone.</dd></div>
          <div><dt>No mention</dt><dd>The response neither links to your site nor names your brand. This earns zero points.</dd></div>
        </dl>
        <p>Recommendations multiply the points by 1.2, up to 100. Criticism multiplies them by 0.3. The average is your AI visibility score. Citation frequency measures the share of Google Search answers that cite your domain. URL Context checks and model-only answers are excluded.</p>
      </section>
      <section>
        <h2>Reading your results</h2>
        <p>These queries give you a snapshot of Gemini. Answers can vary between runs, and other AI tools may cite different sites. Use the same questions for comparisons. Avoid naming your site when testing whether Gemini discovers it independently.</p>
        <p>We read the HTML your server returns. If your site loads text with JavaScript, some content may be missing. Review generated code and rewrites before publishing. The llms.txt file is a proposed guide that crawlers may choose to use.</p>
        <Link className="btn btn-primary" href={DEMO_PATH}>View a sample report <ArrowUpRight size={17}/></Link>
      </section>
    </article>
  );
}
