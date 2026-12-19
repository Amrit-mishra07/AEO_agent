import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isAuthorized } from './audit-access';
import { findReport, recentReports } from './report-store';

export const readReport = cache(async (id) => {
  if (!isAuthorized(await headers())) notFound();
  return findReport(id);
});

export async function readHistory() {
  if (!isAuthorized(await headers())) notFound();
  return recentReports();
}
