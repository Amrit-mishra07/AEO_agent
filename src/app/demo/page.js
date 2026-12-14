import DemoReport from '@/components/report/DemoReport';

export const metadata = { title: 'Interactive demo' };

export default async function DemoPage({ searchParams }) {
  return <DemoReport clean={(await searchParams).sample === 'clean'} />;
}
