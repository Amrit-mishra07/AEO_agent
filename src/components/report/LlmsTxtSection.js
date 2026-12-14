'use client';

import { Download } from 'lucide-react';
import { Draft, Empty } from './ReportItems';

export default function LlmsTxtSection({ content }) {
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], {type:'text/plain;charset=utf-8'}));
    link.download = 'llms.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <section id="llmstxt">
      <div className="section-heading">
        <h2>llms.txt</h2>
        {content && <button className="btn btn-secondary btn-sm" onClick={download}><Download size={16}/>Download llms.txt</button>}
      </div>
      <div className="panel">
        {content ? <div className="file-preview">
          <p>A proposed guide to your site for AI crawlers. Check the links before publishing it at the root of your domain.</p>
          <Draft text={content} title="Markdown draft"/>
        </div> : <Empty>No llms.txt draft is available for this audit.</Empty>}
      </div>
    </section>
  );
}
