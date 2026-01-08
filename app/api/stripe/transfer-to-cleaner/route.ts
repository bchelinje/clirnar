import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { db } from '@/lib/firebase/config'
import { doc, getDoc, updateDoc } from 'firebase/firestore'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
})

const PLATFORM_FEE_PERCENTAGE = 0.15 // 15%

export async function POST(request: NextRequest) {
  try {
    const { jobId, paymentIntentId } = await request.json()

    // Get job details
    const jobDoc = await getDoc(doc(db, 'jobs', jobId))
    if (!jobDoc.exists()) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      )
    }

    const jobData = jobDoc.data()

    // Get cleaner's Stripe account ID
    const cleanerDoc = await getDoc(doc(db, 'users', jobData.cleanerId))
    if (!cleanerDoc.exists()) {
      return NextResponse.json(
        { error: 'Cleaner not found' },
        { status: 404 }
      )
    }

    const cleanerData = cleanerDoc.data()
    const stripeAccountId = cleanerData.stripeAccountId

    if (!stripeAccountId) {
      return NextResponse.json(
        { error: 'Cleaner has not set up payments' },
        { status: 400 }
      )
    }

    // Calculate amounts (convert from pounds to pence)
    const totalAmount = Math.round(jobData.suggestedPrice * 100)
    const platformFee = Math.round(totalAmount * PLATFORM_FEE_PERCENTAGE)
    const cleanerAmount = totalAmount - platformFee

    // Create transfer to cleaner's account
    const transfer = await stripe.transfers.create({
      amount: cleanerAmount,
      currency: 'gbp',
      destination: stripeAccountId,
      description: `Payment for job ${jobId}`,
      metadata: {
        jobId,
        cleanerId: jobData.cleanerId,
      },
    })

    // Update job with transfer details
    await updateDoc(doc(db, 'jobs', jobId), {
      transferId: transfer.id,
      transferredAt: new Date(),
      platformFee: platformFee / 100, // Convert back to pounds
      cleanerEarnings: cleanerAmount / 100,
    })

    return NextResponse.json({
      success: true,
      transferId: transfer.id,
      cleanerAmount: cleanerAmount / 100,
      platformFee: platformFee / 100,
    })
  } catch (error: any) {
    console.error('Transfer error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
