import { Job, User, JobType } from '@/lib/types'
import { calculateDistance } from '@/lib/utils/distance'

interface RecommendationScore {
  jobId: string
  score: number
  reasons: string[]
}

interface CleanerScore {
  cleanerId: string
  score: number
  reasons: string[]
}

interface UserPreferences {
  preferredJobTypes?: JobType[]
  preferredLocations?: string[]
  maxDistance?: number
  minPrice?: number
  maxPrice?: number
  preferredTimes?: string[]
}

interface JobHistory {
  completedJobs: number
  averageRating: number
  jobTypes: Record<JobType, number>
  successRate: number
  totalEarnings: number
}

/**
 * Smart recommendation engine for matching cleaners to jobs
 * Uses multiple factors to calculate match scores
 */

export class RecommendationEngine {
  /**
   * Recommend jobs for a cleaner based on their profile, preferences, and history
   */
  static async recommendJobsForCleaner(
    cleaner: User,
    availableJobs: Job[],
    jobHistory?: JobHistory,
    preferences?: UserPreferences
  ): Promise<RecommendationScore[]> {
    const recommendations: RecommendationScore[] = []

    for (const job of availableJobs) {
      const score = this.calculateJobScore(cleaner, job, jobHistory, preferences)
      recommendations.push(score)
    }

    // Sort by score descending
    return recommendations.sort((a, b) => b.score - a.score)
  }

  /**
   * Recommend cleaners for a job based on requirements and history
   */
  static async recommendCleanersForJob(
    job: Job,
    availableCleaners: User[],
    clientHistory?: { favoriteCleaners?: string[]; previousCleaners?: string[] }
  ): Promise<CleanerScore[]> {
    const recommendations: CleanerScore[] = []

    for (const cleaner of availableCleaners) {
      const score = this.calculateCleanerScore(cleaner, job, clientHistory)
      recommendations.push(score)
    }

    // Sort by score descending
    return recommendations.sort((a, b) => b.score - a.score)
  }

  /**
   * Calculate how well a job matches a cleaner
   */
  private static calculateJobScore(
    cleaner: User,
    job: Job,
    jobHistory?: JobHistory,
    preferences?: UserPreferences
  ): RecommendationScore {
    let score = 0
    const reasons: string[] = []
    const maxScore = 100

    // 1. Distance score (max 25 points)
    if (cleaner.cleanerProfile?.currentLocation && job.location) {
      const distance = calculateDistance(
        cleaner.cleanerProfile.currentLocation.latitude,
        cleaner.cleanerProfile.currentLocation.longitude,
        job.location.latitude,
        job.location.longitude
      )

      const maxDistance = cleaner.cleanerProfile.serviceRadiusMiles || 10
      const distanceScore = Math.max(0, 25 * (1 - distance / maxDistance))
      score += distanceScore

      if (distance <= 2) {
        reasons.push('Very close to your location')
      } else if (distance <= 5) {
        reasons.push('Within your service area')
      }
    }

    // 2. Job type experience (max 20 points)
    if (jobHistory && jobHistory.jobTypes[job.jobType]) {
      const experienceCount = jobHistory.jobTypes[job.jobType]
      const experienceScore = Math.min(20, experienceCount * 2)
      score += experienceScore

      if (experienceCount >= 10) {
        reasons.push(`Expert in ${job.jobType} cleaning`)
      } else if (experienceCount >= 5) {
        reasons.push(`Experienced with ${job.jobType} jobs`)
      }
    }

    // 3. Price attractiveness (max 15 points)
    const avgPricePerHour = 15 // £15/hour average
    const estimatedHours = job.estimatedDurationMinutes / 60
    const expectedPrice = avgPricePerHour * estimatedHours
    const priceRatio = job.suggestedPrice / expectedPrice

    if (priceRatio >= 1.2) {
      score += 15
      reasons.push('Above average pay')
    } else if (priceRatio >= 1.0) {
      score += 10
      reasons.push('Fair compensation')
    } else if (priceRatio >= 0.8) {
      score += 5
    }

    // 4. Preference match (max 15 points)
    if (preferences) {
      if (preferences.preferredJobTypes?.includes(job.jobType)) {
        score += 10
        reasons.push('Matches your preferred job type')
      }

      if (preferences.preferredTimes) {
        // Check if job time matches preferred times
        const jobHour = job.requestedTime ? parseInt(job.requestedTime.split(':')[0]) : 12
        const isPeakTime = jobHour >= 9 && jobHour <= 17

        if (isPeakTime && preferences.preferredTimes.includes('daytime')) {
          score += 5
          reasons.push('During your preferred hours')
        }
      }
    }

    // 5. Urgency bonus (max 10 points)
    if (job.priority === 'instant') {
      score += 10
      reasons.push('Instant booking - quick earning opportunity')
    }

    // 6. Rating compatibility (max 10 points)
    if (cleaner.cleanerProfile?.rating && cleaner.cleanerProfile.rating >= 4.5) {
      // High-rated cleaners get slightly higher priority for quality jobs
      if (job.suggestedPrice > expectedPrice) {
        score += 10
        reasons.push('Premium job matching your high rating')
      }
    }

    // 7. Success rate bonus (max 5 points)
    if (jobHistory && jobHistory.successRate >= 0.95) {
      score += 5
      reasons.push('Great match for your success history')
    }

    // Normalize score to 0-100
    const normalizedScore = Math.min(maxScore, score)

    return {
      jobId: job.id,
      score: Math.round(normalizedScore),
      reasons,
    }
  }

