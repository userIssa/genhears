'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface TrendPoint { _id: { year: number; week: number }; count: number; date: string; }
interface Stats {
  totalCount: number; activeCount: number; feedbackCount: number; agingCount: number;
  categoryBreakdown: { _id: string; count: number }[];
  statusBreakdown:   { _id: string; count: number }[];
  resolvedComplaints: { _id: string | null; avgHours: number; count: number }[];
  trendData: TrendPoint[];
  userScope: { role: string; business?: string; location?: string };
}

const CAT_LABELS: Record<string, string> = {
  product_quality: 'Product Quality', inventory: 'Inventory', variance: 'Variance',
  packaging: 'Packaging', delivery_delay: 'Delivery Delay', staff_conduct: 'Staff Conduct',
  facility: 'Facility', others: 'Others',
};

function formatHours(h: number) {
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 24) return `${Math.round(h)}h`;
  return `${(h / 24).toFixed(1)}d`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TrendTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) return (
    <div className="gh-card px-3 py-2 text-xs">
      <p className="font-mono-dm mb-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="font-semibold font-mono-dm" style={{ color: 'var(--accent)' }}>{payload[0].value} complaints</p>
    </div>
  );
  return null;
};

export default function AdminDashboard() {
  const [stats,   setStats]   = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics').then((r) => r.json())
      .then((d) => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="p-8 flex items-center gap-3" style={{ color: 'var(--text-muted)' }}>
      <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
      Loading…
    </div>
  );

  const statusMap: Record<string, number> = {};
  stats?.statusBreakdown?.forEach((s) => { statusMap[s._id] = s.count; });

  const resolvedMap: Record<string, { avgHours: number; count: number }> = {};
  stats?.resolvedComplaints?.forEach((r) => { resolvedMap[r._id ?? 'none'] = r; });

  const trendChartData = (stats?.trendData || []).map((t) => ({
    label: `W${t._id.week}`,
    count: t.count,
  }));

  const scopeLabel = stats?.userScope
    ? stats.userScope.role === 'superadmin' || stats.userScope.role === 'admin'
      ? 'All businesses'
      : stats.userScope.business
        ? `${stats.userScope.business.toUpperCase()}${stats.userScope.location ? ` / ${stats.userScope.location}` : ''}`
        : 'All'
    : '';

  return (
    <div className="p-6 lg:p-8 max-w-5xl animate-fadeIn">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text)' }}>Dashboard</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{scopeLabel}</p>
        </div>
        {(stats?.agingCount ?? 0) > 0 && (
          <Link href="/admin/complaints?status=open" className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium animate-pulse-red"
            style={{ background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(204,10,42,0.25)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {stats?.agingCount} aging complaint{stats?.agingCount !== 1 ? 's' : ''} (&gt;1 week)
          </Link>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger animate-fadeIn">
        {[
          { label: 'TOTAL COMPLAINTS', value: stats?.totalCount ?? 0, color: 'var(--text)' },
          { label: 'ACTIVE',           value: stats?.activeCount ?? 0, color: 'var(--warning)', sub: 'open + in review' },
          { label: 'RESOLVED',         value: statusMap['resolved'] ?? 0, color: 'var(--success)' },
          { label: 'FEEDBACK',         value: stats?.feedbackCount ?? 0, color: 'var(--info)' },
        ].map((k) => (
          <div key={k.label} className="gh-card p-5">
            <div className="text-xs font-mono-dm mb-2" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
            <div className="text-3xl font-semibold font-mono-dm" style={{ color: k.color }}>{k.value.toLocaleString()}</div>
            {k.sub && <div className="text-xs mt-1" style={{ color: 'var(--text-dim)' }}>{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Trend + Category row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Trend chart */}
        <div className="gh-card p-5">
          <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Complaints — Last 12 Weeks</h3>
          {trendChartData.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-sm" style={{ color: 'var(--text-dim)' }}>No trend data yet.</div>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={trendChartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<TrendTooltip />} />
                <Line type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category breakdown */}
        <div className="gh-card p-5">
          <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>By Category</h3>
          <div className="space-y-3">
            {stats?.categoryBreakdown?.length ? stats.categoryBreakdown.slice(0, 6).map((c) => {
              const pct = stats.totalCount > 0 ? Math.round((c.count / stats.totalCount) * 100) : 0;
              return (
                <div key={c._id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--text-muted)' }}>{CAT_LABELS[c._id] || c._id}</span>
                    <span className="font-mono-dm" style={{ color: 'var(--text)' }}>{c.count} <span style={{ color: 'var(--text-dim)' }}>({pct}%)</span></span>
                  </div>
                  <div className="gh-progress-track"><div className="gh-progress-fill" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            }) : <p className="text-sm" style={{ color: 'var(--text-dim)' }}>No data yet.</p>}
          </div>
        </div>
      </div>

      {/* Avg resolution time */}
      <div className="gh-card p-5 mb-6">
        <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Avg. Resolution Time by Severity</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[null, 'low', 'medium', 'high'].map((sev) => {
            const key  = sev ?? 'none';
            const data = resolvedMap[key];
            return (
              <div key={key} className="text-center p-3 rounded-lg" style={{ background: 'var(--bg-3)' }}>
                <div className="text-xs font-mono-dm mb-1 capitalize" style={{ color: 'var(--text-muted)' }}>{sev ?? 'unset'}</div>
                <div className="text-xl font-semibold font-mono-dm" style={{ color: 'var(--text)' }}>
                  {data ? formatHours(data.avgHours) : '—'}
                </div>
                {data && <div className="text-xs mt-0.5" style={{ color: 'var(--text-dim)' }}>{data.count} resolved</div>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-3">
        <Link href="/admin/complaints" className="gh-btn gh-btn-primary">View complaints →</Link>
        <Link href="/admin/feedback"   className="gh-btn gh-btn-soft">View feedback</Link>
        <Link href="/admin/analytics"  className="gh-btn gh-btn-ghost">Analytics</Link>
      </div>
    </div>
  );
}
