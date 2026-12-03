import { isDatabaseConnected } from '../config/database.js'
import Student from '../models/Student.js'
import { memoryStore } from '../store/memoryStore.js'
import { presentStudent, sendSuccess } from '../utils/responses.js'

const dayMilliseconds = 24 * 60 * 60 * 1000
const statuses = ['Active', 'Inactive', 'Pending']

function dateOnly(date) {
  return date.toISOString().slice(0, 10)
}

function resolveDateRange(query, now = new Date()) {
  let start
  let endExclusive
  let startDate
  let endDate

  if (query.range === 'custom') {
    startDate = query.startDate
    endDate = query.endDate
    start = new Date(`${startDate}T00:00:00.000Z`)
    endExclusive = new Date(`${endDate}T00:00:00.000Z`)
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1)
  } else {
    endDate = dateOnly(now)
    endExclusive = new Date(now.getTime() + 1)
    if (query.range === 'year') {
      start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1))
    } else {
      const days = query.range === '7d' ? 7 : query.range === '90d' ? 90 : 30
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1))
    }
    startDate = dateOnly(start)
  }

  const durationDays = Math.ceil((endExclusive.getTime() - start.getTime()) / dayMilliseconds)
  const bucketUnit = query.range === '7d' || query.range === '30d' || (query.range === 'custom' && durationDays <= 31)
    ? 'day'
    : query.range === '90d' || (query.range === 'custom' && durationDays <= 180)
      ? 'week'
      : 'month'

  return { range: query.range, start, endExclusive, startDate, endDate, bucketUnit }
}

function normalizeBucketStart(date, unit) {
  const bucket = new Date(date)
  if (unit === 'month') {
    bucket.setUTCDate(1)
    bucket.setUTCHours(0, 0, 0, 0)
  } else {
    bucket.setUTCHours(0, 0, 0, 0)
    if (unit === 'week') bucket.setUTCDate(bucket.getUTCDate() - bucket.getUTCDay())
  }
  return bucket
}

function incrementBucket(date, unit) {
  const next = new Date(date)
  if (unit === 'month') next.setUTCMonth(next.getUTCMonth() + 1)
  else next.setUTCDate(next.getUTCDate() + (unit === 'week' ? 7 : 1))
  return next
}

