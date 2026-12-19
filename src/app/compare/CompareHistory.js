'use client';

import { useReportHistory } from '@/components/report/SavedReport';
import Comparison from '@/components/Comparison';

export default function CompareHistory({ reports }) {
  const { rows } = useReportHistory(reports);
  return <Comparison key={rows.map(row => row.id).join(',')} reports={rows}/>;
}
