import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Complaint from '@/models/Complaint';
import { requireAuth, buildScope } from '@/lib/auth';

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: any = { ...buildScope(auth) };
  const business = searchParams.get('business');
  const location = searchParams.get('location');
  const category = searchParams.get('category');
  const status   = searchParams.get('status');
  const dateFrom = searchParams.get('dateFrom');
  const dateTo   = searchParams.get('dateTo');

  if (business && (!filter.business || filter.business === business)) filter.business = business;
  if (location && (!filter.location || filter.location === location)) filter.location = location;
  if (category) filter.category = category;
  if (status)   filter.status   = status;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo)   filter.createdAt.$lte = new Date(dateTo + 'T23:59:59');
  }

  const complaints = await Complaint.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

  const headers = [
    'ID', 'Business', 'Location', 'Category', 'Type', 'Description',
    'Status', 'Severity', 'Name', 'Contact', 'Internal Notes', 'Created At', 'Resolved At',
  ];

  const rows = complaints.map((c) => [
    c._id.toString(),
    c.business, c.location, c.category, c.type,
    c.description,
    c.status, c.severity ?? '',
    c.name ?? '', c.contact ?? '', c.internalNotes ?? '',
    new Date(c.createdAt).toISOString(),
    c.resolvedAt ? new Date(c.resolvedAt).toISOString() : '',
  ].map(escapeCSV).join(','));

  const csv = [headers.join(','), ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="complaints-${Date.now()}.csv"`,
    },
  });
}
