# Payment Unlock Fix - Testing Guide

## What Was Fixed

**Problem:** Payment succeeded but job still showed "Pay £10 to Accept" button instead of unlocking.

**Root Cause:** After successful payment and redirect from Stripe, the code showed a success toast but **never reloaded the list of jobs you've paid for**.

**Solution:** Updated `/app/cleaner/available-jobs/page.tsx` to reload `accessedJobIds` after payment success.

---

## Changes Made

### 1. `/app/cleaner/available-jobs/page.tsx`
**Line 40-64:** Updated payment success handler

**Before:**
```typescript
useEffect(() => {
  const paymentStatus = searchParams.get('payment')
  const jobId = searchParams.get('job_id')

  if (paymentStatus === 'success' && jobId) {
    toast.success('Payment successful! You can now accept this job.')
    router.replace('/cleaner/available-jobs')  // ❌ Just shows toast and cleans URL
  }
}, [searchParams, router])
```

**After:**
```typescript
useEffect(() => {
  const paymentStatus = searchParams.get('payment')
  const jobId = searchParams.get('job_id')

  if (paymentStatus === 'success' && jobId) {
    // ✅ CRITICAL FIX: Reload accessed jobs list
    const reloadAccessedJobs = async () => {
      if (userData?.id) {
        console.log('💳 Payment successful - reloading accessed jobs...')
        const accessedIds = await getCleanerAccessedJobs(userData.id)
        console.log('✅ Accessed jobs reloaded:', accessedIds)
        setAccessedJobIds(accessedIds)
        toast.success('Payment successful! You can now accept this job.')
      }
    }
    reloadAccessedJobs()
    router.replace('/cleaner/available-jobs')
  }
}, [searchParams, router, userData?.id])  // ✅ Added userData?.id dependency
```

---

### 2. `/lib/utils/job-access.ts`
**Lines 88-104:** Added detailed logging to `getCleanerAccessedJobs()`

**Added:**
- Console logs showing cleaner ID
- Count of accessed jobs found
- List of job IDs returned

**Lines 107-174:** Enhanced `recordJobAccess()` with:
- Step-by-step logging
- Duplicate prevention (checks if access already exists)
- Better error messages
- Firestore operation tracking

---

### 3. `/app/api/webhooks/stripe/route.ts`
**Lines 32-61:** Enhanced webhook handler

**Added:**
- Detailed logging for checkout completion
- Try-catch around `recordJobAccess` call
- Success/failure logging
- Payment status tracking

---

## How to Test

### Step 1: Start Development Environment

**Terminal 1:** Start Next.js dev server
```bash
cd /Users/bless/Projects/clirnar
npm run dev
# or
bun dev
```

**Terminal 2:** Start Stripe webhook listener
```bash
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe
```

**Important:** Copy the webhook signing secret (`whsec_...`) and add to `.env.local`:
```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

### Step 2: Post a Test Job (as Client)

1. Open browser: `http://localhost:3000`
2. Login as **Client**
3. Go to Dashboard
4. Click "Post a Job"
5. Fill in details:
   - Job Type: Home Cleaning
   - Address: 123 Test Street, London, SW1A 1AA
   - Date: Tomorrow
   - Price: £100
6. Click "Post Job"
7. **Verify:** No payment method selection (clients post FREE)

---

### Step 3: Pay for Job (as Cleaner)

1. **Logout** and login as **Cleaner**
2. Go to "Available Jobs"
3. Find the job you just posted
4. **Expected state BEFORE payment:**
   - ❌ No "✓ Paid" badge
   - Client name: "John S***" 🔒 (hidden)
   - Button: "🔒 Pay £10 to Accept" (amber/orange color)
5. Click "Pay £10 to Accept" button
6. **Payment modal opens**
7. Click "Pay £10 with Card"
8. **Redirects to Stripe Checkout page**
9. Enter test card details:
   - Card: `4242 4242 4242 4242`
   - Expiry: `12/34`
   - CVC: `123`
   - ZIP: `12345`
10. Click "Pay" button
11. **Stripe processes payment** (should take 2-3 seconds)
12. **Redirects back** to marketplace with `?payment=success&job_id=XXX`

---

### Step 4: Verify Job Unlocked

**After redirect, you should see:**

1. ✅ **Success toast appears:** "Payment successful! You can now accept this job."
2. ✅ **Green "✓ Paid" badge** appears on job card
3. ✅ **Client name unlocked:** "John Smith" ✓ (full name visible)
4. ✅ **Button changes:** "✓ Accept Job" (teal/cyan color)
5. ✅ **No lock icons** on client name

**Visual comparison:**

