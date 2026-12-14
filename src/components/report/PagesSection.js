import { ArrowUpRight } from 'lucide-react';
import Badge from '@/components/ui/Badge';

export default function PagesSection({ pages, sample }) {
  return (
    <section id="pages">
      <h2>Pages crawled</h2>
      <div className="panel">
        {pages.map(page => (
          <div className="page-row" key={page.id}>
            <div>
              <strong>{page.title}</strong>
              {sample ? <small>{page.url}</small> :
                <a href={page.url} target="_blank" rel="noopener noreferrer">{page.url} <ArrowUpRight size={13}/></a>}
              {page.isSpa && <small>{page.spaWarning || 'This page relies on JavaScript.'}</small>}
            </div>
            {page.statusCode && <Badge variant={page.statusCode < 400 ? 'good' : 'bad'}>{page.statusCode}</Badge>}
          </div>
        ))}
      </div>
    </section>
  );
}
