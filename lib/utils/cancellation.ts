/**
 * Cancellation Policy Utilities
 * Handles refund calculations and cancellation rules
 */

export interface CancellationResult {
  canCancel: boolean
  refundPercentage: number
  refundAmount: number
  fee: number
  reason: string
  timeUntilJob: number // hours
}

export interface CancellationPolicy {
  beforeAcceptance: number // 100%
  moreThan24Hours: number // 90%
  between24And12Hours: number // 50%
  lessThan12Hours: number // 0%
  afterStart: number // 0%
}

const DEFAULT_POLICY: CancellationPolicy = {
  beforeAcceptance: 100,
  moreThan24Hours: 90,
  between24And12Hours: 50,
  lessThan12Hours: 0,
  afterStart: 0,
}

/**
 * Calculate cancellation refund based on timing and job status
 */
export function calculateCancellationRefund(
  jobStatus: string,
  scheduledDate: Date,
  jobPrice: number,
  policy: CancellationPolicy = DEFAULT_POLICY
): CancellationResult {
  const now = new Date()
  const hoursUntilJob = (scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60)

  // Already started or completed
  if (jobStatus === 'in_progress' || jobStatus === 'completed') {
    return {
      canCancel: false,
      refundPercentage: policy.afterStart,
      refundAmount: (jobPrice * policy.afterStart) / 100,
      fee: jobPrice - (jobPrice * policy.afterStart) / 100,
      reason: 'Job has already started or been completed',
      timeUntilJob: hoursUntilJob,
    }
  }

  // Before acceptance
  if (jobStatus === 'pending') {
    return {
      canCancel: true,
      refundPercentage: policy.beforeAcceptance,
      refundAmount: (jobPrice * policy.beforeAcceptance) / 100,
      fee: jobPrice - (jobPrice * policy.beforeAcceptance) / 100,
      reason: 'Full refund - job not yet accepted',
      timeUntilJob: hoursUntilJob,
    }
  }

  // After acceptance - time-based refunds
  if (hoursUntilJob > 24) {
    return {
      canCancel: true,
      refundPercentage: policy.moreThan24Hours,
      refundAmount: (jobPrice * policy.moreThan24Hours) / 100,
      fee: jobPrice - (jobPrice * policy.moreThan24Hours) / 100,
      reason: 'Cancelled more than 24 hours before scheduled time',
      timeUntilJob: hoursUntilJob,
    }
  }

  if (hoursUntilJob > 12) {
    return {
      canCancel: true,
      refundPercentage: policy.between24And12Hours,
      refundAmount: (jobPrice * policy.between24And12Hours) / 100,
      fee: jobPrice - (jobPrice * policy.between24And12Hours) / 100,
      reason: 'Cancelled between 12-24 hours before scheduled time',
      timeUntilJob: hoursUntilJob,
    }
  }

  // Less than 12 hours
  return {
    canCancel: true,
    refundPercentage: policy.lessThan12Hours,
    refundAmount: (jobPrice * policy.lessThan12Hours) / 100,
    fee: jobPrice - (jobPrice * policy.lessThan12Hours) / 100,
    reason: 'Cancelled less than 12 hours before scheduled time',
    timeUntilJob: hoursUntilJob,
  }
}

/**
 * Format hours into human-readable time
 */
export function formatTimeUntilJob(hours: number): string {
  if (hours < 0) {
    return 'Job has passed'
  }

  if (hours < 1) {
    const minutes = Math.floor(hours * 60)
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`
  }

  if (hours < 24) {
    const wholeHours = Math.floor(hours)
    const minutes = Math.floor((hours - wholeHours) * 60)
    if (minutes > 0) {
      return `${wholeHours} hour${wholeHours !== 1 ? 's' : ''} ${minutes} min`
    }
    return `${wholeHours} hour${wholeHours !== 1 ? 's' : ''}`
  }

  const days = Math.floor(hours / 24)
  const remainingHours = Math.floor(hours % 24)
  if (remainingHours > 0) {
    return `${days} day${days !== 1 ? 's' : ''} ${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`
  }
  return `${days} day${days !== 1 ? 's' : ''}`
}

/**
 * Get cancellation policy summary
 */
export function getCancellationPolicySummary(policy: CancellationPolicy = DEFAULT_POLICY): string[] {
  return [
    `Before cleaner acceptance: ${policy.beforeAcceptance}% refund`,
    `More than 24 hours before: ${policy.moreThan24Hours}% refund`,
    `12-24 hours before: ${policy.between24And12Hours}% refund`,
    `Less than 12 hours: ${policy.lessThan12Hours}% refund`,
    `After job starts: ${policy.afterStart}% refund`,
  ]
}
