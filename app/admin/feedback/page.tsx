'use client';

import { useEffect, useState, useCallback } from 'react';
import { FEEDBACK_QUESTIONS } from '@/lib/feedbackQuestions';
import type { TokenPayload } from '@/lib/auth';

const FEEDBACK_BUSINESSES = ['qsr', 'cinema', 'hotel'];

interface FeedbackRecord {
  _id: string; business: string; location: string;
  responses: Record<string, number | boolean | string | null>;
  name?: string; contact?: string; createdAt: string;
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ScoreChip({ value }: { value: number }) {
  const color = value >= 8 ? 'var(--success)' : value >= 5 ? 'var(--warning)' : 'var(--danger)';
  const bg    = value >= 8 ? 'var(--success-dim)' : value >= 5 ? 'var(--warning-dim)' : 'var(--danger-dim)';
  return (
    <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded font-semibold"
      style={{ background: bg, color, border: `1px solid ${color}30` }}>
      {value}/10
    </span>
  );
}

function ResponsePreview({ business, responses }: { business: string; responses: Record<string, number | boolean | string | null> }) {
  const questions = FEEDBACK_QUESTIONS[business] || [];
  const scaleQs   = questions.filter((q) => q.type === 'scale' && !q.isNPS);
  const scores    = scaleQs.map((q) => responses[q.key]).filter((v) => typeof v === 'number') as number[];
  const avg       = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
  return avg !== null ? <ScoreChip value={avg} /> : <span style={{ color: 'var(--text-dim)' }}>—</span>;
}

export default function FeedbackAdminPage() {
  const [records,  setRecords]  = useState<FeedbackRecord[]>([]);
  const [total,    setTotal]    = useState(0);
  const [page,     setPage]     = useState(1);
  const [pages,    setPages]    = useState(1);
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState<FeedbackRecord | null>(null);
  const [user,     setUser]     = useState<Partial<TokenPayload> | null>(null);

  const [fBusiness, setFBusiness] = useState('');
  const [fLocation, setFLocation] = useState('');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo,   setFDateTo]   = useState('');
  const [locations, setLocations] = useState<{ slug: string; name: string }[]>([]);

