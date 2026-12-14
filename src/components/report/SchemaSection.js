import { Draft, Empty, ReportItem } from './ReportItems';

export default function SchemaSection({ gaps }) {
  return (
    <section id="schemas">
      <h2>Structured data</h2>
      <p>Describe the people, products, and pages on your site in a format search engines can read.</p>
      <div className="panel">
        {gaps.map(gap => (
          <ReportItem key={gap.id} title={gap.schemaType} subtitle={gap.pageUrl} label={gap.status}
            tone={['critical','required'].includes(gap.status) ? 'bad' : 'warn'}>
            <p>{gap.message || gap.details}</p>
            {gap.generatedFix && <>
              <Draft text={gap.generatedFix} title="JSON-LD draft"/>
              <p>{(!gap.isValidJson || gap.hasPlaceholders) && 'Check for missing or placeholder values. '}Verify the details and validate this markup before publishing.</p>
            </>}
          </ReportItem>
        ))}
        {!gaps.length && <Empty>No missing schemas were recorded.</Empty>}
      </div>
    </section>
  );
}
