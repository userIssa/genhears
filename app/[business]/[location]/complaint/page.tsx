'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BUSINESS_LABELS, getCategoriesForBusiness } from '@/lib/categories';

type Step = 'form' | 'contact' | 'success';
type PageState = 'loading' | 'ready' | 'invalid';

export default function ComplaintPage() {
  const params = useParams();
  const business = (params.business as string)?.toLowerCase();
  const location  = (params.location  as string)?.toLowerCase();

  const [pageState, setPageState]   = useState<PageState>('loading');
  const [locationName, setLocationName] = useState('');
  const [step, setStep]             = useState<Step>('form');
  const [submittedId, setSubmittedId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg]     = useState('');

  // Form step fields
  const [category,    setCategory]    = useState('');
  const [description, setDescription] = useState('');
  const [type,        setType]        = useState<'complaint' | 'feedback'>('complaint');

  // Contact step fields
  const [name,    setName]    = useState('');
  const [contact, setContact] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  useEffect(() => {
    fetch(`/api/locations?business=${business}`)
      .then((r) => r.json())
      .then((d) => {
        const match = d.locations?.find((l: { slug: string; name: string }) => l.slug === location);
        if (match) { setLocationName(match.name); setPageState('ready'); }
        else setPageState('invalid');
      })
      .catch(() => setPageState('invalid'));
  }, [business, location]);

  const handleSubmit = async () => {
    if (!category) { setErrorMsg('Please select a category.'); return; }
    if (!description.trim()) { setErrorMsg('Please describe the issue.'); return; }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ business, location, category, description, type }),
      });
      if (res.status === 429) { setErrorMsg('Too many submissions. Please wait 15 minutes.'); setSubmitting(false); return; }
      if (!res.ok) { const d = await res.json(); setErrorMsg(d.error || 'Submission failed.'); setSubmitting(false); return; }
      const d = await res.json();
      setSubmittedId(d.id);
      setStep('contact');
    } catch { setErrorMsg('Network error. Please try again.'); }
    finally { setSubmitting(false); }
  };

  const handleContactSave = async () => {
    if (!name && !contact) { setStep('success'); return; }
    setSavingContact(true);
    await fetch(`/api/complaints/${submittedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name || undefined, contact: contact || undefined }),
    }).catch(() => {});
    setSavingContact(false);
    setStep('success');
  };

  const categories = getCategoriesForBusiness(business);
  const businessLabel = BUSINESS_LABELS[business] || business?.toUpperCase();

  if (pageState === 'loading') return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  );

  if (pageState === 'invalid') return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="gh-card p-8 max-w-sm w-full text-center animate-fadeIn">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Invalid location.</p>
        <Link href={`/${business}/${location}`} className="gh-btn gh-btn-ghost text-xs mt-4">← Back</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header className="border-b px-6 py-4 flex items-center justify-between" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
        <div className="flex items-center gap-3">
          <Link href={`/${business}/${location}`} className="p-1.5 rounded-lg gh-btn-ghost" style={{ border: '1px solid var(--border)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          </Link>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-dm text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--accent-border)' }}>{business?.toUpperCase()}</span>
              <span style={{ color: 'var(--text-dim)' }}>/</span>
              <span className="font-mono-dm text-xs" style={{ color: 'var(--text-muted)' }}>{location}</span>
            </div>
            <p className="font-semibold text-sm mt-0.5" style={{ color: 'var(--text)' }}>{businessLabel} · {locationName}</p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-start justify-center p-6 pt-10">
        <div className="w-full max-w-xl">

          {/* ── STEP 1: FORM ── */}
          {step === 'form' && (
            <div className="gh-card p-7 animate-fadeIn">
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Submit a Complaint</h2>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Your submission is anonymous. Fields marked <span style={{ color: 'var(--accent)' }}>*</span> are required.</p>
              </div>

              {/* Type toggle */}
              <div className="mb-5">
                <label className="gh-label">TYPE</label>
                <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                  {(['complaint', 'feedback'] as const).map((t) => (
                    <button key={t} onClick={() => setType(t)} className="flex-1 py-2.5 text-sm font-semibold capitalize transition-all duration-150"
                      style={{ background: type === t ? 'var(--accent)' : 'var(--bg-3)', color: type === t ? '#fff' : 'var(--text-muted)' }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div className="mb-5">
                <label className="gh-label">CATEGORY <span style={{ color: 'var(--accent)' }}>*</span></label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="gh-input">
                  <option value="">Select a category…</option>
                  {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              {/* Description */}
              <div className="mb-6">
                <label className="gh-label">DESCRIPTION <span style={{ color: 'var(--accent)' }}>*</span></label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue in detail…" maxLength={2000} rows={5} className="gh-input resize-none" />
                <div className="flex justify-end mt-1">
                  <span className="text-xs font-mono-dm" style={{ color: description.length > 1800 ? 'var(--warning)' : 'var(--text-dim)' }}>
                    {description.length}/2000
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 px-4 py-3 rounded-lg text-sm" style={{ background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(204,10,42,0.2)' }}>
                  {errorMsg}
                </div>
              )}

              <button onClick={handleSubmit} disabled={submitting} className="gh-btn gh-btn-primary w-full py-3">
                {submitting ? <><div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: '#fff', borderTopColor: 'transparent' }} /> Submitting…</> : 'Submit'}
              </button>
              <p className="text-center text-xs mt-3" style={{ color: 'var(--text-dim)' }}>Max 5 submissions per 15 minutes per device.</p>
            </div>
          )}

          {/* ── STEP 2: CONTACT ── */}
          {step === 'contact' && (
            <div className="gh-card p-7 animate-fadeInScale">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-5" style={{ background: 'var(--success-dim)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Complaint Received</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                Would you like to be notified when your report has been resolved? Drop your details below — both fields are optional.
              </p>

              <div className="mb-4">
                <label className="gh-label">NAME <span style={{ color: 'var(--text-dim)' }}>(optional)</span></label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Your name" className="gh-input" />
              </div>

              <div className="mb-6">
                <label className="gh-label">CONTACT <span style={{ color: 'var(--text-dim)' }}>(optional)</span></label>
                <input type="text" value={contact} onChange={(e) => setContact(e.target.value)}
                  placeholder="Phone number or email" className="gh-input" />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={handleContactSave} disabled={savingContact} className="gh-btn gh-btn-primary flex-1 py-2.5">
                  {savingContact ? 'Saving…' : 'Save & Continue'}
                </button>
                <button onClick={() => setStep('success')} className="gh-btn gh-btn-ghost flex-1 py-2.5">
                  Skip
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: SUCCESS ── */}
          {step === 'success' && (
            <div className="gh-card p-10 text-center animate-fadeInScale">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5 animate-pulse-red" style={{ background: 'var(--accent-dim)', border: '2px solid var(--accent-border)' }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--text)' }}>All Done</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                Your {type} has been logged and will be reviewed by our team. Thank you for reaching out.
              </p>
              <button onClick={() => { setStep('form'); setCategory(''); setDescription(''); setName(''); setContact(''); setSubmittedId(''); }}
                className="gh-btn gh-btn-ghost">
                Submit another
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
