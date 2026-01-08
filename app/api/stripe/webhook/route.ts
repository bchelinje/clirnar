import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { db } from '@/lib/firebase/config'
import { doc, updateDoc, getDoc } from 'firebase/firestore'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message)
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    )
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        const jobId = paymentIntent.metadata.jobId

        if (jobId) {
          // Update job as paid
          await updateDoc(doc(db, 'jobs', jobId), {
            isPaid: true,
            paymentIntentId: paymentIntent.id,
            paidAt: new Date(),
            paymentStatus: 'succeeded',
          })
        }
        break

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object as Stripe.PaymentIntent
        const failedJobId = failedPayment.metadata.jobId

        if (failedJobId) {
          await updateDoc(doc(db, 'jobs', failedJobId), {
            paymentStatus: 'failed',
          })
        }
        break

      case 'transfer.created':
        const transfer = event.data.object as Stripe.Transfer
        console.log('Transfer created:', transfer.id)
        break

      case 'account.updated':
        const account = event.data.object as Stripe.Account
        // Update user's account status in Firestore
        console.log('Account updated:', account.id)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Webhook handler error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
