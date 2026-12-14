import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isAuthorized } from './audit-access';
import { getAudit, listAudits } from './db';

export const readReport = cache(async (id) => {
  if (!isAuthorized(await headers())) notFound();
  return getAudit(id);
});

export async function readHistory() {
  if (!isAuthorized(await headers())) notFound();
  return listAudits();
}
