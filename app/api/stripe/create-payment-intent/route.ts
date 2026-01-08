import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
})

const PLATFORM_FEE_PERCENTAGE = 0.15 // 15% platform commission

export async function POST(request: NextRequest) {
  try {
    const { amount, jobId, cleanerId } = await request.json()

    // Calculate platform fee
    const platformFeeAmount = Math.round(amount * PLATFORM_FEE_PERCENTAGE)

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to pence/cents
      currency: 'gbp',
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        jobId,
        cleanerId,
        platformFee: platformFeeAmount.toString(),
      },
      // Money is captured but NOT transferred yet (escrow)
      capture_method: 'automatic',
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    })
  } catch (error: any) {
    console.error('Payment intent creation error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
