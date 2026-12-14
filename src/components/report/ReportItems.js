import { ChevronDown } from 'lucide-react';
import CopyButton from '@/components/ui/CopyButton';
import Badge from '@/components/ui/Badge';

export function ReportItem({ title, subtitle, label, tone, rank, children }) {
  return (
    <details className="report-item">
      <summary>
        {rank && <span className="rank">{String(rank).padStart(2,'0')}</span>}
        <div><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</div>
        {label && <Badge variant={tone}>{label}</Badge>}
        <ChevronDown size={17} className="chevron"/>
      </summary>
      <div className="item-body">{children}</div>
    </details>
  );
}

export function Draft({ text, title='Suggested change' }) {
  return (
    <div className="draft">
      <div>{title}<CopyButton text={text}/></div>
      <pre><code>{text}</code></pre>
    </div>
  );
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}
