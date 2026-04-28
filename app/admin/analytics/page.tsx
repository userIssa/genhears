'use client';

import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LineChart, Line,
} from 'recharts';
import { FEEDBACK_QUESTIONS } from '@/lib/feedbackQuestions';
import type { TokenPayload } from '@/lib/auth';

const BUSINESSES_ALL      = ['qsr', 'ic', 'cinema', 'hotel', 'icb'];
const FEEDBACK_BUSINESSES = ['qsr', 'cinema', 'hotel'];
const BAR_COLORS          = ['#FF0C34','#FF3D5A','#FF6B7A','#CC0A2A','#FF8C9A','#E80030'];

const CAT_LABELS: Record<string, string> = {
  product_quality: 'Prod. Quality', inventory: 'Inventory', variance: 'Variance',
  packaging: 'Packaging', delivery_delay: 'Delivery Delay', staff_conduct: 'Staff Conduct',
  facility: 'Facility', others: 'Others',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) return (
    <div className="gh-card px-3 py-2 text-xs">
      <p className="font-mono-dm mb-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="font-semibold font-mono-dm" style={{ color: 'var(--accent)' }}>{payload[0].value}</p>
    </div>
  );
  return null;
};

interface AnalyticsData {
  totalCount: number; activeCount: number; agingCount: number; feedbackCount: number;
  categoryBreakdown: { _id: string; count: number }[];
  trendData: { _id: { year: number; week: number }; count: number }[];
  resolvedComplaints: { _id: string | null; avgHours: number; count: number }[];
}
interface NPS {
  promoters: number; passives: number; detractors: number;
  promoterPct: number; passivePct: number; detractorPct: number;
  npsScore: number; total: number;
}
interface FeedbackAnalytics {
  total: number; overallScore: number | null; nps: NPS | null;
  questions: {
    key: string; label: string; type: string; isNPS: boolean;
    avg?: number | null; yesPct?: number | null; yesCount?: number; noCount?: number; count: number;
  }[];
}

function formatHours(h: number) {
  if (h < 1) return `${Math.round(h * 60)}m`;
  if (h < 24) return `${Math.round(h)}h`;
  return `${(h / 24).toFixed(1)}d`;
}

