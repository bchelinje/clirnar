# Monetization Strategy - Clirnar Platform

## Selected Model: Lead Purchase System (Like Bark)

### How It Works

1. **Clients post jobs FOR FREE**
   - Low barrier to entry
   - More jobs = more opportunities for cleaners

2. **Cleaners browse jobs with LIMITED INFO**
   - Job type, area (postcode district only), budget, date
   - Job requirements and details
   - **HIDDEN: Client name, phone, email, exact address**

3. **Cleaners purchase credits**
   - 10 credits = £10
   - 25 credits = £22 (12% discount)
   - 50 credits = £40 (20% discount)
   - 100 credits = £70 (30% discount)

4. **Unlock client contact details**
   - Cost: 3-5 credits per job (£3-5)
   - Instant access to full contact information
   - Platform gets paid BEFORE work happens

---

## Database Schema Changes

### Add to User Collection (Firestore)

```typescript
interface User {
  // ... existing fields

  // NEW: Credits system
  credits: number              // Available credits
  totalCreditsEarned: number   // Lifetime credits earned (referrals, bonuses)
  totalCreditsSpent: number    // Lifetime credits spent
  creditTransactions: CreditTransaction[]  // History

  // NEW: Subscription
  subscriptionTier: 'free' | 'pro' | 'premium'
  subscriptionStatus: 'active' | 'cancelled' | 'expired'
  subscriptionStartDate: Date
  subscriptionEndDate: Date
  subscriptionAutoRenew: boolean
}

interface CreditTransaction {
  id: string
  type: 'purchase' | 'spent' | 'refund' | 'bonus' | 'referral'
  amount: number
  balance: number              // Balance after transaction
  description: string
  jobId?: string              // If related to job unlock
  createdAt: Date
  paymentIntentId?: string    // Stripe payment ID
}
```

### New Collection: Job Unlocks

```typescript
interface JobUnlock {
  id: string
  jobId: string
  cleanerId: string
  clientId: string
  creditsSpent: number
  unlockedAt: Date
  jobDetails: {
    clientName: string
    clientPhone: string
    clientEmail: string
    fullAddress: string
  }
}
```

---

## Frontend Implementation

### 1. Job Listing (Hidden Contact Info)

**Before Unlock:**
```tsx
<div className="job-card">
  <h3>Deep Clean - 3 Bed House</h3>
  <p>📍 Area: SW1 (Westminster area)</p>
  <p>💰 Budget: £150</p>
  <p>📅 Date: Tomorrow, 2pm</p>
  <p>🏠 Details: 3-bedroom house, 2 bathrooms, pet-friendly cleaner needed</p>

  <div className="contact-locked">
    <div className="blur-overlay">
      <p>👤 John S***</p>
      <p>📞 07*** *** ***</p>
      <p>📧 j***@***.com</p>
      <p>📍 SW1* ***</p>
    </div>

    <button className="unlock-button">
      🔓 Unlock Contact Details
      <span>5 credits</span>
    </button>
  </div>
</div>
```

**After Unlock:**
```tsx
<div className="contact-unlocked">
  <p>✅ Contact details unlocked!</p>
  <p>👤 John Smith</p>
  <p>📞 07700 900123</p>
  <p>📧 john.smith@example.com</p>
  <p>📍 123 Baker Street, London, SW1A 1AA</p>

  <button className="contact-client">
    📱 Contact Client
  </button>
</div>
```

### 2. Credits Dashboard

```tsx
// Credit Balance Display
<div className="credit-wallet">
  <div className="balance">
    <span className="icon">💳</span>
    <span className="amount">{user.credits} Credits</span>
  </div>

  <button onClick={openBuyCreditsModal}>
    + Buy Credits
  </button>
</div>

// Buy Credits Modal
<div className="credit-packages">
  <div className="package">
    <h3>Starter</h3>
    <p className="credits">10 Credits</p>
    <p className="price">£10</p>
    <p className="per-credit">£1.00 per credit</p>
    <button>Purchase</button>
  </div>

  <div className="package popular">
    <span className="badge">Most Popular</span>
    <h3>Professional</h3>
    <p className="credits">50 Credits</p>
    <p className="price">£40</p>
    <p className="per-credit">£0.80 per credit</p>
    <p className="savings">Save £10!</p>
    <button>Purchase</button>
  </div>

  <div className="package">
    <h3>Business</h3>
    <p className="credits">100 Credits</p>
    <p className="price">£70</p>
    <p className="per-credit">£0.70 per credit</p>
    <p className="savings">Save £30!</p>
    <button>Purchase</button>
  </div>
</div>
```

