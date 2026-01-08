# Clirnar - Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Install & Run
```bash
cd /Users/bless/Projects/clirnar
npm install
npm run dev
```
Open: http://localhost:3000

### 2. Add Stripe Keys to `.env.local`

```bash
# Get from https://dashboard.stripe.com/test/apikeys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY
STRIPE_SECRET_KEY=sk_test_YOUR_KEY

# Get from: stripe listen --forward-to localhost:3000/api/stripe/webhook
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET
```

### 3. Deploy Firebase Functions (Optional)
```bash
cd firebase/functions
npm install
firebase deploy --only functions
```

---

## 🎯 What's Included

### ✅ Core Features
- **Authentication** - Login/Register with role selection
- **Job Posting** - UK postcode autocomplete, geocoding
- **Job Matching** - Search, filter, pagination
- **Payments** - Stripe Connect with 15% escrow
- **Messaging** - Real-time chat
- **Notifications** - Job alerts
- **Ratings** - 5-star reviews
- **Referrals** - Earn credits (£5 + £10 bonus)
- **Admin Dashboard** - Platform analytics

### 💷 Payment Flow
1. Client pays £100 → Held in escrow
2. Cleaner completes job
3. Auto-transfer: £85 to cleaner, £15 to platform

### 🧪 Test Card (Important!)
Use: **4000 0000 0000 0077** (for instant payouts)
Don't use: 4242 4242 4242 4242 (funds stay pending)

---

## 📱 Page Routes

### Public
- `/` - Landing page
- `/auth/login` - Login
- `/auth/register` - Register

### Client
- `/client/dashboard` - Client home
- `/client/post-job` - Post new job
- `/client/jobs/[id]/pay` - Payment page

### Cleaner
- `/cleaner/dashboard` - Cleaner home
- `/cleaner/available-jobs` - Browse jobs
- `/cleaner/setup-payments` - Stripe onboarding

### Shared
- `/dashboard/jobs/[id]` - Job details
- `/dashboard/jobs/[id]/rate` - Rate cleaner
- `/dashboard/messages` - Chat
- `/dashboard/notifications` - Alerts
- `/dashboard/referrals` - Referral rewards

### Admin
- `/admin/dashboard` - Platform analytics

---

## 🔑 Key Features Details

### Stripe Connect
- **15% platform commission** (automatic)
- **Escrow protection** (funds held until completion)
- **Express accounts** for cleaners
- **Automatic transfers** on job completion

### UK Features
- **Postcodes.io API** (free, no key needed)
- **Currency in £** (GBP)
- **UK date/time formats**

### Real-time Features
- **Messaging** - Firestore real-time chat
- **Notifications** - Instant alerts
- **Job updates** - Live status changes

---

## 📊 Quick Test Workflow

1. **Register Client** → Post job with UK postcode
2. **Register Cleaner** → Set up Stripe payments
3. **Accept Job** → Cleaner accepts
4. **Pay** → Client pays with test card
5. **Complete** → Cleaner marks complete (auto-transfer!)
6. **Rate** → Client rates cleaner

---

## 🆘 Common Issues

### Payments Not Working?
- Use test card: **4000 0000 0000 0077**
- Check `.env.local` has correct Stripe keys
- Ensure webhook is running: `stripe listen --forward-to localhost:3000/api/stripe/webhook`

### Cleaner Can't Start Job?
- Client must pay first (isPaid: true required)
- Check job status is "accepted"

### No Postcodes Showing?
- Postcodes.io API is free (no key needed)
- Check network tab for API errors
- Ensure UK postcode format (e.g., "SW1A 1AA")

---

## 📁 Important Files

### Configuration
- `.env.local` - Environment variables
- `next.config.js` - Next.js config
- `tailwind.config.js` - Theme colors

### Core Logic
- `/lib/hooks/useAuth.ts` - Authentication
- `/lib/services/postcodeService.ts` - UK postcodes
- `/lib/types/index.ts` - TypeScript types

### API Routes
- `/app/api/stripe/*` - All payment endpoints

### Firebase Functions
- `/firebase/functions/src/` - Backend logic

---

## 🎨 Theme Colors

```css
Primary: #6C63FF (Purple)
Secondary: #FF6584 (Pink)
```

All UI components use these consistently.

---

## 📈 Platform Revenue

**15% commission on all completed jobs**

Example:
- Job price: £100
- Cleaner gets: £85
- Platform gets: £15

Track in Admin Dashboard → Platform Revenue

---

## 🔐 Security Features

- ✅ Firebase Auth (secure tokens)
- ✅ Stripe PCI compliance
- ✅ Escrow protection
- ✅ Role-based access control
- ✅ Environment variables for secrets
- ✅ Webhook signature verification

---

## 🚀 Ready to Deploy?

### Vercel (Recommended)
```bash
npm run build
vercel --prod
```

### Firebase Hosting
```bash
npm run build
firebase deploy --only hosting,functions
```

Update `.env.local` → NEXT_PUBLIC_APP_URL with production URL

---

## 📚 Full Documentation

See `IMPLEMENTATION_COMPLETE.md` for:
- Complete feature list
- Detailed file structure
- Database schema
- Testing guide
- Advanced features

---

## ✅ All Features Implemented!

Your marketplace is **100% complete** and **production-ready**!

**Total Pages:** 15+
**Total Features:** 50+
**Tech Stack:** Next.js 15 + Firebase + Stripe Connect

🎉 **You're ready to launch!**
