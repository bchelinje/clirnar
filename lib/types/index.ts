export type JobType = 'home' | 'office' | 'deepClean' | 'moveInOut' | 'postConstruction' | 'other'
export type JobPriority = 'instant' | 'scheduled'
export type JobStatus = 'pending' | 'accepted' | 'pending_approval' | 'approved' | 'in_progress' | 'completed' | 'cancelled'
export type PaymentMethod = 'card' | 'cash'

/**
 * Job Status Flow:
 * 1. pending - Job posted by client, waiting for cleaners
 * 2. accepted - Cleaner paid £10 and accepted job
 * 3. pending_approval - Waiting for client to approve the cleaner (DEPRECATED - skip to approved)
 * 4. approved - Client approved the cleaner, ready to start on scheduled date
 * 5. in_progress - Cleaner started the job
 * 6. completed - Job finished, payment settled off-platform
 * 7. cancelled - Job was cancelled
 */

export interface GeoLocation {
  latitude: number
  longitude: number
  geopoint?: {
    latitude: number
    longitude: number
  }
}

export interface CleanerProfile {
  availability: string[]
  bio: string
  currentLocation?: {
    latitude: number
    longitude: number
  }
  isOnline: boolean
  isVerified: boolean
  lastLocationUpdate?: Date
  level: 'bronze' | 'silver' | 'gold'
  rating?: number
  serviceRadiusMiles: number
  stripeConnectId?: string
  totalJobs?: number
  totalReviews?: number
  verification?: {
    identityVerified: boolean
    backgroundCheckVerified: boolean
    insuranceVerified: boolean
    verifiedAt?: Date
  }
}

export interface ClientProfile {
  totalJobsPosted?: number
  preferredPaymentMethod?: string
  favoriteCleaners?: string[]
}

export interface Job {
  id: string
  clientId: string
  clientName: string
  clientEmail?: string
  clientPhone?: string
  jobType: JobType
  priority: JobPriority
  status: JobStatus
  address: string
  postcode?: string
  addressLine1?: string
  addressLine2?: string
  location: GeoLocation
  description: string
  requestedDate: Date
  requestedTime?: string
  estimatedDurationMinutes: number
  suggestedPrice: number
  requirements?: string[]
  photos?: string[]
  cleanerId?: string
  cleanerName?: string
  cleanerEmail?: string
  cleanerPhone?: string
  cleanerProfilePicture?: string
  approvedAt?: Date // When client approved the cleaner
  createdAt: Date
  updatedAt: Date
  acceptedAt?: Date
  completedAt?: Date
  completionNotes?: string
  completionPhotos?: string[]
  cancelledAt?: Date
  isPaid?: boolean
  paymentIntentId?: string
  paidAt?: Date
  paymentStatus?: string
  transferId?: string
  transferredAt?: Date
  platformFee?: number
  cleanerEarnings?: number
  rated?: boolean
  rating?: number
  review?: string
  reviewPhotos?: string[]
  ratedAt?: Date
  startedAt?: Date
  notificationsSentAt?: Date
  notifiedCleaners?: string[]
  paymentMethod?: PaymentMethod
  cleanerPaidPlatformFee?: boolean
  cleanerPlatformFeeAmount?: number
  cleanerPlatformFeeIntentId?: string
  cleanerPlatformFeePaidAt?: Date
  showPriceToCleaners?: boolean // Client can choose to hide/show job price to cleaners
}

export interface User {
  id: string
  email: string
  fullName: string
  role: 'client' | 'cleaner' | 'admin'
  phoneNumber?: string | null
  profilePicture?: string
  photoUrl?: string | null
  createdAt: Date
  updatedAt: Date
  hasSeenWelcome?: boolean
  isActive?: boolean
  totalCredits?: number
  referralCode?: string
  cleanerProfile?: CleanerProfile | null
  clientProfile?: ClientProfile | null
}

export interface Conversation {
  id: string
  jobId: string
  jobType: JobType
  participantIds: string[]
  participantNames: { [userId: string]: string }
  unreadCount: { [userId: string]: number }
  lastMessageAt: Date
}

export interface Requirement {
  id: string
  label: string
  category?: string
  isActive: boolean
  createdAt: Date
}
