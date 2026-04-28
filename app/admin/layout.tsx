'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { TokenPayload } from '@/lib/auth';

const BASE_NAV = [
  { href: '/admin',            label: 'Dashboard',  roles: ['superadmin','admin','business_head','branch_manager'], icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg> },
  { href: '/admin/complaints', label: 'Complaints', roles: ['superadmin','admin','business_head','branch_manager'], icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> },
  { href: '/admin/feedback',   label: 'Feedback',   roles: ['superadmin','admin','business_head','branch_manager'], icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg> },
  { href: '/admin/analytics',  label: 'Analytics',  roles: ['superadmin','admin','business_head','branch_manager'], icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
  { href: '/admin/superadmin', label: 'Management', roles: ['superadmin'], icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> },
];

const ROLE_LABELS: Record<string, string> = {
  superadmin:     'Super Admin',
  admin:          'Admin',
  business_head:  'Business Head',
  branch_manager: 'Branch Manager',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [checked, setChecked]         = useState(false);
  const [user, setUser]               = useState<Partial<TokenPayload> | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname === '/admin/login') { setChecked(true); return; }
    fetch('/api/auth/me')
      .then((r) => {
        if (r.status === 401) { router.replace('/admin/login'); return null; }
        return r.json();
      })
      .then((d) => { if (d) { setUser(d.user); setChecked(true); } })
      .catch(() => setChecked(true));
  }, [pathname, router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
  };

  if (pathname === '/admin/login') return <>{children}</>;

  if (!checked) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="w-5 h-5 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  );

  const visibleNav = BASE_NAV.filter((item) => !user?.role || item.roles.includes(user.role));

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col w-56 border-r transition-transform duration-200 lg:translate-x-0 lg:static lg:flex ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>

        {/* Logo */}
        <div className="flex items-center justify-center px-4 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <Image src="/genesis-logo.png" alt="Genesis Group" width={130} height={87} style={{ objectFit: 'contain' }} priority />
        </div>

        {/* User info */}
        <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="text-xs font-medium truncate mb-1" style={{ color: 'var(--text)' }}>{user?.name || 'Admin'}</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {user?.role && (
              <span className="gh-badge text-xs" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
            )}
            {user?.business && (
              <span className="font-mono-dm text-xs" style={{ color: 'var(--text-dim)' }}>
                {user.business.toUpperCase()}{user.location ? ` / ${user.location}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {visibleNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-100"
                style={{
                  background:  active ? 'var(--accent-dim)' : 'transparent',
                  color:       active ? 'var(--accent)' : 'var(--text-muted)',
                  borderLeft:  active ? '2px solid var(--accent)' : '2px solid transparent',
                  fontWeight:  active ? 600 : 400,
                }}>
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-4 border-t space-y-1" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Theme</span>
            <ThemeToggle />
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm w-full transition-all duration-100"
            style={{ color: 'var(--text-muted)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 lg:hidden" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center gap-3 px-4 py-3 border-b lg:hidden" style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>
          <button onClick={() => setSidebarOpen(true)} className="p-1" style={{ color: 'var(--text-muted)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          <Image src="/genesis-logo.png" alt="Genesis Group" width={80} height={53} style={{ objectFit: 'contain' }} />
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
