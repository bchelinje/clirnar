import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { JOB_ACCESS_FEE } from '@/lib/utils/job-access'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia'
})

/**
 * POST /api/payments/checkout-session
 * Create Stripe Checkout session for job access payment
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cleanerId, jobId, jobType, jobPrice } = body

    // Validate input
    if (!cleanerId || !jobId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get the base URL for redirects
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || request.headers.get('origin') || 'http://localhost:3000'

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'gbp',
            product_data: {
              name: 'Job Access Fee',
              description: `Unlock job details - ${jobType || 'Cleaning Job'} (£${jobPrice || 'TBD'})`,
              images: ['https://via.placeholder.com/300x200.png?text=Clirnar'], // Replace with your logo
            },
            unit_amount: Math.round(JOB_ACCESS_FEE * 100), // Convert to pence
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${baseUrl}/cleaner/available-jobs?payment=success&job_id=${jobId}`,
      cancel_url: `${baseUrl}/cleaner/available-jobs?payment=cancelled`,
      metadata: {
        type: 'job_access',
        cleanerId,
        jobId,
        fee: JOB_ACCESS_FEE.toString(),
      },
      customer_email: undefined, // Optional: can pass cleaner email if available
    })

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    })
  } catch (error: any) {
    console.error('Checkout session creation error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}
