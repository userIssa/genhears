import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Location from '@/models/Location';
import { requireRole } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { id }   = await params;
  const { name, active } = await req.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: any = {};
  if (name   !== undefined) update.name   = name;
  if (active !== undefined) update.active = active;

  const location = await Location.findByIdAndUpdate(id, update, { new: true });
  if (!location) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true, location });
}
