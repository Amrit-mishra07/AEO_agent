import Comparison from '../../../src/components/Comparison';
import benchmark from '../../../docs/benchmark/results.json';

export const metadata = { title: 'Compare 20 websites · AEO Agent' };

export default function Page() {
  return <Comparison reports={benchmark.results.toSorted((a, b) => b.schema_score - a.schema_score)} benchmark/>;
}
