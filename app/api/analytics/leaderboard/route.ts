import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Complaint from '@/models/Complaint';
import { requireAuth, buildScope } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scope: any = buildScope(auth);

  const leaderboard = await Complaint.aggregate([
    { $match: scope },
    { $group: { _id: { business: '$business', location: '$location' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
    { $project: { _id: 0, business: '$_id.business', location: '$_id.location', count: 1 } },
  ]);

  return NextResponse.json({ leaderboard });
}
