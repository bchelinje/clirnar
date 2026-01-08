import { db } from '@/lib/firebase/config'
import { collection, doc, getDoc, getDocs, query, where, updateDoc, increment } from 'firebase/firestore'

export interface PromoCode {
  id: string
  code: string
  type: 'percentage' | 'fixed' | 'free_boost'
  value: number // Percentage (e.g., 10 for 10%) or fixed amount
  description: string
  minPurchase?: number
  maxDiscount?: number
  usageLimit?: number
  usedCount: number
  validFrom: Date
  validUntil: Date
  isActive: boolean
  applicableFor?: 'all' | 'new_users' | 'returning_users'
  jobTypes?: string[]
  createdBy: string
  createdAt: Date
}

export interface PromoValidation {
  valid: boolean
  discount: number
  message: string
  promoCode?: PromoCode
}

/**
 * Validate a promo code
 */
export async function validatePromoCode(
  code: string,
  userId: string,
  jobPrice: number,
  jobType?: string
): Promise<PromoValidation> {
  try {
    // Fetch promo code
    const promosQuery = query(
      collection(db, 'promo_codes'),
      where('code', '==', code.toUpperCase()),
      where('isActive', '==', true)
    )

    const snapshot = await getDocs(promosQuery)

    if (snapshot.empty) {
      return {
        valid: false,
        discount: 0,
        message: 'Invalid promo code',
      }
    }

    const promoDoc = snapshot.docs[0]
    const promo = {
      id: promoDoc.id,
      ...promoDoc.data(),
      validFrom: promoDoc.data().validFrom?.toDate() || new Date(),
      validUntil: promoDoc.data().validUntil?.toDate() || new Date(),
      createdAt: promoDoc.data().createdAt?.toDate() || new Date(),
    } as PromoCode

    // Check if code is still valid (date range)
    const now = new Date()
    if (now < promo.validFrom) {
      return {
        valid: false,
        discount: 0,
        message: 'This promo code is not yet active',
      }
    }

    if (now > promo.validUntil) {
      return {
        valid: false,
        discount: 0,
        message: 'This promo code has expired',
      }
    }

    // Check usage limit
    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
      return {
        valid: false,
        discount: 0,
        message: 'This promo code has reached its usage limit',
      }
    }

    // Check minimum purchase
    if (promo.minPurchase && jobPrice < promo.minPurchase) {
      return {
        valid: false,
        discount: 0,
        message: `Minimum purchase of £${promo.minPurchase} required`,
      }
    }

    // Check job type restriction
    if (promo.jobTypes && promo.jobTypes.length > 0) {
      if (!jobType || !promo.jobTypes.includes(jobType)) {
        return {
          valid: false,
          discount: 0,
          message: `This code is only valid for ${promo.jobTypes.join(', ')} jobs`,
        }
      }
    }

    // Check user eligibility
    if (promo.applicableFor && promo.applicableFor !== 'all') {
      const userDoc = await getDoc(doc(db, 'users', userId))
      const userData = userDoc.data()

      // Check if new user
      const jobsQuery = query(
        collection(db, 'jobs'),
        where('clientId', '==', userId),
        where('status', '==', 'completed')
      )
      const jobsSnapshot = await getDocs(jobsQuery)
      const isNewUser = jobsSnapshot.empty

      if (promo.applicableFor === 'new_users' && !isNewUser) {
        return {
          valid: false,
          discount: 0,
          message: 'This code is only for new users',
        }
      }

      if (promo.applicableFor === 'returning_users' && isNewUser) {
        return {
          valid: false,
          discount: 0,
          message: 'This code is only for returning users',
        }
      }
    }

    // Calculate discount
    let discount = 0

    if (promo.type === 'percentage') {
      discount = (jobPrice * promo.value) / 100

      // Apply max discount cap if exists
      if (promo.maxDiscount && discount > promo.maxDiscount) {
        discount = promo.maxDiscount
      }
    } else if (promo.type === 'fixed') {
      discount = promo.value
    }

    // Ensure discount doesn't exceed job price
    discount = Math.min(discount, jobPrice)

    return {
      valid: true,
      discount: Math.round(discount * 100) / 100,
      message: `£${discount.toFixed(2)} discount applied!`,
      promoCode: promo,
    }
  } catch (error) {
    console.error('Error validating promo code:', error)
    return {
      valid: false,
      discount: 0,
      message: 'Error validating promo code',
    }
  }
}

/**
 * Apply promo code (increment usage count)
 */
export async function applyPromoCode(promoId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'promo_codes', promoId), {
      usedCount: increment(1),
    })
  } catch (error) {
    console.error('Error applying promo code:', error)
    throw error
  }
}

/**
 * Generate a random promo code
 */
export function generatePromoCode(prefix: string = 'CLIRNAR'): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = prefix
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

/**
 * Format promo code for display
 */
export function formatPromoDiscount(promo: PromoCode): string {
  if (promo.type === 'percentage') {
    return `${promo.value}% off${promo.maxDiscount ? ` (max £${promo.maxDiscount})` : ''}`
  } else if (promo.type === 'fixed') {
    return `£${promo.value} off`
  } else if (promo.type === 'free_boost') {
    return 'Free priority boost'
  }
  return ''
}
