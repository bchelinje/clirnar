# Stripe Checkout Implementation - Complete Guide

## What Was Implemented ✅

### 1. **Paid Jobs Badge in Marketplace**
Jobs you've already paid for now show a **"✓ Paid"** badge in green at the top of the card.

**Why:** So cleaners know which jobs they've already unlocked and don't pay twice.

**Visual:**
```
┌─────────────────────────────────┐
│ Home Cleaning    [✓ Paid] [⚡]  │  ← Green badge
│ SW1A 1AA                        │
│ John Smith ✓ (unlocked)         │
│ [Accept Job] ← Ready to accept  │
└─────────────────────────────────┘
```

---

### 2. **Stripe Checkout Integration**
Full card payment processing via Stripe's hosted checkout page.

**How It Works:**

1. **Cleaner clicks:** "Pay £10 with Card" button
2. **Redirects to:** Stripe's secure checkout page (checkout.stripe.com)
3. **Cleaner enters:** Card details on Stripe's website (not yours!)
4. **Stripe processes:** Payment securely
5. **Redirects back:** To your marketplace with success/cancel
6. **Webhook confirms:** Payment and unlocks job in Firestore

**Benefits:**
- ✅ **PCI Compliant** - You don't handle card data
- ✅ **Mobile Optimized** - Works perfectly on phones
- ✅ **Fraud Prevention** - Stripe's built-in security
- ✅ **Multiple Payment Methods** - Cards, Apple Pay, Google Pay
- ✅ **No Coding** - Stripe builds the form for you

---

## Files Created/Modified

### New API Endpoints

#### 1. `/app/api/payments/checkout-session/route.ts` (NEW)
Creates Stripe Checkout sessions.

**What it does:**
- Takes: cleanerId, jobId, jobType, jobPrice
- Creates: Stripe Checkout session
- Returns: Checkout URL
- Redirects success to: `/cleaner/available-jobs?payment=success&job_id=XXX`
- Redirects cancel to: `/cleaner/available-jobs?payment=cancelled`

**Code Summary:**
```typescript
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{
    price_data: {
      currency: 'gbp',
      product_data: {
        name: 'Job Access Fee',
        description: `Unlock job details - ${jobType} (£${jobPrice})`
      },
      unit_amount: JOB_ACCESS_FEE * 100 // £10 = 1000 pence
    },
    quantity: 1
  }],
  mode: 'payment',
  success_url: `${baseUrl}/cleaner/available-jobs?payment=success&job_id=${jobId}`,
  cancel_url: `${baseUrl}/cleaner/available-jobs?payment=cancelled`,
  metadata: { type: 'job_access', cleanerId, jobId, fee: '10' }
})
```

---

### Modified Files

#### 2. `/app/api/webhooks/stripe/route.ts` (UPDATED)
Added handler for `checkout.session.completed` event.

**What changed:**
- Old: Only handled `payment_intent.succeeded`
- New: Also handles `checkout.session.completed`
- Why: Stripe Checkout uses session events, not just payment intents

**Code Added:**
```typescript
if (event.type === 'checkout.session.completed') {
  const session = event.data.object
  if (session.metadata?.type === 'job_access') {
    const { cleanerId, jobId } = session.metadata
    await recordJobAccess(cleanerId, jobId, session.payment_intent)
  }
}
```

---

#### 3. `/components/PayToAcceptJobModal.tsx` (UPDATED)
Changed from placeholder payment to Stripe Checkout redirect.

**What changed:**
- Old: Had placeholder code with `tok_visa` test token
- New: Creates checkout session and redirects to Stripe
- Button text: "Pay £10 with Card" (with card icon)
- Loading state: "Redirecting to checkout..."

**Before:**
```typescript
// Old - broken placeholder
const { error } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: { card: { token: 'tok_visa' } } // ❌ Doesn't work
})
```

**After:**
```typescript
// New - working Stripe Checkout
const response = await fetch('/api/payments/checkout-session', {
  method: 'POST',
  body: JSON.stringify({ cleanerId, jobId, jobType, jobPrice })
})
const { url } = await response.json()
window.location.href = url // ✅ Redirects to Stripe
```

---

#### 4. `/app/cleaner/available-jobs/page.tsx` (UPDATED)
Added payment success/cancel handling.

