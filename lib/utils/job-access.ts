/**
 * Job Access Payment System
 *
 * Cleaners pay £10 to accept/view full job details
 * Platform gets paid upfront before job happens
 * Client and cleaner settle payment directly after job completion
 */

import { db } from '@/lib/firebase/config'
import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore'

// Constants - Configurable via environment variable
export const JOB_ACCESS_FEE = parseFloat(process.env.NEXT_PUBLIC_JOB_ACCESS_FEE || '10') // Default £10 per job acceptance

// Types
export interface JobAccess {
  id: string
  jobId: string
  cleanerId: string
  clientId: string
  amountPaid: number
  paymentIntentId: string
  paidAt: Timestamp
  jobDetails: {
    jobType: string
    address: string
    clientName: string
    clientEmail: string
    clientPhone?: string
    suggestedPrice: number
  }
  createdAt: Timestamp
}

export interface JobAccessStatus {
  hasAccess: boolean
  accessRecord?: JobAccess
}

/**
 * Check if cleaner has paid to access this job
 */
export async function checkJobAccess(
  cleanerId: string,
  jobId: string
): Promise<JobAccessStatus> {
  try {
    const accessQuery = query(
      collection(db, 'job_access'),
      where('cleanerId', '==', cleanerId),
      where('jobId', '==', jobId)
    )

    const snapshot = await getDocs(accessQuery)

    if (snapshot.empty) {
      return { hasAccess: false }
    }

    const accessRecord = {
      id: snapshot.docs[0].id,
      ...snapshot.docs[0].data()
    } as JobAccess

    return {
      hasAccess: true,
      accessRecord
    }
  } catch (error) {
    console.error('Error checking job access:', error)
    return { hasAccess: false }
  }
}

/**
 * Get all jobs the cleaner has paid to access
 */
export async function getCleanerAccessedJobs(cleanerId: string): Promise<string[]> {
  try {
    console.log('🔍 Loading accessed jobs for cleaner:', cleanerId)
    const accessQuery = query(
      collection(db, 'job_access'),
      where('cleanerId', '==', cleanerId)
    )

    const snapshot = await getDocs(accessQuery)
    const jobIds = snapshot.docs.map(doc => doc.data().jobId)
    console.log(`✅ Found ${jobIds.length} accessed jobs:`, jobIds)
    return jobIds
  } catch (error) {
    console.error('❌ Error getting accessed jobs:', error)
    return []
  }
}

/**
 * Record job access after successful payment
 * Called by Stripe webhook after payment succeeds
 */
export async function recordJobAccess(
  cleanerId: string,
  jobId: string,
  paymentIntentId: string
): Promise<JobAccess | null> {
  try {
    console.log('📝 Recording job access:', { cleanerId, jobId, paymentIntentId })

    // Check if already exists (prevent duplicates)
    const existingQuery = query(
      collection(db, 'job_access'),
      where('cleanerId', '==', cleanerId),
      where('jobId', '==', jobId)
    )
    const existingSnapshot = await getDocs(existingQuery)
    if (!existingSnapshot.empty) {
      console.log('⚠️ Job access already exists - skipping duplicate')
      return {
        id: existingSnapshot.docs[0].id,
        ...existingSnapshot.docs[0].data()
      } as JobAccess
    }

    // Get job details
    console.log('🔍 Fetching job details...')
    const jobDoc = await getDoc(doc(db, 'jobs', jobId))
    if (!jobDoc.exists()) {
      console.error('❌ Job not found:', jobId)
      throw new Error('Job not found')
    }

    const jobData = jobDoc.data()
    console.log('✅ Job found:', jobData.jobType, jobData.address)

    // Create access record
    const accessData = {
      jobId,
      cleanerId,
      clientId: jobData.clientId,
      amountPaid: JOB_ACCESS_FEE,
      paymentIntentId,
      paidAt: serverTimestamp(),
      jobDetails: {
        jobType: jobData.jobType,
        address: jobData.address,
        clientName: jobData.clientName,
        clientEmail: jobData.clientEmail,
        clientPhone: jobData.clientPhone || null,
        suggestedPrice: jobData.suggestedPrice
      },
      createdAt: serverTimestamp()
    }

    console.log('💾 Writing to Firestore job_access collection...')
    const docRef = await addDoc(collection(db, 'job_access'), accessData)
    console.log('✅ Job access recorded with ID:', docRef.id)

    return {
      id: docRef.id,
      ...accessData,
      paidAt: Timestamp.now(),
      createdAt: Timestamp.now()
    } as JobAccess
  } catch (error: any) {
    console.error('❌ Error recording job access:', error.message || error)
    return null
  }
}

/**
 * Get analytics for job access payments
 */
export async function getJobAccessAnalytics(startDate?: Date, endDate?: Date) {
  try {
    let accessQuery = query(collection(db, 'job_access'))

    if (startDate && endDate) {
      accessQuery = query(
        collection(db, 'job_access'),
        where('paidAt', '>=', Timestamp.fromDate(startDate)),
        where('paidAt', '<=', Timestamp.fromDate(endDate))
      )
    }

    const snapshot = await getDocs(accessQuery)
    const totalRevenue = snapshot.docs.reduce(
      (sum, doc) => sum + (doc.data().amountPaid || 0),
      0
    )

    return {
      totalAccessPayments: snapshot.size,
      totalRevenue,
      averagePerAccess: snapshot.size > 0 ? totalRevenue / snapshot.size : 0
    }
  } catch (error) {
    console.error('Error getting job access analytics:', error)
    return {
      totalAccessPayments: 0,
      totalRevenue: 0,
      averagePerAccess: 0
    }
  }
}

/**
 * Get all cleaners who paid to access a specific job
 */
export async function getJobAccessList(jobId: string): Promise<JobAccess[]> {
  try {
    const accessQuery = query(
      collection(db, 'job_access'),
      where('jobId', '==', jobId)
    )

    const snapshot = await getDocs(accessQuery)
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as JobAccess[]
  } catch (error) {
    console.error('Error getting job access list:', error)
    return []
  }
}
