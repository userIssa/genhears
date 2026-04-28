'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BUSINESS_LABELS } from '@/lib/categories';
import { FEEDBACK_QUESTIONS, FeedbackQuestion } from '@/lib/feedbackQuestions';

type Step = 'form' | 'contact' | 'success';
type PageState = 'loading' | 'ready' | 'invalid' | 'no-feedback';

function ScaleQuestion({ q, value, onChange }: { q: FeedbackQuestion; value: number | null; onChange: (v: number) => void }) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text)' }}>{q.label}</label>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => onChange(n)}
            className={`gh-rating-btn ${value === n ? 'selected' : ''}`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between mt-1.5 px-0.5">
        <span className="text-xs font-mono-dm" style={{ color: 'var(--text-dim)' }}>{q.lowLabel}</span>
        <span className="text-xs font-mono-dm" style={{ color: 'var(--text-dim)' }}>{q.highLabel}</span>
      </div>
    </div>
  );
}

function BooleanQuestion({ q, value, onChange }: { q: FeedbackQuestion; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text)' }}>{q.label}</label>
      <div className="flex gap-3">
        {[true, false].map((v) => (
          <button key={String(v)} onClick={() => onChange(v)}
            className="gh-btn px-6 py-2.5 text-sm"
            style={{
              background: value === v ? 'var(--accent)' : 'var(--bg-3)',
              color: value === v ? '#fff' : 'var(--text-muted)',
              border: `1.5px solid ${value === v ? 'var(--accent)' : 'var(--border)'}`,
            }}>
            {v ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
    </div>
  );
}

function TextQuestion({ q, value, onChange }: { q: FeedbackQuestion; value: string; onChange: (v: string) => void }) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text)' }}>
        {q.label}
        {!q.required && <span className="ml-2 text-xs font-mono-dm" style={{ color: 'var(--text-dim)' }}>(optional)</span>}
      </label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="Type your response here…" rows={3} maxLength={1000} className="gh-input resize-none" />
    </div>
  );
}