---

## Backend Implementation

### 1. Unlock Job Contact API

```typescript
// /api/jobs/unlock
export async function unlockJobContact(
  cleanerId: string,
  jobId: string
) {
  // 1. Check if cleaner has enough credits
  const cleaner = await getUser(cleanerId)
  const UNLOCK_COST = 5 // 5 credits

  if (cleaner.credits < UNLOCK_COST) {
    throw new Error('Insufficient credits')
  }

  // 2. Check if already unlocked
  const existingUnlock = await getJobUnlock(cleanerId, jobId)
  if (existingUnlock) {
    return existingUnlock // Already unlocked, return cached data
  }

  // 3. Deduct credits
  await updateDoc(doc(db, 'users', cleanerId), {
    credits: increment(-UNLOCK_COST),
    totalCreditsSpent: increment(UNLOCK_COST)
  })

  // 4. Log transaction
  await addDoc(collection(db, 'credit_transactions'), {
    userId: cleanerId,
    type: 'spent',
    amount: -UNLOCK_COST,
    balance: cleaner.credits - UNLOCK_COST,
    description: `Unlocked job contact details`,
    jobId: jobId,
    createdAt: serverTimestamp()
  })

  // 5. Get full job details
  const job = await getJob(jobId)

  // 6. Save unlock record
  const unlockData = {
    jobId,
    cleanerId,
    clientId: job.clientId,
    creditsSpent: UNLOCK_COST,
    unlockedAt: serverTimestamp(),
    jobDetails: {
      clientName: job.clientName,
      clientPhone: job.clientPhone,
      clientEmail: job.clientEmail,
      fullAddress: job.address
    }
  }

  await addDoc(collection(db, 'job_unlocks'), unlockData)

  return unlockData
}
```

### 2. Purchase Credits API (Stripe Integration)

```typescript
// /api/credits/purchase
export async function purchaseCredits(
  userId: string,
  packageType: 'starter' | 'professional' | 'business'
) {
  const packages = {
    starter: { credits: 10, price: 1000 }, // £10 in pence
    professional: { credits: 50, price: 4000 }, // £40
    business: { credits: 100, price: 7000 } // £70
  }

  const pkg = packages[packageType]

  // 1. Create Stripe Payment Intent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: pkg.price,
    currency: 'gbp',
    metadata: {
      userId,
      credits: pkg.credits,
      type: 'credit_purchase'
    }
  })

  return paymentIntent.client_secret
}

// Webhook handler (when payment succeeds)
export async function handlePaymentSuccess(paymentIntent) {
  const { userId, credits } = paymentIntent.metadata

  // Add credits to user account
  await updateDoc(doc(db, 'users', userId), {
    credits: increment(credits),
    totalCreditsEarned: increment(credits)
  })

  // Log transaction
  await addDoc(collection(db, 'credit_transactions'), {
    userId,
    type: 'purchase',
    amount: credits,
    balance: (await getUser(userId)).credits,
    description: `Purchased ${credits} credits`,
    paymentIntentId: paymentIntent.id,
    createdAt: serverTimestamp()
  })
}
```

---

## Pricing Strategy

### Per-Job Unlock Cost Analysis

**Calculate based on:**
1. Average job value: £50-200
2. Cleaner acquisition cost
3. Competitor pricing (Bark charges £5-15 per lead)

**Recommended Pricing:**
- Basic cleaning jobs (£30-75): **3 credits** (£2.40-3.00)
- Standard jobs (£76-150): **5 credits** (£3.50-5.00)
- Premium jobs (£150+): **7 credits** (£4.90-7.00)

### Credit Package Pricing

| Package | Credits | Price | Per Credit | Savings |
|---------|---------|-------|------------|---------|
| Starter | 10 | £10 | £1.00 | - |
| Professional | 50 | £40 | £0.80 | 20% |
| Business | 100 | £70 | £0.70 | 30% |
| Enterprise | 250 | £150 | £0.60 | 40% |

---

## Alternative: Subscription Model

### Tier Comparison

