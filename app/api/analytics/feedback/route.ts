import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Feedback from '@/models/Feedback';
import { requireAuth, buildScope } from '@/lib/auth';
import { FEEDBACK_QUESTIONS, calculateNPS } from '@/lib/feedbackQuestions';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);
  const business = searchParams.get('business') || 'qsr';
  const location = searchParams.get('location');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scope: any = { ...buildScope(auth) };

  // Business head/branch manager can only see their own scope
  const matchFilter = { ...scope, business };
  if (location) matchFilter.location = location;

  const records   = await Feedback.find(matchFilter).lean();
  const questions = FEEDBACK_QUESTIONS[business] || [];
  const total     = records.length;

  if (total === 0) {
    return NextResponse.json({ total: 0, questions: [], overallScore: null, nps: null, business });
  }

  // Per-question stats
  const questionStats = questions.map((q) => {
    const values = records
      .map((r) => (r.responses as Record<string, number | boolean | string | null>)[q.key])
      .filter((v) => v !== undefined && v !== null && v !== '');

    if (q.type === 'scale') {
      const nums = values.filter((v) => typeof v === 'number') as number[];
      const avg  = nums.length > 0 ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;
      return { key: q.key, label: q.label, type: q.type, avg, count: nums.length, isNPS: q.isNPS || false };
    }
    if (q.type === 'boolean') {
      const bools    = values.filter((v) => typeof v === 'boolean') as boolean[];
      const yesCount = bools.filter(Boolean).length;
      const pct      = bools.length > 0 ? Math.round((yesCount / bools.length) * 100) : null;
      return { key: q.key, label: q.label, type: q.type, yesPct: pct, yesCount, noCount: bools.length - yesCount, count: bools.length, isNPS: false };
    }
    return { key: q.key, label: q.label, type: q.type, count: values.length, isNPS: false };
  });

  // Overall score = avg of all non-NPS scale questions
  const scaleStats = questionStats.filter((q) => q.type === 'scale' && !q.isNPS && q.avg !== null);
  const overallScore = scaleStats.length > 0
    ? Math.round((scaleStats.reduce((sum, q) => sum + (q.avg ?? 0), 0) / scaleStats.length) * 10) / 10
    : null;

  // NPS calculation
  const npsScores = records
    .map((r) => (r.responses as Record<string, number | boolean | string | null>)['nps'])
    .filter((v) => typeof v === 'number') as number[];
  const nps = calculateNPS(npsScores);

  return NextResponse.json({ total, questions: questionStats, overallScore, nps, business });
}
