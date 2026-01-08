import { NextRequest, NextResponse } from 'next/server'
import { getCleanerAccessedJobs } from '@/lib/utils/job-access'

/**
 * GET /api/debug/job-access?cleanerId=xxx
 * Debug endpoint to check job access for a cleaner
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const cleanerId = searchParams.get('cleanerId')

    if (!cleanerId) {
      return NextResponse.json(
        { error: 'cleanerId query parameter required' },
        { status: 400 }
      )
    }

    console.log('🔍 Checking job access for cleaner:', cleanerId)
    const accessedJobIds = await getCleanerAccessedJobs(cleanerId)

    return NextResponse.json({
      cleanerId,
      accessedJobIds,
      count: accessedJobIds.length,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Debug endpoint error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch job access' },
      { status: 500 }
    )
  }
}
