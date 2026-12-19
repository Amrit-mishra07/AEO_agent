import { getAudit, listAudits } from './db';
import { archivedReport, withArchive } from './archive';

export async function findReport(id) {
  const local = getAudit(id);
  if (local) return local;
  return archivedReport(id).catch(() => {
    console.error('Report archive lookup failed');
    return null;
  });
}

export async function recentReports() {
  const local = listAudits();
  return withArchive(local).catch(() => {
    console.error('Report archive temporarily unavailable');
    return local;
  });
}
