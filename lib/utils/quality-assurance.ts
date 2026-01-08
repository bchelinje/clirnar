import { db } from '@/lib/firebase/config'
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore'

export interface QualityCheck {
  id: string
  jobId: string
  clientId: string
  cleanerId: string
  checkType: 'completion' | '24h_followup' | '7d_followup' | 'issue_report'
  status: 'pending' | 'sent' | 'responded' | 'resolved'
  questions: QualityQuestion[]
  responses?: Record<string, any>
  issuesReported?: string[]
  followUpRequired: boolean
  createdAt: Date
  sentAt?: Date
  respondedAt?: Date
}

export interface QualityQuestion {
  id: string
  question: string
  type: 'rating' | 'yes_no' | 'text' | 'multiple_choice'
  options?: string[]
  required: boolean
}

export interface QualityMetrics {
  totalChecks: number
  responseRate: number
  averageSatisfaction: number
  issuesReported: number
  issuesResolved: number
  followUpsPending: number
}

/**
 * Quality check templates
 */
const QA_TEMPLATES = {
  completion: {
    title: 'Job Completion Check',
    questions: [
      {
        id: 'satisfaction',
        question: 'How satisfied are you with the cleaning service?',
        type: 'rating' as const,
        required: true,
      },
      {
        id: 'on_time',
        question: 'Did the cleaner arrive on time?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'professional',
        question: 'Was the cleaner professional and courteous?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'quality',
        question: 'Are you satisfied with the quality of cleaning?',
        type: 'rating' as const,
        required: true,
      },
      {
        id: 'issues',
        question: 'Were there any issues during the service?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'issue_details',
        question: 'Please describe any issues:',
        type: 'text' as const,
        required: false,
      },
    ],
  },
  '24h_followup': {
    title: '24-Hour Follow-Up',
    questions: [
      {
        id: 'still_satisfied',
        question: 'Are you still satisfied with the cleaning after 24 hours?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'areas_missed',
        question: 'Were any areas missed or need attention?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'areas_details',
        question: 'Which areas need attention?',
        type: 'text' as const,
        required: false,
      },
      {
        id: 'recommend',
        question: 'Would you recommend this cleaner to others?',
        type: 'yes_no' as const,
        required: true,
      },
    ],
  },
  '7d_followup': {
    title: '7-Day Follow-Up',
    questions: [
      {
        id: 'lasting_quality',
        question: 'How is the cleanliness holding up after a week?',
        type: 'rating' as const,
        required: true,
      },
      {
        id: 'rebook',
        question: 'Would you book this cleaner again?',
        type: 'yes_no' as const,
        required: true,
      },
      {
        id: 'feedback',
        question: 'Any additional feedback or suggestions?',
        type: 'text' as const,
        required: false,
      },
    ],
  },
}

/**
 * Create a quality check for a completed job
 */
export async function createQualityCheck(
  jobId: string,
  clientId: string,
  cleanerId: string,
  checkType: 'completion' | '24h_followup' | '7d_followup'
): Promise<string> {
  try {
    const template = QA_TEMPLATES[checkType]

    const checkRef = await addDoc(collection(db, 'quality_checks'), {
      jobId,
      clientId,
      cleanerId,
      checkType,
      status: 'pending',
      questions: template.questions,
      followUpRequired: false,
      createdAt: serverTimestamp(),
    })

    return checkRef.id
  } catch (error) {
    console.error('Error creating quality check:', error)
    throw error
  }
}

/**
 * Analyze quality check responses to detect issues
 */
export function analyzeQualityResponses(responses: Record<string, any>): {
  needsFollowUp: boolean
  issuesDetected: string[]
  satisfactionScore: number
} {
  const issues: string[] = []
  let satisfactionScore = 0
  let ratingCount = 0

  // Check for low satisfaction ratings
  if (responses.satisfaction && responses.satisfaction < 4) {
    issues.push('Low satisfaction rating')
  }

  if (responses.quality && responses.quality < 4) {
    issues.push('Quality concerns')
  }

  // Check for reported issues
  if (responses.issues === 'yes' || responses.issues === true) {
    issues.push('Client reported issues')
  }

  if (responses.on_time === 'no' || responses.on_time === false) {
    issues.push('Cleaner was not on time')
  }

  if (responses.professional === 'no' || responses.professional === false) {
    issues.push('Professionalism concerns')
  }

  if (responses.areas_missed === 'yes' || responses.areas_missed === true) {
    issues.push('Areas missed during cleaning')
  }

  if (responses.rebook === 'no' || responses.rebook === false) {
    issues.push('Client would not rebook')
  }

  // Calculate average satisfaction
  const ratingFields = ['satisfaction', 'quality', 'lasting_quality']
  ratingFields.forEach((field) => {
    if (responses[field]) {
      satisfactionScore += responses[field]
      ratingCount++
    }
  })

  const avgSatisfaction = ratingCount > 0 ? satisfactionScore / ratingCount : 0

  return {
    needsFollowUp: issues.length > 0 || avgSatisfaction < 3.5,
    issuesDetected: issues,
    satisfactionScore: avgSatisfaction,
  }
}

