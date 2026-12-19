import { getAudit, listAudits } from './db';
import { archivedReport, withArchive } from './archive';

export async function findReport(id, owner) {
  const local = getAudit(id);
  if (local) return local.owner_id === owner ? local : null;
  return archivedReport(id, owner).catch(() => {
    console.error('Report archive lookup failed');
    return null;
  });
}

export async function recentReports(owner) {
  const local = listAudits(20, owner);
  return withArchive(local, owner).catch(() => {
    console.error('Report archive temporarily unavailable');
    return local;
  });
}
