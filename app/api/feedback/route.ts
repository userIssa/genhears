import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Feedback from '@/models/Feedback';
import Location from '@/models/Location';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rateLimit';
import { FEEDBACK_BUSINESSES } from '@/lib/feedbackQuestions';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);
  const business  = searchParams.get('business');
  const location  = searchParams.get('location');
  const dateFrom  = searchParams.get('dateFrom');
  const dateTo    = searchParams.get('dateTo');
  const page      = parseInt(searchParams.get('page') || '1');
  const limit     = parseInt(searchParams.get('limit') || '20');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = {};
  if (business) filter.business = business;
  if (location) filter.location = location;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo)   filter.createdAt.$lte = new Date(dateTo + 'T23:59:59');
  }

  const skip = (page - 1) * limit;
  const [feedback, total] = await Promise.all([
    Feedback.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Feedback.countDocuments(filter),
  ]);

  return NextResponse.json({ feedback, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  const rateCheck = checkRateLimit(`fb:${ip}`);
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: 'Too many submissions. Please wait before trying again.' }, { status: 429 });
  }

  await connectDB();

  try {
    const { business, location, responses } = await req.json();

    if (!business || !location || !responses) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (!FEEDBACK_BUSINESSES.includes(business)) {
      return NextResponse.json({ error: 'Feedback not available for this business' }, { status: 400 });
    }

    const loc = await Location.findOne({ business, slug: location, active: true });
    if (!loc) return NextResponse.json({ error: 'Invalid business or location' }, { status: 404 });

    const feedback = await Feedback.create({ business, location, responses });
    return NextResponse.json({ success: true, id: feedback._id }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 });
  }
}
