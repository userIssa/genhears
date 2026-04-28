import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Feedback from '@/models/Feedback';
import { requireAuth, buildScope } from '@/lib/auth';
import { FEEDBACK_QUESTIONS } from '@/lib/feedbackQuestions';

function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);
  const business = searchParams.get('business') || 'qsr';
  const location = searchParams.get('location');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = { ...buildScope(auth), business };
  if (location) filter.location = location;

  const records   = await Feedback.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
  const questions = FEEDBACK_QUESTIONS[business] || [];

  // Build dynamic headers from questions
  const questionHeaders = questions
    .filter((q) => q.type !== 'text' || q.key === 'additional_comments' || q.key === 'improvement_suggestion')
    .map((q) => q.key);

  const headers = ['ID', 'Business', 'Location', 'Name', 'Contact', 'Created At', ...questionHeaders];

  const rows = records.map((r) => {
    const responses = r.responses as Record<string, unknown>;
    const base = [
      r._id.toString(),
      r.business, r.location,
      r.name ?? '', r.contact ?? '',
      new Date(r.createdAt).toISOString(),
    ];
    const vals = questionHeaders.map((key) => responses[key] ?? '');
    return [...base, ...vals].map(escapeCSV).join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="feedback-${business}-${Date.now()}.csv"`,
    },
  });
}
