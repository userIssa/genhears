'use client';

import { useEffect, useState, useCallback } from 'react';

type Tab = 'users' | 'locations' | 'businesses';

interface User {
  _id: string; username: string; name: string; role: string;
  business?: string; location?: string; active: boolean; createdAt: string;
}
interface Location { _id: string; business: string; slug: string; name: string; active: boolean; }
interface Business { _id: string; slug: string; name: string; active: boolean; }

const ROLES = ['admin', 'business_head', 'branch_manager'];
const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Super Admin', admin: 'Admin',
  business_head: 'Business Head', branch_manager: 'Branch Manager',
};

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── USER FORM ──────────────────────────────────────────────────
function UserForm({ onSave, businesses }: {
  onSave: () => void;
  businesses: Business[];
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name,     setName]     = useState('');
  const [role,     setRole]     = useState('admin');
  const [business, setBusiness] = useState('');
  const [location, setLocation] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');

  useEffect(() => {
    if (!business) { setLocations([]); setLocation(''); return; }
    fetch(`/api/locations?business=${business}&all=true`)
      .then((r) => r.json()).then((d) => setLocations(d.locations || []));
    setLocation('');
  }, [business]);

  const needsBusiness = role === 'business_head' || role === 'branch_manager';
  const needsLocation = role === 'branch_manager';

  const handleSave = async () => {
    if (!username || !password || !name) { setError('Username, password and name are required.'); return; }
    if (needsBusiness && !business)      { setError('Business is required for this role.'); return; }
    if (needsLocation && !location)      { setError('Location is required for branch manager.'); return; }
    setSaving(true); setError('');
    const res = await fetch('/api/users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, name, role, business: business || undefined, location: location || undefined }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) { setError(d.error || 'Failed to create user.'); return; }
    setUsername(''); setPassword(''); setName(''); setRole('admin'); setBusiness(''); setLocation('');
    onSave();
  };

  return (
    <div className="gh-card p-5 mb-5">
      <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Add New User</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="gh-label">NAME</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="gh-input" placeholder="Full name" />
        </div>
        <div>
          <label className="gh-label">USERNAME</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} className="gh-input" placeholder="login username" />
        </div>
        <div>
          <label className="gh-label">PASSWORD</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="gh-input" placeholder="••••••••" />
        </div>
        <div>
          <label className="gh-label">ROLE</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="gh-input">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </div>
        {needsBusiness && (
          <div>
            <label className="gh-label">BUSINESS</label>
            <select value={business} onChange={(e) => setBusiness(e.target.value)} className="gh-input">
              <option value="">Select business…</option>
              {businesses.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
            </select>
          </div>
        )}
        {needsLocation && (
          <div>
            <label className="gh-label">LOCATION</label>
            <select value={location} onChange={(e) => setLocation(e.target.value)} className="gh-input" disabled={!business}>
              <option value="">Select location…</option>
              {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
            </select>
          </div>
        )}
      </div>
      {error && <p className="text-xs mb-3" style={{ color: 'var(--danger)' }}>{error}</p>}
      <button onClick={handleSave} disabled={saving} className="gh-btn gh-btn-primary">
        {saving ? 'Creating…' : 'Create User'}
      </button>
    </div>
  );
}

// ── LOCATION FORM ──────────────────────────────────────────────
function LocationForm({ onSave, businesses }: { onSave: () => void; businesses: Business[] }) {
  const [business, setBusiness] = useState('');
  const [slug,     setSlug]     = useState('');
  const [name,     setName]     = useState('');
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');

  const handleSave = async () => {
    if (!business || !slug || !name) { setError('All fields are required.'); return; }
    setSaving(true); setError('');
    const res = await fetch('/api/locations', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ business, slug: slug.toLowerCase().replace(/\s+/g, '-'), name }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) { setError(d.error || 'Failed.'); return; }
    setBusiness(''); setSlug(''); setName('');
    onSave();
  };

  return (
    <div className="gh-card p-5 mb-5">
      <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Add New Location</h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
        <div>
          <label className="gh-label">BUSINESS</label>
          <select value={business} onChange={(e) => setBusiness(e.target.value)} className="gh-input">
            <option value="">Select…</option>
            {businesses.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </div>
        <div>
          <label className="gh-label">SLUG (URL key)</label>
          <input value={slug} onChange={(e) => setSlug(e.target.value)} className="gh-input" placeholder="e.g. lagos-vi" />
        </div>
        <div>
          <label className="gh-label">DISPLAY NAME</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="gh-input" placeholder="e.g. Lagos VI" />
        </div>
      </div>
      {error && <p className="text-xs mb-3" style={{ color: 'var(--danger)' }}>{error}</p>}
      <button onClick={handleSave} disabled={saving} className="gh-btn gh-btn-primary">
        {saving ? 'Adding…' : 'Add Location'}
      </button>
    </div>
  );
}

// ── BUSINESS FORM ──────────────────────────────────────────────
function BusinessForm({ onSave }: { onSave: () => void }) {
  const [slug,   setSlug]   = useState('');
  const [name,   setName]   = useState('');
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const handleSave = async () => {
    if (!slug || !name) { setError('Both fields are required.'); return; }
    setSaving(true); setError('');
    const res = await fetch('/api/businesses', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug.toLowerCase(), name }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) { setError(d.error || 'Failed.'); return; }
    setSlug(''); setName('');
    onSave();
  };

  return (
    <div className="gh-card p-5 mb-5">
      <h3 className="font-medium text-sm mb-4" style={{ color: 'var(--text)' }}>Add New Business</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="gh-label">SLUG</label>
          <input value={slug} onChange={(e) => setSlug(e.target.value)} className="gh-input" placeholder="e.g. bakery" />
        </div>
        <div>
          <label className="gh-label">DISPLAY NAME</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="gh-input" placeholder="e.g. Genesis Bakery" />
        </div>
      </div>
      {error && <p className="text-xs mb-3" style={{ color: 'var(--danger)' }}>{error}</p>}
      <button onClick={handleSave} disabled={saving} className="gh-btn gh-btn-primary">
        {saving ? 'Adding…' : 'Add Business'}
      </button>
    </div>
  );
}

// ── MAIN PAGE ──────────────────────────────────────────────────
export default function SuperadminPage() {
  const [tab,        setTab]        = useState<Tab>('users');
  const [users,      setUsers]      = useState<User[]>([]);
  const [locations,  setLocations]  = useState<Location[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading,    setLoading]    = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [uRes, lRes, bRes] = await Promise.all([
      fetch('/api/users'),
      fetch('/api/locations?all=true'),
      fetch('/api/businesses'),
    ]);
    const [uData, lData, bData] = await Promise.all([uRes.json(), lRes.json(), bRes.json()]);
    setUsers(uData.users || []);
    setLocations(lData.locations || []);
    setBusinesses(bData.businesses || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const toggleUserActive = async (user: User) => {
    await fetch(`/api/users/${user._id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !user.active }),
    });
    fetchAll();
  };

  const toggleLocationActive = async (loc: Location) => {
    await fetch(`/api/locations/${loc._id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !loc.active }),
    });
    fetchAll();
  };

  const toggleBusinessActive = async (biz: Business) => {
    await fetch(`/api/businesses/${biz._id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !biz.active }),
    });
    fetchAll();
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl animate-fadeIn">
      <div className="mb-6">
        <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text)' }}>Management</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Superadmin controls — users, locations, businesses</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg mb-6 w-fit" style={{ background: 'var(--bg-3)', border: '1px solid var(--border)' }}>
        {(['users', 'locations', 'businesses'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-all duration-150"
            style={{ background: tab === t ? 'var(--accent)' : 'transparent', color: tab === t ? '#fff' : 'var(--text-muted)' }}>
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-8" style={{ color: 'var(--text-muted)' }}>
          <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
          Loading…
        </div>
      ) : (
        <>
          {/* ── USERS ── */}
          {tab === 'users' && (
            <>
              <UserForm onSave={fetchAll} businesses={businesses} />
              <div className="gh-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                      {['Name', 'Username', 'Role', 'Scope', 'Created', 'Status', ''].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-mono-dm" style={{ color: 'var(--text-muted)' }}>{h.toUpperCase()}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id} className="border-b gh-table-row" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-3 font-medium text-sm" style={{ color: 'var(--text)' }}>{u.name}</td>
                        <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{u.username}</td>
                        <td className="px-4 py-3">
                          <span className="gh-badge" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>
                          {u.business ? `${u.business.toUpperCase()}${u.location ? ` / ${u.location}` : ''}` : <span style={{ color: 'var(--text-dim)' }}>All</span>}
                        </td>
                        <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{fmt(u.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`gh-badge ${u.active ? 'gh-badge-resolved' : 'gh-badge-high'}`}>
                            {u.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.role !== 'superadmin' && (
                            <button onClick={() => toggleUserActive(u)}
                              className="gh-btn gh-btn-ghost text-xs px-2.5 py-1"
                              style={{ color: u.active ? 'var(--danger)' : 'var(--success)' }}>
                              {u.active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ── LOCATIONS ── */}
          {tab === 'locations' && (
            <>
              <LocationForm onSave={fetchAll} businesses={businesses} />
              <div className="gh-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                      {['Business', 'Slug', 'Display Name', 'Status', ''].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-mono-dm" style={{ color: 'var(--text-muted)' }}>{h.toUpperCase()}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {locations.map((l) => (
                      <tr key={l._id} className="border-b gh-table-row" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-3">
                          <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                            {l.business.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{l.slug}</td>
                        <td className="px-4 py-3 text-sm" style={{ color: 'var(--text)' }}>{l.name}</td>
                        <td className="px-4 py-3">
                          <span className={`gh-badge ${l.active ? 'gh-badge-resolved' : 'gh-badge-high'}`}>
                            {l.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => toggleLocationActive(l)}
                            className="gh-btn gh-btn-ghost text-xs px-2.5 py-1"
                            style={{ color: l.active ? 'var(--danger)' : 'var(--success)' }}>
                            {l.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ── BUSINESSES ── */}
          {tab === 'businesses' && (
            <>
              <BusinessForm onSave={fetchAll} />
              <div className="gh-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                      {['Slug', 'Display Name', 'Status', ''].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-mono-dm" style={{ color: 'var(--text-muted)' }}>{h.toUpperCase()}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {businesses.map((b) => (
                      <tr key={b._id} className="border-b gh-table-row" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-3 font-mono-dm text-xs" style={{ color: 'var(--accent)' }}>{b.slug}</td>
                        <td className="px-4 py-3 text-sm" style={{ color: 'var(--text)' }}>{b.name}</td>
                        <td className="px-4 py-3">
                          <span className={`gh-badge ${b.active ? 'gh-badge-resolved' : 'gh-badge-high'}`}>
                            {b.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => toggleBusinessActive(b)}
                            className="gh-btn gh-btn-ghost text-xs px-2.5 py-1"
                            style={{ color: b.active ? 'var(--danger)' : 'var(--success)' }}>
                            {b.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
