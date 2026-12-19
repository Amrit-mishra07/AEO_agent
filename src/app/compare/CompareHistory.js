'use client';

import { useReportHistory } from '@/components/report/SavedReport';
import Comparison from '@/components/Comparison';

export default function CompareHistory({ reports, local }) {
  const { rows } = useReportHistory(reports, local);
  return <Comparison key={rows.map(row => row.id).join(',')} reports={rows}/>;
}