  /**
   * Calculate how well a cleaner matches a job
   */
  private static calculateCleanerScore(
    cleaner: User,
    job: Job,
    clientHistory?: { favoriteCleaners?: string[]; previousCleaners?: string[] }
  ): CleanerScore {
    let score = 0
    const reasons: string[] = []
    const maxScore = 100

    // 1. Favorite cleaner (max 30 points)
    if (clientHistory?.favoriteCleaners?.includes(cleaner.id)) {
      score += 30
      reasons.push('Your favorite cleaner')
    }

    // 2. Previous successful booking (max 20 points)
    if (clientHistory?.previousCleaners?.includes(cleaner.id)) {
      score += 20
      reasons.push('You\'ve worked together before')
    }

    // 3. Rating score (max 20 points)
    if (cleaner.cleanerProfile?.rating) {
      const ratingScore = (cleaner.cleanerProfile.rating / 5) * 20
      score += ratingScore

      if (cleaner.cleanerProfile.rating >= 4.8) {
        reasons.push('Top-rated cleaner (4.8+ stars)')
      } else if (cleaner.cleanerProfile.rating >= 4.5) {
        reasons.push('Highly rated (4.5+ stars)')
      }
    }

    // 4. Verification badges (max 15 points)
    const verification = cleaner.cleanerProfile?.verification
    let verificationScore = 0

    if (verification?.identityVerified) {
      verificationScore += 5
      reasons.push('Identity verified')
    }
    if (verification?.backgroundCheckVerified) {
      verificationScore += 5
      reasons.push('Background check verified')
    }
    if (verification?.insuranceVerified) {
      verificationScore += 5
      reasons.push('Insured professional')
    }

    score += verificationScore

    // 5. Experience level (max 10 points)
    const totalJobs = cleaner.cleanerProfile?.totalJobs || 0

    if (totalJobs >= 100) {
      score += 10
      reasons.push('Highly experienced (100+ jobs)')
    } else if (totalJobs >= 50) {
      score += 7
      reasons.push('Experienced (50+ jobs)')
    } else if (totalJobs >= 20) {
      score += 5
      reasons.push('Proven track record (20+ jobs)')
    }

    // 6. Cleaner level (max 5 points)
    const level = cleaner.cleanerProfile?.level

    if (level === 'gold') {
      score += 5
      reasons.push('Gold level professional')
    } else if (level === 'silver') {
      score += 3
      reasons.push('Silver level cleaner')
    }

    // Normalize score to 0-100
    const normalizedScore = Math.min(maxScore, score)

    return {
      cleanerId: cleaner.id,
      score: Math.round(normalizedScore),
      reasons,
    }
  }

  /**
   * Generate personalized job suggestions based on user behavior
   */
  static generatePersonalizedSuggestions(
    user: User,
    jobHistory?: JobHistory
  ): {
    suggestedJobTypes: JobType[]
    suggestedPriceRange: { min: number; max: number }
    suggestedRadius: number
    bestTimes: string[]
  } {
    const suggestions = {
      suggestedJobTypes: [] as JobType[],
      suggestedPriceRange: { min: 20, max: 100 },
      suggestedRadius: 10,
      bestTimes: ['morning', 'afternoon'],
    }

    if (!jobHistory) return suggestions

    // Analyze most common job types
    const sortedJobTypes = Object.entries(jobHistory.jobTypes)
      .sort(([, a], [, b]) => b - a)
      .map(([type]) => type as JobType)

    suggestions.suggestedJobTypes = sortedJobTypes.slice(0, 3)

    // Calculate price range based on earnings
    if (jobHistory.totalEarnings > 0 && jobHistory.completedJobs > 0) {
      const avgEarnings = jobHistory.totalEarnings / jobHistory.completedJobs
      suggestions.suggestedPriceRange = {
        min: Math.round(avgEarnings * 0.8),
        max: Math.round(avgEarnings * 1.5),
      }
    }

    // Adjust radius based on success rate
    if (jobHistory.successRate >= 0.95) {
      suggestions.suggestedRadius = 15 // Expand radius for successful cleaners
    } else if (jobHistory.successRate < 0.8) {
      suggestions.suggestedRadius = 5 // Reduce radius to focus on nearby jobs
    }

    return suggestions
  }

