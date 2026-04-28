import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Complaint from '@/models/Complaint';
import { requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await connectDB();
  const { id } = await params;
  const complaint = await Complaint.findById(id).lean();
  if (!complaint) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ complaint });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // No auth check for contact/name update from public form (step 2)
  // But status/severity/notes updates require auth
  await connectDB();
  const { id }  = await params;
  const body    = await req.json();
  const { status, severity, internalNotes, name, contact } = body;

  // If updating admin fields, require auth
  if (status !== undefined || severity !== undefined || internalNotes !== undefined) {
    const auth = requireAuth(req);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update: any = {};
  if (status        !== undefined) update.status        = status;
  if (severity      !== undefined) update.severity      = severity || null;
  if (internalNotes !== undefined) update.internalNotes = internalNotes;
  if (name          !== undefined) update.name          = name;
  if (contact       !== undefined) update.contact       = contact;

  // Set resolvedAt when status flips to resolved
  if (status === 'resolved') {
    const existing = await Complaint.findById(id).select('resolvedAt status');
    if (existing && existing.status !== 'resolved') {
      update.resolvedAt = new Date();
    }
  }

  const complaint = await Complaint.findByIdAndUpdate(id, update, { new: true });
  if (!complaint) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ success: true, complaint });
}