**What changed:**
- Added `useSearchParams()` to read URL parameters
- Added useEffect to detect `?payment=success` or `?payment=cancelled`
- Shows toast notifications
- Cleans up URL after showing message
- Added green "✓ Paid" badge to paid jobs

**Success Handler:**
```typescript
useEffect(() => {
  const paymentStatus = searchParams.get('payment')
  const jobId = searchParams.get('job_id')

  if (paymentStatus === 'success' && jobId) {
    toast.success('Payment successful! You can now accept this job.')
    router.replace('/cleaner/available-jobs') // Clean URL
  } else if (paymentStatus === 'cancelled') {
    toast.error('Payment cancelled. You can try again anytime.')
    router.replace('/cleaner/available-jobs')
  }
}, [searchParams, router])
```

**Badge Display:**
```typescript
{hasAccess && (
  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-green-400 text-green-900">
    ✓ Paid
  </span>
)}
```

---

#### 5. `/.env.example` (UPDATED)
Added `NEXT_PUBLIC_BASE_URL` for Stripe redirects.

**What added:**
```env
# Base URL (for Stripe redirects)
# Development: http://localhost:3000
# Production: https://yourdomain.com
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

**Why needed:** Stripe needs to know where to redirect after payment.

---

## Payment Flow Diagram

```
Cleaner                    Your Server              Stripe
   |                           |                       |
   |  1. Click "Pay £10"       |                       |
   |-------------------------->|                       |
   |                           |                       |
   |                           | 2. Create session     |
   |                           |---------------------->|
   |                           |                       |
   |                           | 3. Return URL         |
   |                           |<----------------------|
   |                           |                       |
   | 4. Redirect to Stripe     |                       |
   |-------------------------------------------------->|
   |                           |                       |
   | 5. Enter card details     |                       |
   |                           |                       |
   | 6. Process payment        |                       |
   |                           |                       |
   | 7. Redirect back          |                       |
   |<--------------------------------------------------|
   |                           |                       |
   | 8. Success toast          |                       |
   |                           |                       |
   |                           | 9. Webhook: success   |
   |                           |<----------------------|
   |                           |                       |
   |                           | 10. Record in Firestore
   |                           |                       |
   | 11. Reload jobs           |                       |
   | (sees "✓ Paid" badge)     |                       |
```

---

## Environment Variables Needed

Add to `.env.local`:

```env
# Stripe Keys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Job Access Fee
NEXT_PUBLIC_JOB_ACCESS_FEE=10

# Base URL for redirects
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

**For Production:**
```env
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
```

---

## Webhook Configuration

### Stripe Dashboard Setup

1. Go to: **Developers → Webhooks**
2. Add endpoint: `https://yourdomain.com/api/webhooks/stripe`
3. Select events:
   - ✅ `checkout.session.completed`
   - ✅ `payment_intent.succeeded`
   - ✅ `payment_intent.payment_failed`
4. Copy **Signing secret** to `STRIPE_WEBHOOK_SECRET`

### Local Development

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe

# Copy the whsec_... secret to .env.local
```

---

## Testing the Flow

### Step 1: Start Dev Environment

```bash
# Terminal 1: Dev server
npm run dev

