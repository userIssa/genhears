import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { requireRole } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { id }  = await params;
  const body    = await req.json();
  const { name, role, business, location, active, password } = body;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: any = {};
  if (name     !== undefined) update.name     = name;
  if (role     !== undefined) update.role     = role;
  if (business !== undefined) update.business = business || undefined;
  if (location !== undefined) update.location = location || undefined;
  if (active   !== undefined) update.active   = active;
  if (password) update.password = await bcrypt.hash(password, 12);

  const user = await User.findByIdAndUpdate(id, update, { new: true }).select('-password');
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ success: true, user });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { id } = await params;

  // Prevent deleting own account
  const user = await User.findById(id);
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (user.username === auth.username) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
  }

  await User.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}
