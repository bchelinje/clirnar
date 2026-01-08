import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { recordJobAccess } from '@/lib/utils/job-access'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia'
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

/**
 * POST /api/webhooks/stripe
 * Handle Stripe webhook events
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('stripe-signature')!

    console.log('🔔 Webhook received:', {
      hasSignature: !!signature,
      hasSecret: !!webhookSecret,
      secretPreview: webhookSecret ? webhookSecret.substring(0, 10) + '...' : 'MISSING'
    })

    // Verify webhook signature
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
      console.log('✅ Webhook signature verified. Event type:', event.type)
    } catch (err: any) {
      console.error('❌ Webhook signature verification failed:', err.message)
      console.error('Check your STRIPE_WEBHOOK_SECRET in .env.local')
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      )
    }

    // Handle Checkout Session completion (new flow)
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session

      // Check if this is a job access payment
      if (session.metadata?.type === 'job_access') {
        const { cleanerId, jobId } = session.metadata

        console.log('🎉 Job access checkout completed:', {
          cleanerId,
          jobId,
          sessionId: session.id,
          paymentIntentId: session.payment_intent,
          paymentStatus: session.payment_status
        })

        // Record job access in Firestore
        try {
          const result = await recordJobAccess(cleanerId, jobId, session.payment_intent as string)
          if (result) {
            console.log('✅ Job access recorded successfully in Firestore:', result.id)
          } else {
            console.error('❌ Failed to record job access - recordJobAccess returned null')
          }
        } catch (error: any) {
          console.error('❌ Error recording job access:', error.message)
          throw error // Re-throw to return 500 to Stripe
        }
      }
    }

    // Handle payment success (old flow - keep for backward compatibility)
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent

      // Check if this is a job access payment
      if (paymentIntent.metadata.type === 'job_access') {
        const { cleanerId, jobId } = paymentIntent.metadata

        console.log('Job access payment succeeded:', {
          cleanerId,
          jobId,
          paymentIntentId: paymentIntent.id
        })

        // Record job access in Firestore
        await recordJobAccess(cleanerId, jobId, paymentIntent.id)

        console.log('Job access recorded successfully')
      }
    }

    // Handle payment failure
    if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent
      console.error('Payment failed:', paymentIntent.id, paymentIntent.last_payment_error?.message)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: error.message || 'Webhook handling failed' },
      { status: 500 }
    )
  }
}