  /**
   * Predict job completion time based on historical data
   */
  static predictCompletionTime(
    jobType: JobType,
    estimatedDuration: number,
    cleanerHistory?: JobHistory
  ): number {
    let adjustmentFactor = 1.0

    if (cleanerHistory && cleanerHistory.jobTypes[jobType]) {
      // Experienced cleaners tend to complete jobs 10-15% faster
      const experience = cleanerHistory.jobTypes[jobType]

      if (experience >= 20) {
        adjustmentFactor = 0.85 // 15% faster
      } else if (experience >= 10) {
        adjustmentFactor = 0.9 // 10% faster
      } else if (experience >= 5) {
        adjustmentFactor = 0.95 // 5% faster
      }
    } else {
      // New to this job type, might take slightly longer
      adjustmentFactor = 1.1 // 10% longer
    }

    return Math.round(estimatedDuration * adjustmentFactor)
  }

  /**
   * Calculate optimal pricing suggestion for a job
   */
  static suggestOptimalPrice(
    job: Job,
    marketData?: {
      averagePriceByType: Record<JobType, number>
      demandMultiplier: number
    }
  ): {
    suggested: number
    min: number
    max: number
    explanation: string
  } {
    const basePricePerHour = 15
    const hours = job.estimatedDurationMinutes / 60

    let basePrice = basePricePerHour * hours

    // Adjust for job type
    if (marketData?.averagePriceByType[job.jobType]) {
      basePrice = marketData.averagePriceByType[job.jobType]
    }

    // Apply demand multiplier
    const demandMultiplier = marketData?.demandMultiplier || 1.0
    const suggestedPrice = basePrice * demandMultiplier

    // Calculate range
    const minPrice = Math.round(suggestedPrice * 0.8)
    const maxPrice = Math.round(suggestedPrice * 1.3)

    let explanation = `Based on ${hours.toFixed(1)} hours of ${job.jobType} cleaning`

    if (demandMultiplier > 1.1) {
      explanation += '. High demand - premium pricing suggested'
    } else if (demandMultiplier < 0.9) {
      explanation += '. Lower demand - competitive pricing recommended'
    }

    return {
      suggested: Math.round(suggestedPrice),
      min: minPrice,
      max: maxPrice,
      explanation,
    }
  }

  /**
   * Generate insights for cleaner performance optimization
   */
  static generatePerformanceInsights(jobHistory: JobHistory): {
    strengths: string[]
    opportunities: string[]
    recommendations: string[]
  } {
    const insights = {
      strengths: [] as string[],
      opportunities: [] as string[],
      recommendations: [] as string[],
    }

    // Analyze rating
    if (jobHistory.averageRating >= 4.8) {
      insights.strengths.push('Exceptional customer satisfaction (4.8+ stars)')
    } else if (jobHistory.averageRating >= 4.5) {
      insights.strengths.push('Strong customer ratings (4.5+ stars)')
    } else if (jobHistory.averageRating < 4.0) {
      insights.opportunities.push('Room to improve customer satisfaction')
      insights.recommendations.push('Focus on communication and attention to detail')
    }

    // Analyze success rate
    if (jobHistory.successRate >= 0.95) {
      insights.strengths.push('Outstanding completion rate (95%+)')
    } else if (jobHistory.successRate < 0.85) {
      insights.opportunities.push('Job completion rate could be improved')
      insights.recommendations.push('Accept jobs within your capacity and expertise')
    }

    // Analyze job diversity
    const jobTypeCount = Object.keys(jobHistory.jobTypes).length

    if (jobTypeCount >= 4) {
      insights.strengths.push('Versatile across multiple job types')
    } else if (jobTypeCount <= 2) {
      insights.opportunities.push('Limited job type experience')
      insights.recommendations.push('Consider expanding to new cleaning types for more opportunities')
    }

    // Analyze earnings
    if (jobHistory.completedJobs > 0) {
      const avgEarningsPerJob = jobHistory.totalEarnings / jobHistory.completedJobs

      if (avgEarningsPerJob < 30) {
        insights.recommendations.push('Target higher-value jobs to increase earnings')
      }
    }

    return insights
  }
}

/**
 * Helper function to apply recommendations to a job list
 */
export function applyRecommendations(
  jobs: Job[],
  recommendations: RecommendationScore[]
): Job[] {
  const scoreMap = new Map(recommendations.map((r) => [r.jobId, r]))

  return jobs
    .map((job) => ({
      ...job,
      recommendationScore: scoreMap.get(job.id)?.score || 0,
      recommendationReasons: scoreMap.get(job.id)?.reasons || [],
    }))
    .sort((a, b) => (b.recommendationScore || 0) - (a.recommendationScore || 0))
}

/**
 * Helper function to apply cleaner recommendations
 */
export function applyCleanerRecommendations(
  cleaners: User[],
  recommendations: CleanerScore[]
): User[] {
  const scoreMap = new Map(recommendations.map((r) => [r.cleanerId, r]))

  return cleaners
    .map((cleaner) => ({
      ...cleaner,
      recommendationScore: scoreMap.get(cleaner.id)?.score || 0,
      recommendationReasons: scoreMap.get(cleaner.id)?.reasons || [],
    }))
    .sort((a, b) => (b.recommendationScore || 0) - (a.recommendationScore || 0))
}
