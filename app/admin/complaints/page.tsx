'use client';

import { useEffect, useState, useCallback } from 'react';
import { StatusBadge, SeverityBadge } from '@/components/StatusBadge';
import type { TokenPayload } from '@/lib/auth';

const BUSINESSES_ALL = ['qsr', 'ic', 'cinema', 'hotel', 'icb'];
const STATUSES       = ['open', 'in_review', 'resolved'];
const SEVERITIES     = ['low', 'medium', 'high'];

const CAT_LABELS: Record<string, string> = {
  product_quality: 'Product Quality', inventory: 'Inventory', variance: 'Variance',
  packaging: 'Packaging', delivery_delay: 'Delivery Delay', staff_conduct: 'Staff Conduct',
  facility: 'Facility', others: 'Others',
};

interface Complaint {
  _id: string; business: string; location: string; category: string;
  description: string; type: string; status: string; severity: string | null;
  name?: string; contact?: string; internalNotes?: string; createdAt: string; resolvedAt?: string;
}
interface EditModal {
  complaint: Complaint; status: string; severity: string; internalNotes: string; saving: boolean;
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [total,    setTotal]    = useState(0);
  const [page,     setPage]     = useState(1);
  const [pages,    setPages]    = useState(1);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState<EditModal | null>(null);
  const [user,     setUser]     = useState<Partial<TokenPayload> | null>(null);

