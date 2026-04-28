export function StatusBadge({ status }: { status: string }) {
  return <span className={`gh-badge gh-badge-${status}`}>{status.replace('_', ' ')}</span>;
}

export function SeverityBadge({ severity }: { severity: string | null }) {
  if (!severity) return <span className="gh-badge gh-badge-none">none</span>;
  return <span className={`gh-badge gh-badge-${severity}`}>{severity}</span>;
}