```
BEFORE PAYMENT:
┌─────────────────────────────────┐
│ Home Cleaning          [⚡]     │
│ 📍 SW1A 1AA                     │
│ 👤 John S*** 🔒                 │
│ [🔒 Pay £10 to Accept]          │ ← Amber button
└─────────────────────────────────┘

AFTER PAYMENT:
┌─────────────────────────────────┐
│ Home Cleaning    [✓ Paid] [⚡]  │ ← Green badge
│ 📍 123 Test Street, SW1A 1AA    │
│ 👤 John Smith ✓                 │ ← Full name
│ [✓ Accept Job]                  │ ← Teal button
└─────────────────────────────────┘
```

---

### Step 5: Check Browser Console Logs

Open Developer Tools (F12) → Console tab

**You should see:**
```
💳 Payment successful - reloading accessed jobs...
🔍 Loading accessed jobs for cleaner: <cleanerId>
✅ Found 1 accessed jobs: ['<jobId>']
✅ Accessed jobs reloaded: ['<jobId>']
```

---

### Step 6: Check Terminal Logs (Webhook)

In the terminal running `stripe listen`, you should see:

```
🎉 Job access checkout completed: {
  cleanerId: '...',
  jobId: '...',
  sessionId: 'cs_...',
  paymentIntentId: 'pi_...',
  paymentStatus: 'paid'
}
📝 Recording job access: { cleanerId: '...', jobId: '...', paymentIntentId: 'pi_...' }
🔍 Fetching job details...
✅ Job found: home 123 Test Street, London, SW1A 1AA
💾 Writing to Firestore job_access collection...
✅ Job access recorded with ID: <documentId>
✅ Job access recorded successfully in Firestore: <documentId>
```

---

### Step 7: Verify in Firestore Console

1. Go to: https://console.firebase.google.com
2. Select your project: **clirnar**
3. Click: **Firestore Database**
4. Find collection: **`job_access`**
5. **You should see a new document with:**
   - `cleanerId`: Your cleaner user ID
   - `jobId`: The job ID
   - `amountPaid`: 10
   - `paymentIntentId`: pi_...
   - `paidAt`: Timestamp
   - `jobDetails`: Object with client info

---

### Step 8: Verify in Stripe Dashboard

1. Go to: https://dashboard.stripe.com/test/payments
2. **You should see:**
   - Amount: £10.00
   - Status: **Succeeded** ✅
   - Description: Job Access Fee - Home Cleaning (£100)

---

### Step 9: Accept the Job

1. Click "Accept Job" button (should be teal/cyan now)
2. **Expected:**
   - Toast: "Job accepted successfully!"
   - Redirect to: `/cleaner/dashboard`
   - Job status changes to "accepted"

---

## Troubleshooting

### Issue 1: Still shows "Pay £10 to Accept" after payment

**Check:**
1. Browser console - do you see "Accessed jobs reloaded"?
2. Stripe webhook logs - did webhook fire?
3. Firestore - is there a record in `job_access` collection?

**Debug steps:**
```bash
# Check if webhook is running
# Terminal with stripe listen should show events

# Check browser console
# Should show: "✅ Accessed jobs reloaded: ['jobId']"

# Check Firestore manually
# Go to Firebase Console → Firestore → job_access collection
```

---

### Issue 2: Webhook not firing

**Symptoms:**
- No logs in terminal running `stripe listen`
- No record created in Firestore

**Solution:**
```bash
# Kill existing stripe listen
pkill stripe

# Restart webhook listener
stripe listen --forward-to http://localhost:3000/api/webhooks/stripe

# Copy NEW webhook secret
# Update .env.local with new STRIPE_WEBHOOK_SECRET

# Restart Next.js dev server
npm run dev
```

---

### Issue 3: "Job not found" error in logs

**Cause:** Job was deleted or jobId is incorrect

**Solution:**
1. Create a fresh test job
2. Ensure job exists in Firestore `jobs` collection
3. Verify jobId matches in payment metadata

---

### Issue 4: Payment succeeds but no redirect

**Symptoms:**
- Stripe shows payment succeeded
- But you stay on Stripe checkout page

**Check:**
```bash
# Verify NEXT_PUBLIC_BASE_URL is set
echo $NEXT_PUBLIC_BASE_URL
# Should output: http://localhost:3000

# If not set, add to .env.local:
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# Restart dev server
npm run dev
```

---

### Issue 5: Firestore permission denied

**Symptoms:**
- Webhook logs: "❌ Error recording job access: Permission denied"

