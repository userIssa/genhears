import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const users = await User.find({}).select('-password').sort({ createdAt: -1 }).lean();
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, 'superadmin');
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  try {
    const { username, password, name, role, business, location } = await req.json();

    if (!username || !password || !name || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate scoping requirements
    if ((role === 'business_head' || role === 'branch_manager') && !business) {
      return NextResponse.json({ error: 'Business is required for this role' }, { status: 400 });
    }
    if (role === 'branch_manager' && !location) {
      return NextResponse.json({ error: 'Location is required for branch manager' }, { status: 400 });
    }

    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) return NextResponse.json({ error: 'Username already taken' }, { status: 409 });

    const hashed = await bcrypt.hash(password, 12);
    const user   = await User.create({
      username: username.toLowerCase(),
      password: hashed,
      name,
      role,
      business: business || undefined,
      location: location || undefined,
    });

    const { password: _, ...safe } = user.toObject();
    return NextResponse.json({ success: true, user: safe }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
