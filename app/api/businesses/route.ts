import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Business from '@/models/Business';
import { requireAuth, requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const businesses = await Business.find({}).sort({ name: 1 }).lean();
  return NextResponse.json({ businesses });
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  try {
    const { slug, name } = await req.json();
    if (!slug || !name) return NextResponse.json({ error: 'Slug and name required' }, { status: 400 });

    const existing = await Business.findOne({ slug: slug.toLowerCase() });
    if (existing) return NextResponse.json({ error: 'Business slug already exists' }, { status: 409 });

    const business = await Business.create({ slug: slug.toLowerCase(), name });
    return NextResponse.json({ success: true, business }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create business' }, { status: 500 });
  }
}
