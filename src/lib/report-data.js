import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { viewer } from './audit-access';
import { findReport, recentReports } from './report-store';

export const requireViewer = cache(async () => {
  const account = viewer(await headers());
  if (!account) redirect('/sign-in');
  return account;
});

export const readReport = cache(async id => findReport(id, await requireViewer()));
export async function readHistory() {
  return recentReports(await requireViewer());
}