  // Filters — only used by admin/superadmin/business_head
  const [fBusiness, setFBusiness] = useState('');
  const [fLocation, setFLocation] = useState('');
  const [fCategory, setFCategory] = useState('');
  const [fStatus,   setFStatus]   = useState('');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo,   setFDateTo]   = useState('');
  const [locations, setLocations] = useState<{ slug: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ value: string; label: string }[]>([]);

  // Fetch current user for role-aware UI
  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((d) => {
      setUser(d.user);
      // Pre-populate business filter for business_head
      if (d.user?.role === 'business_head' && d.user?.business) {
        setFBusiness(d.user.business);
      }
    });
  }, []);

  // Load locations when business filter changes
  useEffect(() => {
    if (!fBusiness) { setLocations([]); setFLocation(''); setCategories([]); setFCategory(''); return; }
    fetch(`/api/locations?business=${fBusiness}`)
      .then((r) => r.json()).then((d) => setLocations(d.locations || []));
    import('@/lib/categories').then(({ getCategoriesForBusiness }) => {
      setCategories(getCategoriesForBusiness(fBusiness));
    });
    if (user?.role !== 'business_head') setFLocation('');
    setFCategory('');
  }, [fBusiness, user?.role]);

  const fetchComplaints = useCallback(async (p = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p), limit: '20' });
    if (fBusiness) params.set('business', fBusiness);
    if (fLocation) params.set('location', fLocation);
    if (fCategory) params.set('category', fCategory);
    if (fStatus)   params.set('status',   fStatus);
    if (fDateFrom) params.set('dateFrom', fDateFrom);
    if (fDateTo)   params.set('dateTo',   fDateTo);
    try {
      const res = await fetch(`/api/complaints?${params}`);
      const d   = await res.json();
      setComplaints(d.complaints || []);
      setTotal(d.pagination?.total || 0);
      setPages(d.pagination?.pages || 1);
      setPage(p);
    } finally { setLoading(false); }
  }, [fBusiness, fLocation, fCategory, fStatus, fDateFrom, fDateTo]);

  useEffect(() => { fetchComplaints(1); }, [fetchComplaints]);

  const openModal = (c: Complaint) =>
    setModal({ complaint: c, status: c.status, severity: c.severity || '', internalNotes: c.internalNotes || '', saving: false });

  const saveModal = async () => {
    if (!modal) return;
    setModal((m) => m && ({ ...m, saving: true }));
    await fetch(`/api/complaints/${modal.complaint._id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: modal.status, severity: modal.severity || null, internalNotes: modal.internalNotes }),
    });
    setModal(null);
    fetchComplaints(page);
  };

  const role = user?.role;
  const isBranchManager  = role === 'branch_manager';
  const isBusinessHead   = role === 'business_head';
  const isAdminOrAbove   = role === 'admin' || role === 'superadmin';

  // Build export URL respecting current filters
  const buildExportUrl = () => {
    const params = new URLSearchParams();
    if (fBusiness) params.set('business', fBusiness);
    if (fLocation) params.set('location', fLocation);
    if (fCategory) params.set('category', fCategory);
    if (fStatus)   params.set('status',   fStatus);
    if (fDateFrom) params.set('dateFrom', fDateFrom);
    if (fDateTo)   params.set('dateTo',   fDateTo);
    return `/api/export/complaints?${params}`;
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl animate-fadeIn">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text)' }}>Complaints</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{total.toLocaleString()} total records</p>
        </div>
        <button onClick={() => window.open(buildExportUrl(), '_blank')} className="gh-btn gh-btn-ghost text-xs gap-1.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          Export CSV
        </button>
      </div>

      {/* Filters — role-aware */}
      {!isBranchManager && (
        <div className="gh-card p-4 mb-5">
          <div className="flex flex-wrap gap-3 items-end">

            {/* Business — locked for business head, open for admin+ */}
            {isAdminOrAbove && (
              <div className="flex flex-col gap-1">
                <label className="gh-label">BUSINESS</label>
                <select value={fBusiness} onChange={(e) => setFBusiness(e.target.value)} className="gh-input text-xs w-36">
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

            {/* Location */}
            <div className="flex flex-col gap-1">
              <label className="gh-label">LOCATION</label>
              <select value={fLocation} onChange={(e) => setFLocation(e.target.value)} className="gh-input text-xs w-40" disabled={!fBusiness}>
                <option value="">All Locations</option>
                {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
              </select>
            </div>

            {/* Category */}
            {isAdminOrAbove && (
              <div className="flex flex-col gap-1">
                <label className="gh-label">CATEGORY</label>
                <select value={fCategory} onChange={(e) => setFCategory(e.target.value)} className="gh-input text-xs w-40" disabled={!fBusiness}>
                  <option value="">All Categories</option>
                  {(categories.length ? categories : Object.entries(CAT_LABELS).map(([value, label]) => ({ value, label }))).map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Status */}
            <div className="flex flex-col gap-1">
              <label className="gh-label">STATUS</label>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="gh-input text-xs w-36">
                <option value="">All Statuses</option>
                {STATUSES.map((s) => <option key={s} value={s} className="capitalize">{s.replace('_', ' ')}</option>)}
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
                setFLocation(''); setFCategory(''); setFStatus(''); setFDateFrom(''); setFDateTo('');
              }}
              className="gh-btn gh-btn-ghost text-xs px-3 py-2 self-end">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Date-only filters for branch manager */}
      {isBranchManager && (
        <div className="gh-card p-4 mb-5">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1">
              <label className="gh-label">STATUS</label>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="gh-input text-xs w-36">
                <option value="">All Statuses</option>
                {STATUSES.map((s) => <option key={s} value={s} className="capitalize">{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="gh-label">FROM</label>
              <input type="date" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} className="gh-input text-xs w-36" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="gh-label">TO</label>
              <input type="date" value={fDateTo} onChange={(e) => setFDateTo(e.target.value)} className="gh-input text-xs w-36" />
            </div>
            <button onClick={() => { setFStatus(''); setFDateFrom(''); setFDateTo(''); }}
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
                {['Business', 'Location', 'Category', 'Type', 'Status', 'Severity', 'Submitter', 'Date', ''].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-mono-dm font-medium" style={{ color: 'var(--text-muted)' }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center">
                  <div className="flex items-center justify-center gap-2" style={{ color: 'var(--text-muted)' }}>
                    <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                    Loading…
                  </div>
                </td></tr>
              ) : complaints.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-sm" style={{ color: 'var(--text-dim)' }}>
                  No complaints match the current filters.
                </td></tr>
              ) : complaints.map((c) => (
                <tr key={c._id} className="border-b gh-table-row" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-3">
                    <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                      {c.business.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{c.location}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--text)' }}>{CAT_LABELS[c.category] || c.category}</td>
                  <td className="px-4 py-3 text-xs capitalize font-mono-dm" style={{ color: 'var(--text-muted)' }}>{c.type}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3"><SeverityBadge severity={c.severity} /></td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {c.name || c.contact
                      ? <span title={c.contact}>{c.name || c.contact}</span>
                      : <span style={{ color: 'var(--text-dim)' }}>—</span>}
                  </td>
                  <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{fmt(c.createdAt)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openModal(c)} className="gh-btn gh-btn-ghost text-xs px-2.5 py-1">Edit</button>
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
              <button disabled={page <= 1}    onClick={() => fetchComplaints(page - 1)} className="gh-btn gh-btn-ghost text-xs px-3 py-1.5">← Prev</button>
              <button disabled={page >= pages} onClick={() => fetchComplaints(page + 1)} className="gh-btn gh-btn-ghost text-xs px-3 py-1.5">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="gh-card p-6 w-full max-w-lg animate-fadeInScale">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h2 className="font-semibold text-base" style={{ color: 'var(--text)' }}>Edit Complaint</h2>
                <p className="text-xs font-mono-dm mt-0.5" style={{ color: 'var(--text-dim)' }}>ID: {modal.complaint._id.slice(-8).toUpperCase()}</p>
              </div>
              <button onClick={() => setModal(null)} style={{ color: 'var(--text-muted)' }}>✕</button>
            </div>

            <div className="mb-5 p-3 rounded-lg text-sm" style={{ background: 'var(--bg-3)', color: 'var(--text-muted)', borderLeft: '3px solid var(--accent)' }}>
              {modal.complaint.description.slice(0, 200)}{modal.complaint.description.length > 200 ? '…' : ''}
            </div>

            {(modal.complaint.name || modal.complaint.contact) && (
              <div className="mb-4 p-3 rounded-lg text-xs" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
                {modal.complaint.name    && <p style={{ color: 'var(--text-muted)' }}><span className="font-mono-dm" style={{ color: 'var(--text-dim)' }}>NAME:</span> {modal.complaint.name}</p>}
                {modal.complaint.contact && <p style={{ color: 'var(--text-muted)' }}><span className="font-mono-dm" style={{ color: 'var(--text-dim)' }}>CONTACT:</span> {modal.complaint.contact}</p>}
              </div>
            )}

            <div className="mb-4">
              <label className="gh-label">STATUS</label>
              <div className="flex gap-2 flex-wrap">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setModal((m) => m && ({ ...m, status: s }))}
                    className="gh-btn text-xs px-3 py-1.5 capitalize"
                    style={{
                      background: modal.status === s ? 'var(--accent-dim)' : 'var(--bg-3)',
                      color:      modal.status === s ? 'var(--accent)' : 'var(--text-muted)',
                      border:     `1.5px solid ${modal.status === s ? 'var(--accent-border)' : 'var(--border)'}`,
                    }}>
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="gh-label">SEVERITY</label>
              <div className="flex gap-2 flex-wrap">
                {['', ...SEVERITIES].map((sv) => (
                  <button key={sv || 'none'} onClick={() => setModal((m) => m && ({ ...m, severity: sv }))}
                    className="gh-btn text-xs px-3 py-1.5 capitalize"
                    style={{
                      background: modal.severity === sv ? 'var(--accent-dim)' : 'var(--bg-3)',
                      color:      modal.severity === sv ? 'var(--accent)' : 'var(--text-muted)',
                      border:     `1.5px solid ${modal.severity === sv ? 'var(--accent-border)' : 'var(--border)'}`,
                    }}>
                    {sv || 'none'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <label className="gh-label">INTERNAL NOTES</label>
              <textarea value={modal.internalNotes}
                onChange={(e) => setModal((m) => m && ({ ...m, internalNotes: e.target.value }))}
                rows={3} placeholder="Admin notes (not visible to submitter)…" className="gh-input resize-none" />
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setModal(null)} className="gh-btn gh-btn-ghost">Cancel</button>
              <button onClick={saveModal} disabled={modal.saving} className="gh-btn gh-btn-primary">
                {modal.saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