  // Fetch current user
  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => {
      setUser(d.user);
      if (d.user?.role === 'business_head' && d.user?.business) {
        setFBusiness(d.user.business);
      }
    });
  }, []);

  useEffect(() => {
    if (!fBusiness) { setLocations([]); setFLocation(''); return; }
    fetch(`/api/locations?business=${fBusiness}`)
      .then((r) => r.json()).then((d) => setLocations(d.locations || []));
    if (user?.role !== 'business_head') setFLocation('');
  }, [fBusiness, user?.role]);

  const fetchRecords = useCallback(async (p = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: '20' });
    if (fBusiness) params.set('business', fBusiness);
    if (fLocation) params.set('location', fLocation);
    if (fDateFrom) params.set('dateFrom', fDateFrom);
    if (fDateTo)   params.set('dateTo',   fDateTo);
    try {
      const res = await fetch(`/api/feedback?${params}`);
      const d   = await res.json();
      setRecords(d.feedback || []);
      setTotal(d.pagination?.total || 0);
      setPages(d.pagination?.pages || 1);
      setPage(p);
    } finally { setLoading(false); }
  }, [fBusiness, fLocation, fDateFrom, fDateTo]);

  useEffect(() => { fetchRecords(1); }, [fetchRecords]);

  const role            = user?.role;
  const isBranchManager = role === 'branch_manager';
  const isBusinessHead  = role === 'business_head';
  const isAdminOrAbove  = role === 'admin' || role === 'superadmin';

  return (
    <div className="p-6 lg:p-8 max-w-7xl animate-fadeIn">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text)' }}>Feedback</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{total.toLocaleString()} submissions</p>
        </div>
        <button
          onClick={() => {
            const params = new URLSearchParams({ business: fBusiness || 'qsr' });
            if (fLocation) params.set('location', fLocation);
            window.open(`/api/export/feedback?${params}`, '_blank');
          }}
          className="gh-btn gh-btn-ghost text-xs gap-1.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          Export CSV
        </button>
      </div>

      {/* Filters — branch manager gets date only, business head gets locked business + location */}
      {!isBranchManager && (
        <div className="gh-card p-4 mb-5">
          <div className="flex flex-wrap gap-3 items-end">

            {/* Business */}
            {isAdminOrAbove && (
              <div className="flex flex-col gap-1">
                <label className="gh-label">BUSINESS</label>
                <select value={fBusiness} onChange={(e) => setFBusiness(e.target.value)} className="gh-input text-xs w-36">
                  <option value="">All</option>
                  {FEEDBACK_BUSINESSES.map((b) => <option key={b} value={b}>{b.toUpperCase()}</option>)}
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

            {/* Location */}
            <div className="flex flex-col gap-1">
              <label className="gh-label">LOCATION</label>
              <select value={fLocation} onChange={(e) => setFLocation(e.target.value)} className="gh-input text-xs w-40" disabled={!fBusiness}>
                <option value="">All Locations</option>
                {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
              </select>
            </div>

            {/* Date range */}
            <div className="flex flex-col gap-1">
              <label className="gh-label">FROM</label>
              <input type="date" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} className="gh-input text-xs w-36" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="gh-label">TO</label>
              <input type="date" value={fDateTo} onChange={(e) => setFDateTo(e.target.value)} className="gh-input text-xs w-36" />
            </div>

            <button
              onClick={() => {
                if (!isBusinessHead) setFBusiness('');
                setFLocation(''); setFDateFrom(''); setFDateTo('');
              }}
              className="gh-btn gh-btn-ghost text-xs px-3 py-2 self-end">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Branch manager — date only */}
      {isBranchManager && (
        <div className="gh-card p-4 mb-5">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1">
              <label className="gh-label">FROM</label>
              <input type="date" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} className="gh-input text-xs w-36" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="gh-label">TO</label>
              <input type="date" value={fDateTo} onChange={(e) => setFDateTo(e.target.value)} className="gh-input text-xs w-36" />
            </div>
            <button onClick={() => { setFDateFrom(''); setFDateTo(''); }}
              className="gh-btn gh-btn-ghost text-xs px-3 py-2 self-end">Clear</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="gh-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                {['Business', 'Location', 'Avg Score', 'Submitter', 'Date', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-mono-dm font-medium" style={{ color: 'var(--text-muted)' }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center">
                  <div className="flex items-center justify-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                    Loading…
                  </div>
                </td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--text-dim)' }}>
                  No feedback submissions yet.
                </td></tr>
              ) : records.map((r) => (
                <tr key={r._id} className="border-b gh-table-row" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-3">
                    <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded"
                      style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                      {r.business.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{r.location}</td>
                  <td className="px-4 py-3"><ResponsePreview business={r.business} responses={r.responses} /></td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {r.name || r.contact
                      ? <span title={r.contact}>{r.name || r.contact}</span>
                      : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                  </td>
                  <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{fmt(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelected(r)} className="gh-btn gh-btn-ghost text-xs px-2.5 py-1">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <span className="text-xs font-mono-dm" style={{ color: 'var(--text-muted)' }}>Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1}    onClick={() => fetchRecords(page - 1)} className="gh-btn gh-btn-ghost text-xs px-3 py-1.5">← Prev</button>
              <button disabled={page >= pages} onClick={() => fetchRecords(page + 1)} className="gh-btn gh-btn-ghost text-xs px-3 py-1.5">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="gh-card w-full max-w-lg max-h-[85vh] flex flex-col animate-fadeInScale">
            <div className="flex items-start justify-between p-6 border-b" style={{ borderColor: 'var(--border)' }}>
              <div>
                <h2 className="font-semibold text-base" style={{ color: 'var(--text)' }}>Feedback Detail</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded"
                    style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                    {selected.business.toUpperCase()}
                  </span>
                  <span className="font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{selected.location}</span>
                  <span className="font-mono-dm text-xs" style={{ color: 'var(--text-dim)' }}>{fmt(selected.createdAt)}</span>
                </div>
              </div>
              <button onClick={() => setSelected(null)} style={{ color: 'var(--text-muted)' }}>✕</button>
            </div>

            {(selected.name || selected.contact) && (
              <div className="px-6 pt-4 pb-0">
                <div className="p-3 rounded-lg text-xs" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
                  {selected.name    && <p style={{ color: 'var(--text-muted)' }}><span className="font-mono-dm" style={{ color: 'var(--text-dim)' }}>NAME:</span> {selected.name}</p>}
                  {selected.contact && <p style={{ color: 'var(--text-muted)' }}><span className="font-mono-dm" style={{ color: 'var(--text-dim)' }}>CONTACT:</span> {selected.contact}</p>}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {(FEEDBACK_QUESTIONS[selected.business] || []).map((q, i) => {
                const val = selected.responses[q.key];
                if (val === undefined || val === null || val === '') return null;
                return (
                  <div key={q.key} className="pb-4 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-start gap-2 mb-2">
                      <span className="font-mono-dm text-xs mt-0.5 shrink-0" style={{ color: 'var(--text-dim)' }}>
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{q.label}</p>
                    </div>
                    <div className="ml-6">
                      {q.type === 'scale'   && <ScoreChip value={val as number} />}
                      {q.type === 'boolean' && (
                        <span className={`gh-badge ${val ? 'gh-badge-resolved' : 'gh-badge-high'}`}>
                          {val ? 'Yes' : 'No'}
                        </span>
                      )}
                      {q.type === 'text' && <p className="text-sm" style={{ color: 'var(--text)' }}>{val as string}</p>}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-6 pb-5 pt-2">
              <button onClick={() => setSelected(null)} className="gh-btn gh-btn-ghost w-full">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
