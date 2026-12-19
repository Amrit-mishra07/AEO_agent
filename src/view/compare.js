function scope(row) {
  const url = new URL(row.url);
  url.hash = '';
  const queries = (row.questions || []).map(q => q.trim().toLowerCase());
  return JSON.stringify([url.href, [...new Set(queries)].sort()]);
}

export function matchingScope(a, b) {
  return scope(a) === scope(b);
}

export function initialPair(reports) {
  for (let i = 0; i < reports.length; i++) {
    const older = reports.findIndex((row, j) => j > i && matchingScope(row, reports[i]));
    if (older !== -1) return [older, i];
  }
  return [1, 0];
}

export function difference(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return '—';
  return b > a ? '+' + (b - a) : String(b - a);
}