export default function FeedbackPage() {
  const params = useParams();
  const business = (params.business as string)?.toLowerCase();
  const location  = (params.location  as string)?.toLowerCase();

  const [pageState, setPageState] = useState<PageState>('loading');
  const [locationName, setLocationName] = useState('');
  const [step, setStep]         = useState<Step>('form');
  const [submittedId, setSubmittedId] = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [errorMsg, setErrorMsg]       = useState('');
  const [responses, setResponses]     = useState<Record<string, number | boolean | string | null>>({});

  // Contact step
  const [name,    setName]    = useState('');
  const [contact, setContact] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  const questions = FEEDBACK_QUESTIONS[business] || [];

  useEffect(() => {
    if (!FEEDBACK_QUESTIONS[business]) { setPageState('no-feedback'); return; }
    fetch(`/api/locations?business=${business}`)
      .then((r) => r.json())
      .then((d) => {
        const match = d.locations?.find((l: { slug: string; name: string }) => l.slug === location);
        if (match) { setLocationName(match.name); setPageState('ready'); }
        else setPageState('invalid');
      })
      .catch(() => setPageState('invalid'));
  }, [business, location]);

  const setResponse = (key: string, value: number | boolean | string | null) => {
    setResponses((r) => ({ ...r, [key]: value }));
  };

  const handleSubmit = async () => {
    // Validate required questions
    const missing = questions.filter((q) => q.required && (responses[q.key] === undefined || responses[q.key] === null || responses[q.key] === ''));
    if (missing.length > 0) { setErrorMsg(`Please answer all required questions (${missing.length} remaining).`); return; }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ business, location, responses }),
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
    await fetch(`/api/feedback/${submittedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name || undefined, contact: contact || undefined }),
    }).catch(() => {});
    setSavingContact(false);
    setStep('success');
  };

  const businessLabel = BUSINESS_LABELS[business] || business?.toUpperCase();

  if (pageState === 'loading') return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  );

  if (pageState === 'invalid' || pageState === 'no-feedback') return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg)' }}>
      <div className="gh-card p-8 max-w-sm w-full text-center animate-fadeIn">
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          {pageState === 'no-feedback' ? 'Feedback is not available for this business type.' : 'Invalid location.'}
        </p>
        <Link href={`/${business}/${location}`} className="gh-btn gh-btn-ghost text-xs">← Back</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header className="border-b px-6 py-4 flex items-center justify-between sticky top-0 z-10" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
        <div className="flex items-center gap-3">
          <Link href={`/${business}/${location}`} className="p-1.5 rounded-lg" style={{ border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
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

      <main className="flex-1 flex items-start justify-center p-6 pt-8">
        <div className="w-full max-w-xl">

          {/* ── FORM ── */}
          {step === 'form' && (
            <div className="animate-fadeIn">
              <div className="mb-7">
                <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Share Your Feedback</h2>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Your responses are anonymous. Questions marked <span style={{ color: 'var(--accent)' }}>*</span> are required.
                </p>
              </div>

              <div className="gh-card p-6 mb-4">
                {questions.map((q, i) => {
                  const val = responses[q.key];
                  return (
                    <div key={q.key}>
                      {i > 0 && <div className="border-t my-5" style={{ borderColor: 'var(--border)' }} />}
                      <div className="flex items-start gap-1 mb-1">
                        <span className="font-mono-dm text-xs mt-0.5" style={{ color: 'var(--text-dim)' }}>{String(i + 1).padStart(2, '0')}.</span>
                        {q.required && <span style={{ color: 'var(--accent)', fontSize: '10px', marginTop: '2px' }}>*</span>}
                      </div>
                      {q.type === 'scale' && (
                        <ScaleQuestion q={q} value={val as number | null ?? null}
                          onChange={(v) => setResponse(q.key, v)} />
                      )}
                      {q.type === 'boolean' && (
                        <BooleanQuestion q={q} value={val as boolean | null ?? null}
                          onChange={(v) => setResponse(q.key, v)} />
                      )}
                      {q.type === 'text' && (
                        <TextQuestion q={q} value={(val as string) || ''}
                          onChange={(v) => setResponse(q.key, v)} />
                      )}
                    </div>
                  );
                })}
              </div>

              {errorMsg && (
                <div className="mb-4 px-4 py-3 rounded-lg text-sm" style={{ background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(204,10,42,0.2)' }}>
                  {errorMsg}
                </div>
              )}

              <button onClick={handleSubmit} disabled={submitting} className="gh-btn gh-btn-primary w-full py-3">
                {submitting ? <><div className="w-4 h-4 rounded-full border-2 animate-spin" style={{ borderColor: '#fff', borderTopColor: 'transparent' }} /> Submitting…</> : 'Submit Feedback'}
              </button>
            </div>
          )}

          {/* ── CONTACT ── */}
          {step === 'contact' && (
            <div className="gh-card p-7 animate-fadeInScale">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-5" style={{ background: 'var(--success-dim)' }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>Feedback Received</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                Would you like to be notified when we act on your feedback? Drop your details below — both are optional.
              </p>
              <div className="mb-4">
                <label className="gh-label">NAME <span style={{ color: 'var(--text-dim)' }}>(optional)</span></label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="gh-input" />
              </div>
              <div className="mb-6">
                <label className="gh-label">CONTACT <span style={{ color: 'var(--text-dim)' }}>(optional)</span></label>
                <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Phone number or email" className="gh-input" />
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={handleContactSave} disabled={savingContact} className="gh-btn gh-btn-primary flex-1 py-2.5">
                  {savingContact ? 'Saving…' : 'Save & Continue'}
                </button>
                <button onClick={() => setStep('success')} className="gh-btn gh-btn-ghost flex-1 py-2.5">Skip</button>
              </div>
            </div>
          )}

          {/* ── SUCCESS ── */}
          {step === 'success' && (
            <div className="gh-card p-10 text-center animate-fadeInScale">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5 animate-pulse-red"
                style={{ background: 'var(--accent-dim)', border: '2px solid var(--accent-border)' }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--text)' }}>Thank You</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                Your feedback has been recorded. It helps us make your next visit better.
              </p>
              <button onClick={() => { setStep('form'); setResponses({}); setName(''); setContact(''); setSubmittedId(''); }}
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
