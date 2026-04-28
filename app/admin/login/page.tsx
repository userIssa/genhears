'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function AdminLoginPage() {
  const router   = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const handleLogin = async () => {
    if (!username || !password) { setError('Enter credentials.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error || 'Login failed.'); setLoading(false); return; }
      router.push('/admin'); router.refresh();
    } catch { setError('Network error.'); setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="absolute top-4 right-4"><ThemeToggle /></div>

      <div className="w-full max-w-sm animate-fadeIn">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/genesis-logo.png" alt="Genesis Group" width={160} height={107} style={{ objectFit: 'contain' }} priority />
        </div>

        <div className="gh-card p-7">
          <div className="mb-5">
            <h1 className="font-semibold text-base" style={{ color: 'var(--text)' }}>Admin Console</h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Sign in to your account</p>
          </div>

          <div className="mb-4">
            <label className="gh-label">USERNAME</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className="gh-input" placeholder="username" autoComplete="username" />
          </div>
          <div className="mb-6">
            <label className="gh-label">PASSWORD</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className="gh-input" placeholder="••••••••" autoComplete="current-password" />
          </div>

          {error && (
            <div className="mb-4 text-sm px-3 py-2.5 rounded-lg"
              style={{ background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(204,10,42,0.2)' }}>
              {error}
            </div>
          )}

          <button onClick={handleLogin} disabled={loading} className="gh-btn gh-btn-primary w-full py-3">
            {loading
              ? <div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: '#fff', borderTopColor: 'transparent' }} />
              : 'Sign in'}
          </button>
        </div>

        <p className="text-center text-xs mt-4" style={{ color: 'var(--text-dim)' }}>
          GenHears · Complaint Management System
        </p>
      </div>
    </div>
  );
}