/**
 * Get quality metrics for a cleaner
 */
export async function getCleanerQualityMetrics(cleanerId: string): Promise<QualityMetrics> {
  try {
    const checksQuery = query(
      collection(db, 'quality_checks'),
      where('cleanerId', '==', cleanerId)
    )

    const snapshot = await getDocs(checksQuery)
    const checks = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as QualityCheck[]

    const totalChecks = checks.length
    const responded = checks.filter((c) => c.status === 'responded' || c.status === 'resolved')
    const responseRate = totalChecks > 0 ? (responded.length / totalChecks) * 100 : 0

    let totalSatisfaction = 0
    let satisfactionCount = 0

    responded.forEach((check) => {
      if (check.responses) {
        const analysis = analyzeQualityResponses(check.responses)
        totalSatisfaction += analysis.satisfactionScore
        satisfactionCount++
      }
    })

    const averageSatisfaction =
      satisfactionCount > 0 ? totalSatisfaction / satisfactionCount : 0

    const issuesReported = checks.filter((c) => c.issuesReported && c.issuesReported.length > 0)
      .length
    const issuesResolved = checks.filter((c) => c.status === 'resolved').length
    const followUpsPending = checks.filter((c) => c.followUpRequired && c.status === 'pending')
      .length

    return {
      totalChecks,
      responseRate,
      averageSatisfaction,
      issuesReported,
      issuesResolved,
      followUpsPending,
    }
  } catch (error) {
    console.error('Error getting quality metrics:', error)
    return {
      totalChecks: 0,
      responseRate: 0,
      averageSatisfaction: 0,
      issuesReported: 0,
      issuesResolved: 0,
      followUpsPending: 0,
    }
  }
}

/**
 * Get platform-wide quality metrics
 */
export async function getPlatformQualityMetrics(): Promise<QualityMetrics> {
  try {
    const snapshot = await getDocs(collection(db, 'quality_checks'))
    const checks = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as QualityCheck[]

    const totalChecks = checks.length
    const responded = checks.filter((c) => c.status === 'responded' || c.status === 'resolved')
    const responseRate = totalChecks > 0 ? (responded.length / totalChecks) * 100 : 0

    let totalSatisfaction = 0
    let satisfactionCount = 0

    responded.forEach((check) => {
      if (check.responses) {
        const analysis = analyzeQualityResponses(check.responses)
        totalSatisfaction += analysis.satisfactionScore
        satisfactionCount++
      }
    })

    const averageSatisfaction =
      satisfactionCount > 0 ? totalSatisfaction / satisfactionCount : 0

    const issuesReported = checks.filter((c) => c.issuesReported && c.issuesReported.length > 0)
      .length
    const issuesResolved = checks.filter((c) => c.status === 'resolved').length
    const followUpsPending = checks.filter((c) => c.followUpRequired && c.status === 'pending')
      .length

    return {
      totalChecks,
      responseRate,
      averageSatisfaction,
      issuesReported,
      issuesResolved,
      followUpsPending,
    }
  } catch (error) {
    console.error('Error getting platform quality metrics:', error)
    return {
      totalChecks: 0,
      responseRate: 0,
      averageSatisfaction: 0,
      issuesReported: 0,
      issuesResolved: 0,
      followUpsPending: 0,
    }
  }
}

/**
 * Generate quality report for a specific time period
 */
export interface QualityReport {
  period: string
  totalJobs: number
  qualityChecksCompleted: number
  averageSatisfaction: number
  commonIssues: Array<{ issue: string; count: number }>
  topPerformers: Array<{ cleanerId: string; cleanerName: string; score: number }>
  needsImprovement: Array<{ cleanerId: string; cleanerName: string; score: number }>
}

export async function generateQualityReport(
  startDate: Date,
  endDate: Date
): Promise<QualityReport> {
  // This would be implemented with more complex queries
  // For now, returning a template
  return {
    period: `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`,
    totalJobs: 0,
    qualityChecksCompleted: 0,
    averageSatisfaction: 0,
    commonIssues: [],
    topPerformers: [],
    needsImprovement: [],
  }
}
