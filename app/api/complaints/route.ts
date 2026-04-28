import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Complaint from '@/models/Complaint';
import { requireAuth, buildScope } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rateLimit';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);
  const page  = parseInt(searchParams.get('page')  || '1');
  const limit = parseInt(searchParams.get('limit') || '20');

  // Base scope from role
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = { ...buildScope(auth) };

  // Additional filters (only applied if within scope)
  const business  = searchParams.get('business');
  const location  = searchParams.get('location');
  const category  = searchParams.get('category');
  const status    = searchParams.get('status');
  const dateFrom  = searchParams.get('dateFrom');
  const dateTo    = searchParams.get('dateTo');

  // Only allow filter overrides within the user's scope
  if (business && (!filter.business || filter.business === business)) filter.business = business;
  if (location && (!filter.location || filter.location === location)) filter.location = location;
  if (category) filter.category = category;
  if (status)   filter.status   = status;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo)   filter.createdAt.$lte = new Date(dateTo + 'T23:59:59');
  }

  const skip = (page - 1) * limit;
  const [complaints, total] = await Promise.all([
    Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Complaint.countDocuments(filter),
  ]);

  return NextResponse.json({
    complaints,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const ip        = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
  const rateCheck = checkRateLimit(`c:${ip}`);
  if (!rateCheck.allowed) {
    return NextResponse.json({ error: 'Too many submissions. Please wait before trying again.' }, { status: 429 });
  }

  await connectDB();
  try {
    const body = await req.json();
    const { business, location, category, description, type, contact, name } = body;

    if (!business || !location || !category || !description) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const Location = (await import('@/models/Location')).default;
    const loc = await Location.findOne({ business, slug: location, active: true });
    if (!loc) return NextResponse.json({ error: 'Invalid business or location' }, { status: 404 });

    const complaint = await Complaint.create({
      business, location, category,
      description: description.slice(0, 2000),
      type: type || 'complaint',
      contact: contact || undefined,
      name:    name    || undefined,
    });

    return NextResponse.json({ success: true, id: complaint._id }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to submit complaint' }, { status: 500 });
  }
}
