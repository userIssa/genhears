'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BUSINESS_LABELS } from '@/lib/categories';

function businessHasFeedback(business: string) {
  return ['qsr', 'cinema', 'hotel'].includes(business);
}

type PageState = 'loading' | 'valid' | 'invalid';

export default function LocationLandingPage() {
  const params   = useParams();
  const business = (params.business as string)?.toLowerCase();
  const location = (params.location  as string)?.toLowerCase();

  const [state, setState]           = useState<PageState>('loading');
  const [locationName, setLocationName] = useState('');

  useEffect(() => {
    if (!business || !location) { setState('invalid'); return; }
    fetch(`/api/locations?business=${business}`)
      .then((r) => r.json())
      .then((d) => {
        const match = d.locations?.find((l: { slug: string; name: string }) => l.slug === location);
        if (match) { setLocationName(match.name); setState('valid'); }
        else setState('invalid');
      })
      .catch(() => setState('invalid'));
  }, [business, location]);

  if (state === 'loading') return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  );

  if (state === 'invalid') return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="gh-card p-8 max-w-sm w-full text-center animate-fadeIn">
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--danger-dim)' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </div>
        <h1 className="font-semibold text-base mb-2" style={{ color: 'var(--text)' }}>Location Not Found</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          <code className="font-mono-dm text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-3)', color: 'var(--accent)' }}>
            /{business}/{location}
          </code>{' '}does not match any active location.
        </p>
      </div>
    </div>
  );

  const showFeedback  = businessHasFeedback(business);
  const businessLabel = BUSINESS_LABELS[business] || business?.toUpperCase();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      <header className="border-b px-6 py-4 flex items-center justify-between" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
        <div className="flex items-center gap-3">
          <Image src="/genesis-logo.png" alt="Genesis Group" width={90} height={60} style={{ objectFit: 'contain' }} />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>
                {business?.toUpperCase()}
              </span>
              <span style={{ color: 'var(--text-dim)' }}>/</span>
              <span className="font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{location}</span>
            </div>
            <p className="font-semibold text-sm mt-0.5" style={{ color: 'var(--text)' }}>{businessLabel} · {locationName}</p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 gap-5">
        <div className="text-center mb-2 animate-fadeIn">
          <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--text)' }}>How can we help?</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Choose an option below. All submissions are anonymous.</p>
        </div>

        <div className={`grid gap-4 w-full max-w-lg stagger animate-fadeIn ${showFeedback ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-sm'}`}>
          <Link href={`/${business}/${location}/complaint`}
            className="gh-card gh-card-hover p-6 flex flex-col gap-3 cursor-pointer transition-all duration-200">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'var(--danger-dim)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-sm mb-1" style={{ color: 'var(--text)' }}>Submit a Complaint</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>Report an issue or problem you experienced.</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium mt-auto" style={{ color: 'var(--accent)' }}>
              Get started <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
          </Link>

          {showFeedback && (
            <Link href={`/${business}/${location}/feedback`}
              className="gh-card gh-card-hover p-6 flex flex-col gap-3 cursor-pointer transition-all duration-200">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'var(--success-dim)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
              </div>
              <div>
                <h2 className="font-semibold text-sm mb-1" style={{ color: 'var(--text)' }}>Share Feedback</h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>Tell us about your experience. Help us improve.</p>
              </div>
              <div className="flex items-center gap-1 text-xs font-medium mt-auto" style={{ color: 'var(--accent)' }}>
                Get started <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </div>
            </Link>
          )}
        </div>
      </main>

      <footer className="text-center py-4 text-xs" style={{ color: 'var(--text-dim)' }}>Powered by GenHears</footer>
    </div>
  );
}
