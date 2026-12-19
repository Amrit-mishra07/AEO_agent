import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import SiteIcon from '@/components/SiteIcon';
import LocalTime from '@/components/ui/LocalTime';
import { extractDomain } from '@/view/audit-view-model';
import { calculateScoreDelta, getAuditTrendPoints } from '@/view/history';
import { getScoreGrade } from '@/utils/scoring';
import Sparkline from '@/components/viz/Sparkline';

export default function RecentAudits({ audits, limit = audits.length, history = false }) {
  return (
    <div className={`audit-list panel ${history ? 'history-list' : ''}`}>
      <div aria-hidden="true" className="audit-row list-heading">
        <span>Website</span><span>AEO score</span>
        {history && <span className="trend">Trend</span>}
        <span className="run-status">Status</span><span className="run-date">Date</span>
      </div>
      {audits.slice(0, limit).map(audit => {
        const domain = extractDomain(audit.url);
        const score = audit.status === 'completed' ? audit.overall_score : null;
        const date = audit.completed_at || audit.created_at;
        const { delta } = calculateScoreDelta(audit, audits);
        return (
          <Link href={`/audit/${audit.id}`} className="audit-row" key={audit.id} prefetch={false}>
            <span className="site"><span className="site-tile"><SiteIcon host={domain}/></span><strong title={domain}>{domain}</strong></span>
            <span className="run-score">
              {score == null ? '—' : <>
                <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="var(--bg-sunken)" strokeWidth="3"/>
                  <circle cx="12" cy="12" r="9" fill="none" stroke={score >= 80 ? '#12ae79' : score >= 50 ? '#f5a21a' : '#fa705c'}
                    strokeWidth="3" strokeLinecap="round" pathLength="100" strokeDasharray={`${score} 100`} transform="rotate(-90 12 12)"/>
                </svg>
                {score}<span className="grade">{getScoreGrade(score)}</span>
              </>}
            </span>
            {history && <span className="trend">
              <Sparkline points={getAuditTrendPoints(domain, audits)}/>
              {delta != null && <small>{delta > 0 ? '+' : ''}{delta}</small>}
            </span>}
            <span className="run-status" data-status={audit.status}>{audit.local ? 'Saved here' : audit.status}</span>
            <span className="run-date"><LocalTime date={date?.includes(' ') ? date.replace(' ', 'T')+'Z' : date} format={history ? 'datetime' : 'date'}/></span>
            <ChevronRight size={17} aria-hidden="true"/>
          </Link>
        );
      })}
    </div>
  );
}