| Feature | Free | Pro (£49/mo) | Premium (£99/mo) |
|---------|------|--------------|------------------|
| Job browsing | ✅ | ✅ | ✅ |
| Apply to jobs | Pay per unlock | 10 unlocks/mo included | Unlimited unlocks |
| Profile badge | - | ✅ Pro | ✅ Premium |
| Search ranking | Normal | Priority | Top |
| Support | Email | Priority email | Phone + dedicated |
| Extra unlocks | £1.00 each | £0.80 each | £0.70 each |

---

## Hybrid Model (Recommended)

**Combine both for maximum flexibility:**

1. **Free Tier:**
   - Browse all jobs
   - Pay £3-5 per job unlock
   - 15% platform commission

2. **Pro Tier (£49/month):**
   - 10 free unlocks per month
   - Additional unlocks at 20% discount (£4 → £3.20)
   - Priority in search results
   - 10% platform commission

3. **Premium Tier (£99/month):**
   - Unlimited unlocks
   - Top search ranking
   - Verified badge
   - 5% platform commission
   - Dedicated support

---

## Revenue Projections

### Scenario: 100 Active Cleaners

**Free Tier (70 cleaners):**
- Average 5 unlocks/month @ £4 = £20/month/cleaner
- Monthly revenue: £1,400

**Pro Tier (25 cleaners):**
- Subscription: £49/month
- Average 5 extra unlocks @ £3.20 = £16
- Total per cleaner: £65/month
- Monthly revenue: £1,625

**Premium Tier (5 cleaners):**
- Subscription: £99/month
- Monthly revenue: £495

**Total Monthly Revenue: £3,520**
**Annual Revenue: £42,240**

### With Commission (Hybrid):
If each cleaner completes 10 jobs/month @ £100 average:
- Free tier: £100 × 10 × 15% × 70 = £10,500
- Pro tier: £100 × 10 × 10% × 25 = £2,500
- Premium: £100 × 10 × 5% × 5 = £250

**Additional monthly commission: £13,250**
**Total monthly revenue: £16,770**
**Annual revenue: £201,240**

---

## Implementation Priority

### Phase 1: Credits System (Week 1-2)
✅ Add credits field to user schema
✅ Create credit transaction logging
✅ Build "Buy Credits" modal
✅ Integrate Stripe for credit purchases

### Phase 2: Job Contact Hiding (Week 2-3)
✅ Modify job listings to hide contact info
✅ Add "Unlock" button UI
✅ Create unlock API endpoint
✅ Store unlock records

### Phase 3: Credit Packages (Week 3)
✅ Design credit packages UI
✅ Add discount logic
✅ Create purchase flow

### Phase 4: Subscription (Optional - Week 4)
✅ Build subscription tiers
✅ Add Stripe subscription
✅ Create tier comparison page

### Phase 5: Analytics (Week 5)
✅ Track unlock conversion rates
✅ Monitor credit purchases
✅ Analyze pricing effectiveness

---

## Security Considerations

1. **Prevent Double-Unlock:**
   - Check if job already unlocked before charging
   - Store unlock records permanently

2. **Credit Fraud Prevention:**
   - Require verified payment method
   - Track suspicious unlock patterns
   - Implement rate limiting

3. **Client Privacy:**
   - Don't show full contact until paid
   - Log who accessed client data
   - GDPR compliance for data access

4. **Refund Policy:**
   - Refund credits if job is cancelled by client within 24h
   - No refunds for completed unlocks
   - Clear terms in UI

---

## User Communication

### For Cleaners:
**"How Credits Work"** page:
- Buy credits in packages
- Use credits to unlock client contact details
- Bigger packages = better savings
- Credits never expire

### For Clients:
**"Why is my contact hidden?"** page:
- Your contact info is protected
- Only serious, qualified cleaners can unlock
- Filters out spam and time-wasters
- You get quality applications only

---

## Next Steps

1. **Decision:** Choose between Lead Purchase only vs Hybrid model
2. **Design:** Create UI mockups for credit system
3. **Develop:** Implement credits wallet in user profile
4. **Test:** Beta test with 10-20 cleaners
5. **Launch:** Roll out to all users with marketing campaign

---

## Success Metrics

Track these KPIs:
- **Unlock conversion rate** (views → unlocks)
- **Credit purchase frequency**
- **Average credits per user**
- **Revenue per cleaner**
- **Churn rate** (subscription)
- **Job completion after unlock**

Target: 30% unlock rate, £50 avg revenue per cleaner/month
