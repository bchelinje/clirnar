import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { JOB_ACCESS_FEE } from '@/lib/utils/job-access'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia'
})

/**
 * POST /api/payments/job-access
 * Create payment intent for £10 job access fee
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cleanerId, jobId, amount } = body

    // Validate input
    if (!cleanerId || !jobId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate amount
    if (amount !== JOB_ACCESS_FEE) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // Convert £10 to pence (1000)
      currency: 'gbp',
      metadata: {
        type: 'job_access',
        cleanerId,
        jobId,
        fee: amount
      },
      description: `Job Access Fee - Job ID: ${jobId}`,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never'
      }
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    })
  } catch (error: any) {
    console.error('Payment intent creation error:', error)
    return NextResponse.json(
      { error: error.message || 'Payment failed' },
      { status: 500 }
    )
  }
}