function formatBucketLabel(date, unit) {
  return date.toLocaleDateString('en-US', unit === 'month'
    ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function fillTrendBuckets({ start, endExclusive, bucketUnit, records, hasRecords }) {
  if (!hasRecords) return []

  const counts = new Map(records.map((record) => [dateOnly(new Date(record.date)), record.count]))
  const buckets = []
  let bucket = normalizeBucketStart(start, bucketUnit)
  while (bucket < endExclusive) {
    const key = dateOnly(bucket)
    buckets.push({
      date: key,
      label: formatBucketLabel(bucket, bucketUnit),
      count: counts.get(key) || 0,
    })
    bucket = incrementBucket(bucket, bucketUnit)
  }
  return buckets
}

function percentage(count, total) {
  return total ? Math.round((count / total) * 1000) / 10 : 0
}

function computeMemoryStats(institutionId, dateRange) {
  const all = memoryStore.getAllInstitutionStudents(institutionId)
  const totals = {
    totalStudents: all.length,
    activeStudents: all.filter((s) => s.status === 'Active').length,
    inactiveStudents: all.filter((s) => s.status === 'Inactive').length,
    pendingStudents: all.filter((s) => s.status === 'Pending').length,
  }

  const inRange = all
    .filter((s) => {
      const t = new Date(s.createdAt).getTime()
      return t >= dateRange.start.getTime() && t < dateRange.endExclusive.getTime()
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const periodTotal = inRange.length
  const deptMap = new Map()
  const trendMap = new Map()

  for (const s of inRange) {
    const dept = (s.department || '').trim() || 'Unspecified'
    deptMap.set(dept, (deptMap.get(dept) || 0) + 1)
    const bucketKey = dateOnly(normalizeBucketStart(new Date(s.createdAt), dateRange.bucketUnit))
    trendMap.set(bucketKey, (trendMap.get(bucketKey) || 0) + 1)
  }

  const departmentTotals = Array.from(deptMap.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([department, count]) => ({
      department,
      count,
      percentage: percentage(count, periodTotal),
    }))

  const trendRecords = Array.from(trendMap.entries()).map(([date, count]) => ({ date, count }))

  const statusCounts = {
    Active: totals.activeStudents,
    Inactive: totals.inactiveStudents,
    Pending: totals.pendingStudents,
  }

  return {
    ...totals,
    newRegistrations: periodTotal,
    statusTotals: statuses.map((status) => ({
      status,
      count: statusCounts[status],
      percentage: percentage(statusCounts[status], totals.totalStudents),
    })),
    departmentTotals,
    enrollmentTrends: fillTrendBuckets({
      ...dateRange,
      records: trendRecords,
      hasRecords: periodTotal > 0,
    }),
    recentRegistrations: inRange.slice(0, 5).map(presentStudent),
    dateRange: {
      range: dateRange.range,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      granularity: dateRange.bucketUnit,
    },
  }
}

export async function getStats(req, res) {
  const dateRange = resolveDateRange(req.validated.query)

  if (!isDatabaseConnected()) {
    return sendSuccess(res, { data: computeMemoryStats(req.user.institutionId, dateRange) })
  }

  const dateTrunc = {
    date: '$createdAt',
    unit: dateRange.bucketUnit,
    timezone: 'UTC',
  }
  if (dateRange.bucketUnit === 'week') dateTrunc.startOfWeek = 'sunday'

  const [lifetimeTotals, stats] = await Promise.all([
    Student.aggregate([
      { $match: { institutionId: req.user.institutionId } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          activeStudents: { $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] } },
          inactiveStudents: { $sum: { $cond: [{ $eq: ['$status', 'Inactive'] }, 1, 0] } },
          pendingStudents: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
        },
      },
    ]),
    Student.aggregate([
      {
        $match: {
          institutionId: req.user.institutionId,
          createdAt: { $gte: dateRange.start, $lt: dateRange.endExclusive },
        },
      },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $facet: {
          periodTotals: [{ $count: 'total' }],
          departmentTotals: [
            { $set: { normalizedDepartment: { $trim: { input: { $ifNull: ['$department', ''] } } } } },
            {
              $group: {
                _id: { $cond: [{ $eq: ['$normalizedDepartment', ''] }, 'Unspecified', '$normalizedDepartment'] },
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1, _id: 1 } },
          ],
          enrollmentTrends: [
            { $group: { _id: { $dateTrunc: dateTrunc }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
            { $project: { _id: 0, date: '$_id', count: 1 } },
          ],
          recentRegistrations: [
            { $limit: 5 },
            {
              $project: {
                studentId: 1,
                fullName: 1,
                email: 1,
                department: 1,
                course: 1,
                enrollmentDate: 1,
                status: 1,
                year: 1,
                phone: 1,
                gender: 1,
                location: 1,
                address: 1,
                createdAt: 1,
                updatedAt: 1,
              },
            },
          ],
        },
      },
    ]),
  ])

  const totals = lifetimeTotals[0] || {
    totalStudents: 0,
    activeStudents: 0,
    inactiveStudents: 0,
    pendingStudents: 0,
  }
  const periodTotal = stats?.[0]?.periodTotals?.[0]?.total || 0
  const statusCounts = {
    Active: totals.activeStudents,
    Inactive: totals.inactiveStudents,
    Pending: totals.pendingStudents,
  }

  return sendSuccess(res, {
    data: {
      ...totals,
      newRegistrations: periodTotal,
      statusTotals: statuses.map((status) => ({
        status,
        count: statusCounts[status],
        percentage: percentage(statusCounts[status], totals.totalStudents),
      })),
      departmentTotals: (stats?.[0]?.departmentTotals || []).map((item) => ({
        department: item._id,
        count: item.count,
        percentage: percentage(item.count, periodTotal),
      })),
      enrollmentTrends: fillTrendBuckets({
        ...dateRange,
        records: stats?.[0]?.enrollmentTrends || [],
        hasRecords: periodTotal > 0,
      }),
      recentRegistrations: (stats?.[0]?.recentRegistrations || []).map(presentStudent),
      dateRange: {
        range: dateRange.range,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        granularity: dateRange.bucketUnit,
      },
    },
  })
}
