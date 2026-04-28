import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Location from '@/models/Location';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  await connectDB();
  const { searchParams } = new URL(req.url);
  const business = searchParams.get('business');
  const all      = searchParams.get('all'); // include inactive

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = {};
  if (business) filter.business = business;
  if (!all)     filter.active   = true;

  const locations = await Location.find(filter).sort({ name: 1 }).lean();
  return NextResponse.json({ locations });
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  try {
    const { business, slug, name } = await req.json();
    if (!business || !slug || !name) {
      return NextResponse.json({ error: 'Business, slug and name required' }, { status: 400 });
    }

    const existing = await Location.findOne({ business, slug: slug.toLowerCase() });
    if (existing) return NextResponse.json({ error: 'Location already exists' }, { status: 409 });

    const location = await Location.create({ business, slug: slug.toLowerCase(), name });
    return NextResponse.json({ success: true, location }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}