**Solution:**
Update Firestore security rules to allow server-side writes:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /job_access/{accessId} {
      // Allow server (webhook) to write
      allow write: if true;  // Webhook runs server-side

      // Cleaners can read their own access records
      allow read: if request.auth != null &&
                     resource.data.cleanerId == request.auth.uid;
    }
  }
}
```

**Note:** Server-side code (webhooks) bypasses security rules, so this should work. But if using client-side Firebase SDK in webhook (not recommended), update rules.

---

## Expected Flow (Summary)

```
1. Cleaner clicks "Pay £10 to Accept"
   ↓
2. Modal opens → "Pay £10 with Card"
   ↓
3. Redirects to Stripe Checkout (checkout.stripe.com)
   ↓
4. Cleaner enters card: 4242 4242 4242 4242
   ↓
5. Stripe processes payment (~2s)
   ↓
6. Redirects back: /cleaner/available-jobs?payment=success&job_id=XXX
   ↓
7. useEffect detects ?payment=success
   ↓
8. Calls getCleanerAccessedJobs(cleanerId)
   ↓
9. Updates accessedJobIds state
   ↓
10. Component re-renders with:
    - ✓ Paid badge
    - Full client name
    - "Accept Job" button (teal)
    ↓
11. Success toast: "Payment successful!"
    ↓
12. URL cleaned: /cleaner/available-jobs

PARALLEL: Webhook flow
   ↓
1. Stripe sends checkout.session.completed event
   ↓
2. /api/webhooks/stripe receives event
   ↓
3. Verifies signature
   ↓
4. Extracts: cleanerId, jobId, paymentIntentId
   ↓
5. Calls recordJobAccess()
   ↓
6. Fetches job from Firestore
   ↓
7. Writes to job_access collection
   ↓
8. Returns success to Stripe
```

---

## Testing Different Scenarios

### Test 1: Payment Decline
```
Card: 4000 0000 0000 0002
Expected: Payment fails, stays on Stripe, no charge, can retry
```

### Test 2: 3D Secure Auth
```
Card: 4000 0025 0000 3155
Expected: Shows authentication popup, then succeeds
```

### Test 3: Cancel Payment
```
Action: Click "Back" button on Stripe page
Expected: Redirects with ?payment=cancelled, shows error toast
```

### Test 4: Pay for Same Job Twice
```
Action: Pay for job, then try to pay again
Expected:
- First payment: Creates job_access record
- Second attempt: Shows "Already paid" (prevented by duplicate check)
- Webhook logs: "⚠️ Job access already exists - skipping duplicate"
```

---

## Success Criteria

✅ All must pass:

1. Payment succeeds on Stripe
2. Redirects back to marketplace
3. Success toast appears
4. Green "✓ Paid" badge shows
5. Client name unlocked (full name visible)
6. Button changes to "Accept Job" (teal color)
7. Firestore has record in `job_access` collection
8. Stripe Dashboard shows £10 payment
9. Browser console shows "Accessed jobs reloaded"
10. Terminal shows webhook logs

---

## Clean Up Test Data

After testing, clear Firestore data:

```bash
# Option 1: Firebase CLI
firebase firestore:delete job_access --recursive --yes
firebase firestore:delete jobs --recursive --yes

# Option 2: Firebase Console
# Go to Firestore → Select collection → Delete all documents

# Option 3: Use the script
npx tsx scripts/clear-firestore-simple.ts
```

See `CLEAR_FIRESTORE_GUIDE.md` for more options.

---

## What's Next?

### For Development:
- ✅ Test thoroughly with different cards
- ✅ Test payment failures and cancellations
- ✅ Test multiple cleaners paying for same job
- ✅ Verify no duplicate payments possible

### For Production:
1. Get live Stripe API keys (Dashboard → Developers → API keys)
2. Update `.env` with live keys:
   ```env
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
   STRIPE_SECRET_KEY=sk_live_...
   NEXT_PUBLIC_BASE_URL=https://yourdomain.com
   ```
3. Configure live webhook endpoint in Stripe Dashboard
4. Test with real card (small amount first!)
5. Launch! 🚀

---

## Need Help?

If the fix doesn't work:

1. Share browser console logs
2. Share terminal logs (both dev server and stripe listen)
3. Check Firestore Console for job_access records
4. Verify Stripe webhook secret matches in .env.local
5. Ensure both terminals are running (dev server + stripe listen)

---

## Summary of Fix

**The Problem:** After payment, `accessedJobIds` state wasn't being updated, so the job still appeared locked.

**The Solution:** Added code to reload `accessedJobIds` from Firestore immediately after detecting successful payment redirect.

**Result:** Job now instantly shows as paid with green badge and unlocked details! ✅
