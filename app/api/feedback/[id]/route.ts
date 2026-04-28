import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Feedback from '@/models/Feedback';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await connectDB();
  const { id } = await params;
  const { name, contact } = await req.json();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: any = {};
  if (name)    update.name    = name;
  if (contact) update.contact = contact;

  const feedback = await Feedback.findByIdAndUpdate(id, update, { new: true });
  if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ success: true });
}
