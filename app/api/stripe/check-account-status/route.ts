import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
})

export async function POST(request: NextRequest) {
  try {
    const { accountId } = await request.json()

    const account = await stripe.accounts.retrieve(accountId)

    return NextResponse.json({
      detailsSubmitted: account.details_submitted,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
    })
  } catch (error: any) {
    console.error('Account status check error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
