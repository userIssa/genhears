import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Complaint from '@/models/Complaint';
import Feedback from '@/models/Feedback';
import { requireAuth, buildScope } from '@/lib/auth';

const AGING_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 1 week

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await connectDB();
  const { searchParams } = new URL(req.url);

  // Start with role scope
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const matchFilter: any = { ...buildScope(auth) };

  // Apply additional filters within scope
  const business = searchParams.get('business');
  const location = searchParams.get('location');
  if (business && (!matchFilter.business || matchFilter.business === business)) matchFilter.business = business;
  if (location && (!matchFilter.location || matchFilter.location === location)) matchFilter.location = location;

  const now = new Date();
  const agingCutoff = new Date(now.getTime() - AGING_THRESHOLD_MS);

  const [
    categoryBreakdown, statusBreakdown, totalCount, activeCount,
    resolvedComplaints, feedbackCount, agingCount, trendData,
  ] = await Promise.all([
    Complaint.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.countDocuments(matchFilter),
    Complaint.countDocuments({ ...matchFilter, status: { $in: ['open', 'in_review'] } }),
    // Avg resolution time by severity
    Complaint.aggregate([
      { $match: { ...matchFilter, status: 'resolved', resolvedAt: { $exists: true } } },
      { $project: {
        resolveTimeHours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
        severity: 1,
      }},
      { $group: { _id: '$severity', avgHours: { $avg: '$resolveTimeHours' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Feedback.countDocuments(matchFilter),
    // Aging: open/in_review older than 1 week
    Complaint.countDocuments({
      ...matchFilter,
      status:    { $in: ['open', 'in_review'] },
      createdAt: { $lt: agingCutoff },
    }),
    // Trend: complaints per week for last 12 weeks
    Complaint.aggregate([
      { $match: { ...matchFilter, createdAt: { $gte: new Date(now.getTime() - 12 * 7 * 24 * 3600000) } } },
      { $group: {
        _id: {
          year:  { $isoWeekYear: '$createdAt' },
          week:  { $isoWeek: '$createdAt' },
        },
        count: { $sum: 1 },
        date:  { $min: '$createdAt' },
      }},
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]),
  ]);

  return NextResponse.json({
    categoryBreakdown, statusBreakdown, totalCount, activeCount,
    resolvedComplaints, feedbackCount, agingCount, trendData,
    userScope: { role: auth.role, business: auth.business, location: auth.location },
  });
}