function NPSCard({ nps }: { nps: NPS }) {
  const scoreColor = nps.npsScore >= 50 ? 'var(--success)' : nps.npsScore >= 0 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div className="gh-card p-5 mb-5">
      <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Net Promoter Score (NPS)</h3>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="text-center">
          <div className="text-5xl font-semibold font-mono-dm" style={{ color: scoreColor }}>
            {nps.npsScore > 0 ? '+' : ''}{nps.npsScore}
          </div>
          <div className="text-xs mt-1 font-mono-dm" style={{ color: 'var(--text-muted)' }}>NPS Score</div>
          <div className="text-xs mt-0.5" style={{ color: 'var(--text-dim)' }}>{nps.total} responses</div>
        </div>
        <div className="flex-1 space-y-3 w-full">
          {[
            { label: 'Promoters',  count: nps.promoters,  pct: nps.promoterPct,  color: 'var(--success)', sub: '9–10' },
            { label: 'Passives',   count: nps.passives,   pct: nps.passivePct,   color: 'var(--warning)', sub: '7–8' },
            { label: 'Detractors', count: nps.detractors, pct: nps.detractorPct, color: 'var(--danger)',  sub: '0–6' },
          ].map((seg) => (
            <div key={seg.label}>
              <div className="flex justify-between text-xs mb-1">
                <span style={{ color: 'var(--text-muted)' }}>
                  {seg.label} <span className="font-mono-dm" style={{ color: 'var(--text-dim)' }}>({seg.sub})</span>
                </span>
                <span className="font-mono-dm font-semibold" style={{ color: seg.color }}>
                  {seg.count} · {seg.pct}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-3)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${seg.pct}%`, background: seg.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [tab,  setTab]  = useState<'complaints' | 'feedback'>('complaints');
  const [user, setUser] = useState<Partial<TokenPayload> | null>(null);

  // Complaints state
  const [cData,    setCData]    = useState<AnalyticsData | null>(null);
  const [cLoading, setCLoading] = useState(true);
  const [cBiz,     setCBiz]     = useState('');
  const [cLoc,     setCLoc]     = useState('');
  const [cLocs,    setCLocs]    = useState<{ slug: string; name: string }[]>([]);

  // Feedback state
  const [fData,    setFData]    = useState<FeedbackAnalytics | null>(null);
  const [fLoading, setFLoading] = useState(false);
  const [fBiz,     setFBiz]     = useState('qsr');
  const [fLoc,     setFLoc]     = useState('');
  const [fLocs,    setFLocs]    = useState<{ slug: string; name: string }[]>([]);

  // Leaderboard
  const [leaderboard, setLeaderboard] = useState<{ location: string; business: string; count: number }[]>([]);

  // Fetch current user and set initial scope
  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => {
      setUser(d.user);
      if (d.user?.role === 'business_head' && d.user?.business) {
        setCBiz(d.user.business);
        // Only set feedback biz if it's a feedback-capable business
        if (FEEDBACK_BUSINESSES.includes(d.user.business)) setFBiz(d.user.business);
      }
    });
  }, []);

  // Complaint locations
  useEffect(() => {
    if (!cBiz) { setCLocs([]); setCLoc(''); return; }
    fetch(`/api/locations?business=${cBiz}`).then((r) => r.json()).then((d) => setCLocs(d.locations || []));
    if (user?.role !== 'business_head') setCLoc('');
  }, [cBiz, user?.role]);

  // Feedback locations
  useEffect(() => {
    if (!fBiz) return;
    fetch(`/api/locations?business=${fBiz}`).then((r) => r.json()).then((d) => setFLocs(d.locations || []));
    if (user?.role !== 'business_head') setFLoc('');
  }, [fBiz, user?.role]);

  // Fetch complaint analytics
  useEffect(() => {
    setCLoading(true);
    const p = new URLSearchParams();
    if (cBiz) p.set('business', cBiz);
    if (cLoc) p.set('location', cLoc);
    fetch(`/api/analytics?${p}`)
      .then((r) => r.json()).then((d) => { setCData(d); setCLoading(false); })
      .catch(() => setCLoading(false));
  }, [cBiz, cLoc]);

  // Leaderboard
  useEffect(() => {
    fetch('/api/analytics/leaderboard').then((r) => r.json()).then((d) => setLeaderboard(d.leaderboard || [])).catch(() => {});
  }, []);

  // Fetch feedback analytics
  useEffect(() => {
    if (tab !== 'feedback') return;
    setFLoading(true);
    const p = new URLSearchParams({ business: fBiz });
    if (fLoc) p.set('location', fLoc);
    fetch(`/api/analytics/feedback?${p}`)
      .then((r) => r.json()).then((d) => { setFData(d); setFLoading(false); })
      .catch(() => setFLoading(false));
  }, [tab, fBiz, fLoc]);

  const role            = user?.role;
  const isBranchManager = role === 'branch_manager';
  const isBusinessHead  = role === 'business_head';
  const isAdminOrAbove  = role === 'admin' || role === 'superadmin';

  const chartData      = cData?.categoryBreakdown?.map((c) => ({ name: CAT_LABELS[c._id] || c._id, count: c.count })) || [];
  const trendChartData = (cData?.trendData || []).map((t) => ({ label: `W${t._id.week}`, count: t.count }));
  const resolvedMap: Record<string, { avgHours: number; count: number }> = {};
  cData?.resolvedComplaints?.forEach((r) => { resolvedMap[r._id ?? 'none'] = r; });

  return (
    <div className="p-6 lg:p-8 max-w-5xl animate-fadeIn">
      <div className="mb-6">
        <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text)' }}>Analytics</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Data insights across all business units</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 rounded-lg mb-6 w-fit" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
        {(['complaints', 'feedback'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-all duration-150"
            style={{ background: tab === t ? 'var(--accent)' : 'transparent', color: tab === t ? '#fff' : 'var(--text-muted)' }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── COMPLAINTS TAB ── */}
      {tab === 'complaints' && (
        <>
          {/* Filters — role aware */}
          {!isBranchManager && (
            <div className="gh-card p-4 mb-5">
              <div className="flex flex-wrap gap-3 items-end">
                {isAdminOrAbove && (
                  <div className="flex flex-col gap-1">
                    <label className="gh-label">BUSINESS</label>
                    <select value={cBiz} onChange={(e) => setCBiz(e.target.value)} className="gh-input text-xs w-36">
                      <option value="">All</option>
                      {BUSINESSES_ALL.map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
                    </select>
                  </div>
                )}
                {isBusinessHead && (
                  <div className="flex flex-col gap-1">
                    <label className="gh-label">BUSINESS</label>
                    <div className="gh-input text-xs w-36 font-mono-dm font-semibold" style={{ color: 'var(--accent)', cursor: 'default' }}>
                      {user?.business?.toUpperCase()}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  <label className="gh-label">LOCATION</label>
                  <select value={cLoc} onChange={(e) => setCLoc(e.target.value)} className="gh-input text-xs w-40" disabled={!cBiz}>
                    <option value="">All Locations</option>
                    {cLocs.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                  </select>
                </div>
                <button
                  onClick={() => { if (!isBusinessHead) setCBiz(''); setCLoc(''); }}
                  className="gh-btn gh-btn-ghost text-xs px-3 py-2 self-end">
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* KPI row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
            {[
              { label: 'Total',    value: cData?.totalCount    ?? 0 },
              { label: 'Active',   value: cData?.activeCount   ?? 0 },
              { label: 'Aging',    value: cData?.agingCount    ?? 0 },
              { label: 'Feedback', value: cData?.feedbackCount ?? 0 },
            ].map((s) => (
              <div key={s.label} className="gh-card p-4">
                <div className="text-xs font-mono-dm mb-1" style={{ color: 'var(--text-muted)' }}>{s.label.toUpperCase()}</div>
                <div className="font-semibold font-mono-dm text-lg"
                  style={{ color: s.label === 'Aging' && (s.value as number) > 0 ? 'var(--danger)' : 'var(--text)' }}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            {/* Bar chart */}
            <div className="gh-card p-5">
              <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>By Category</h3>
              {cLoading ? (
                <div className="flex items-center justify-center h-48 gap-2" style={{ color: 'var(--text-muted)' }}>
                  <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                </div>
              ) : chartData.length === 0 ? (
                <div className="flex items-center justify-center h-48 text-sm" style={{ color: 'var(--text-dim)' }}>No data.</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'DM Mono' }} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,12,52,0.05)' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {chartData.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Trend */}
            <div className="gh-card p-5">
              <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Trend — Last 12 Weeks</h3>
              {trendChartData.length === 0 ? (
                <div className="flex items-center justify-center h-48 text-sm" style={{ color: 'var(--text-dim)' }}>No trend data.</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={trendChartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'DM Mono' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2} dot={{ fill: 'var(--accent)', r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Avg resolution time */}
            <div className="gh-card p-5">
              <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Avg. Resolution Time</h3>
              <div className="grid grid-cols-2 gap-3">
                {[null, 'low', 'medium', 'high'].map((sev) => {
                  const key = sev ?? 'none';
                  const d   = resolvedMap[key];
                  return (
                    <div key={key} className="text-center p-3 rounded-lg" style={{ background: 'var(--bg-3)' }}>
                      <div className="text-xs font-mono-dm mb-1 capitalize" style={{ color: 'var(--text-muted)' }}>{sev ?? 'unset'}</div>
                      <div className="text-xl font-semibold font-mono-dm" style={{ color: 'var(--text)' }}>{d ? formatHours(d.avgHours) : '—'}</div>
                      {d && <div className="text-xs mt-0.5" style={{ color: 'var(--text-dim)' }}>{d.count} resolved</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Leaderboard — hidden for branch manager */}
            {!isBranchManager && (
              <div className="gh-card p-5">
                <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Top Locations by Volume</h3>
                {leaderboard.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-dim)' }}>No data yet.</p>
                ) : (
                  <div className="space-y-2">
                    {leaderboard.slice(0, 8).map((loc, i) => (
                      <div key={`${loc.business}-${loc.location}`} className="flex items-center gap-3">
                        <span className="font-mono-dm text-xs w-5 text-right shrink-0" style={{ color: 'var(--text-dim)' }}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-dm text-xs px-1 rounded" style={{ background: 'var(--accent-dim)', color: 'var(--accent)' }}>
                              {loc.business.toUpperCase()}
                            </span>
                            <span className="text-xs truncate" style={{ color: 'var(--text)' }}>{loc.location}</span>
                          </div>
                          <div className="gh-progress-track mt-1">
                            <div className="gh-progress-fill" style={{ width: `${Math.round((loc.count / (leaderboard[0]?.count || 1)) * 100)}%` }} />
                          </div>
                        </div>
                        <span className="font-mono-dm text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>{loc.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── FEEDBACK TAB ── */}
      {tab === 'feedback' && (
        <>
          {/* Filters — role aware */}
          {!isBranchManager && (
            <div className="gh-card p-4 mb-5">
              <div className="flex flex-wrap gap-3 items-end">
                {isAdminOrAbove && (
                  <div className="flex flex-col gap-1">
                    <label className="gh-label">BUSINESS</label>
                    <select value={fBiz} onChange={(e) => setFBiz(e.target.value)} className="gh-input text-xs w-36">
                      {FEEDBACK_BUSINESSES.map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
                    </select>
                  </div>
                )}
                {isBusinessHead && (
                  <div className="flex flex-col gap-1">
                    <label className="gh-label">BUSINESS</label>
                    <div className="gh-input text-xs w-36 font-mono-dm font-semibold" style={{ color: 'var(--accent)', cursor: 'default' }}>
                      {fBiz.toUpperCase()}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  <label className="gh-label">LOCATION</label>
                  <select value={fLoc} onChange={(e) => setFLoc(e.target.value)} className="gh-input text-xs w-40">
                    <option value="">All Locations</option>
                    {fLocs.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                  </select>
                </div>
                <button
                  onClick={() => { if (!isBusinessHead) setFBiz('qsr'); setFLoc(''); }}
                  className="gh-btn gh-btn-ghost text-xs px-3 py-2 self-end">
                  Clear
                </button>
              </div>
            </div>
          )}

          {fLoading ? (
            <div className="flex items-center justify-center py-20 gap-2" style={{ color: 'var(--text-muted)' }}>
              <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
              Loading…
            </div>
          ) : !fData || fData.total === 0 ? (
            <div className="gh-card p-10 text-center text-sm" style={{ color: 'var(--text-dim)' }}>No feedback data for this filter.</div>
          ) : (
            <>
              {/* Score cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-5">
                <div className="gh-card p-4 text-center">
                  <div className="text-xs font-mono-dm mb-1" style={{ color: 'var(--text-muted)' }}>RESPONSES</div>
                  <div className="text-3xl font-semibold font-mono-dm" style={{ color: 'var(--text)' }}>{fData.total}</div>
                </div>
                <div className="gh-card p-4 text-center">
                  <div className="text-xs font-mono-dm mb-1" style={{ color: 'var(--text-muted)' }}>OVERALL SCORE</div>
                  <div className="text-3xl font-semibold font-mono-dm"
                    style={{ color: fData.overallScore && fData.overallScore >= 7 ? 'var(--success)' : fData.overallScore && fData.overallScore >= 5 ? 'var(--warning)' : 'var(--danger)' }}>
                    {fData.overallScore ?? '—'}<span className="text-base">/10</span>
                  </div>
                </div>
                <div className="gh-card p-4 text-center">
                  <div className="text-xs font-mono-dm mb-1" style={{ color: 'var(--text-muted)' }}>NPS SCORE</div>
                  <div className="text-3xl font-semibold font-mono-dm"
                    style={{ color: fData.nps && fData.nps.npsScore >= 50 ? 'var(--success)' : fData.nps && fData.nps.npsScore >= 0 ? 'var(--warning)' : 'var(--danger)' }}>
                    {fData.nps ? `${fData.nps.npsScore > 0 ? '+' : ''}${fData.nps.npsScore}` : '—'}
                  </div>
                </div>
              </div>

              {fData.nps && fData.nps.total > 0 && <NPSCard nps={fData.nps} />}

              {/* Per-question breakdown */}
              <div className="gh-card overflow-hidden">
                <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
                  <h3 className="font-medium text-sm" style={{ color: 'var(--text)' }}>Question Breakdown</h3>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {(FEEDBACK_QUESTIONS[fBiz] || []).map((q, i) => {
                    const stat = fData.questions.find((s) => s.key === q.key);
                    if (!stat || q.type === 'text') return null;
                    return (
                      <div key={q.key} className="px-5 py-4">
                        <div className="flex items-start gap-2 mb-3">
                          <span className="font-mono-dm text-xs shrink-0 mt-0.5" style={{ color: 'var(--text-dim)' }}>
                            {String(i + 1).padStart(2, '0')}.
                          </span>
                          <p className="text-xs leading-relaxed flex-1" style={{ color: 'var(--text-muted)' }}>{q.label}</p>
                          {q.isNPS && (
                            <span className="gh-badge text-xs shrink-0"
                              style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                              NPS
                            </span>
                          )}
                        </div>
                        {q.type === 'scale' && stat.avg !== null && stat.avg !== undefined && (
                          <div className="ml-6">
                            <div className="flex items-center gap-3 mb-1.5">
                              <div className="gh-progress-track flex-1">
                                <div className="gh-progress-fill" style={{ width: `${(stat.avg / 10) * 100}%` }} />
                              </div>
                              <span className="font-mono-dm text-sm font-semibold w-12 text-right" style={{ color: 'var(--accent)' }}>
                                {stat.avg}/10
                              </span>
                            </div>
                            <span className="text-xs" style={{ color: 'var(--text-dim)' }}>{stat.count} responses</span>
                          </div>
                        )}
                        {q.type === 'boolean' && stat.yesPct !== null && stat.yesPct !== undefined && (
                          <div className="ml-6">
                            <div className="flex items-center gap-3 mb-1.5">
                              <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-3)' }}>
                                <div className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${stat.yesPct}%`, background: stat.yesPct >= 50 ? 'var(--success)' : 'var(--danger)' }} />
                              </div>
                              <span className="font-mono-dm text-sm font-semibold w-12 text-right"
                                style={{ color: stat.yesPct >= 50 ? 'var(--success)' : 'var(--danger)' }}>
                                {stat.yesPct}%
                              </span>
                            </div>
                            <div className="flex gap-3 text-xs" style={{ color: 'var(--text-dim)' }}>
                              <span style={{ color: 'var(--success)' }}>✓ Yes: {stat.yesCount}</span>
                              <span style={{ color: 'var(--danger)' }}>✗ No: {stat.noCount}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