# Terminal 2: Stripe webhook
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe
```

### Step 2: Post a Job (as Client)

1. Login as client
2. Go to Dashboard
3. Click "Post a Job"
4. Fill in details
5. Submit (FREE - no payment)

### Step 3: Pay to Accept (as Cleaner)

1. Login as cleaner
2. Go to "Available Jobs"
3. See job with:
   - Client name: "John S***" 🔒 (hidden)
   - Button: "Pay £10 to Accept" (amber/orange)
4. Click button
5. **Payment modal opens**
6. Click "Pay £10 with Card"
7. **Redirects to Stripe Checkout page** ✅
8. Enter test card: `4242 4242 4242 4242`
9. Expiry: `12/34`, CVC: `123`, ZIP: `12345`
10. Click "Pay"
11. **Redirects back** to marketplace
12. **Success toast** appears ✅
13. Job now shows:
    - "✓ Paid" badge (green)
    - Client name: "John Smith" ✓ (unlocked)
    - Button: "Accept Job" (teal/cyan)

### Step 4: Accept the Job

1. Click "Accept Job"
2. Job status → "accepted"
3. Redirect to dashboard

### Step 5: Verify in Firestore

Check collections:
- `jobs`: Status = "accepted", cleanerId set
- `job_access`: New record created with payment details

### Step 6: Verify in Stripe Dashboard

1. Go to: **Payments**
2. See: £10.00 payment
3. Status: **Succeeded** ✅

---

## Test Cards

### Success
```
Card: 4242 4242 4242 4242
Expiry: 12/34
CVC: 123
ZIP: 12345
```

### Decline
```
Card: 4000 0000 0000 0002
(Payment will be declined)
```

### Requires 3D Secure
```
Card: 4000 0025 0000 3155
(Will show authentication challenge)
```

---

## What Users See

### Before Payment (Locked 🔒)

**Marketplace Card:**
```
┌─────────────────────────────────┐
│ Deep Clean          [⚡ Instant] │
│ 📍 SW1A 1AA                     │
│ 👤 John S*** 🔒                 │
│ 💰 £150                         │
│ [View Details]                  │
│ [🔒 Pay £10 to Accept]          │
└─────────────────────────────────┘
```

**Modal:**
- Address: "SW1A 1AA (Area only)" 🔒
- Client: "John S***" 🔒
- Lock icons visible

---

### After Payment (Unlocked ✓)

**Marketplace Card:**
```
┌─────────────────────────────────┐
│ Deep Clean    [✓ Paid] [⚡]     │ ← Green badge
│ 📍 123 Baker St, SW1A 1AA       │
│ 👤 John Smith ✓                 │
│ 💰 £150                         │
│ [View Details]                  │
│ [✓ Accept Job]                  │ ← Teal button
└─────────────────────────────────┘
```

**Modal:**
- Address: "123 Baker Street, London, SW1A 1AA" ✓
- Client: "John Smith" ✓
- No lock icons

---

## Revenue Tracking

### Per Payment
- Cleaner pays: **£10.00**
- Stripe fee: **£0.30** (2.9% + 20p)
- Your revenue: **£9.70**

### Monthly (Example)
- 100 payments/month
- Gross: £1,000
- Stripe fees: £30
- **Net: £970/month** 💰

---

## Troubleshooting

### "Webhook signature verification failed"
```bash
# Make sure webhook secret matches
echo $STRIPE_WEBHOOK_SECRET

# Restart Stripe CLI
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe
```

### "Redirect URL not working"
```bash
# Check BASE_URL is set
echo $NEXT_PUBLIC_BASE_URL

# Should be: http://localhost:3000
# In production: https://yourdomain.com
```

### "Job not unlocking after payment"
```bash
# Check webhook received event
# Look in terminal running stripe listen

# Check Firestore
# Collection: job_access
# Should have new document with cleanerId + jobId
```

### "Payment succeeds but no redirect"
```bash
# Check success_url in checkout session
# Should end with: ?payment=success&job_id=XXX

# Check browser console for errors
```

---

## Security Notes

### ✅ Secure
- Card data never touches your server
- Stripe handles PCI compliance
- Webhook signature verification enabled
- Amount validation server-side
- Duplicate payment prevention

### ❌ Don't Do
- Don't store card numbers
- Don't process payments client-side
- Don't skip webhook signature verification
- Don't trust client-side amount

---

## Next Steps

### For Production

1. **Get Live Keys:**
   - Stripe Dashboard → Get live API keys
   - Replace test keys in `.env`

2. **Configure Webhook:**
   - Add production endpoint URL
   - Copy live webhook secret
   - Test with real payment (small amount)

3. **Set BASE_URL:**
   ```env
   NEXT_PUBLIC_BASE_URL=https://yourdomain.com
   ```

4. **Test Live Payment:**
   - Use real card (will be charged!)
   - Verify webhook received
   - Check Firestore updated
   - Confirm job unlocked

5. **Go Live! 🚀**

---

## Support

If issues:
1. Check Stripe Dashboard → Logs
2. Check webhook events in Stripe CLI
3. Check browser console
4. Check Firestore `job_access` collection
5. Verify environment variables

---

## Success! 🎉

You now have:
- ✅ Secure Stripe Checkout integration
- ✅ Automatic payment tracking
- ✅ Clear paid/unpaid job indicators
- ✅ Success/cancel handling
- ✅ Webhook confirmation
- ✅ Ready for production!

**Your marketplace is ready to accept payments!** 💳💰
