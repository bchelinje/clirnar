# 🚀 Quick Start Guide - New Features

## Setup (5 minutes)

### 1. Get Google Maps API Key
```bash
1. Go to: https://console.cloud.google.com/
2. Create a new project or select existing
3. Enable APIs:
   - Google Maps JavaScript API
   - Geocoding API
4. Create credentials → API Key
5. Copy your API key
```

### 2. Add to Environment
```bash
# In /web/.env.local
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
```

### 3. Deploy Firebase Functions
```bash
cd firebase/functions
npm install
firebase deploy --only functions
```

### 4. Start Development Server
```bash
cd web
npm install
npm run dev
```

---

## 🗺️ Feature 1: Google Maps for Cleaners

### What it does:
- Shows all nearby jobs on an interactive map
- Displays cleaner's location and service radius
- Click markers to see job details
- Real-time location tracking

### How to access:
```
Cleaner Dashboard → "Map View" button → See jobs on map
```

### New page created:
- `/dashboard/cleaner/jobs-map`

---

## 💰 Feature 2: Smart Price Suggestions

### What it does:
- Auto-calculates fair prices based on:
  - Location (London +30%, other areas vary)
  - Job type (Home £25/hr, Office £35/hr, Deep Clean £40/hr)
  - Time (Weekend +15%, Evening +10%)
  - Duration (8+ hours -10% discount)
- Shows price breakdown
- Verifies address with Google Maps

### How to access:
```
Client Dashboard → Post Job → Enter address → See smart price
```

### Price Examples:
- Home cleaning, 2 hours, Standard area: £50
- Office cleaning, 4 hours, Central London: £182 (includes +30% area premium)
- Deep clean, 8 hours, Weekend: £368 (includes +15% weekend, -10% duration discount)

---

## 🎁 Feature 3: Referral Rewards

### What it does:
- Generate unique referral links
- Automatic credit tracking
- Rewards for both referrer and referee

### How to access:
```
Dashboard → Referrals → Invite Now → Generate link → Share
```

### Rewards:
| Action | You Earn | They Earn |
|--------|----------|-----------|
| Invite cleaner who joins | £5 | £5 |
| Invite client who joins | £5 | £5 |
| Referred cleaner completes 1st job | £10 | - |

### New page created:
- `/dashboard/referrals`

---

## 📱 Quick Links

### For Cleaners:
- Map View: `/dashboard/cleaner/jobs-map`
- Referrals: `/dashboard/referrals`

### For Clients:
- Post Job (with smart pricing): `/dashboard/client/post-job`
- Referrals: `/dashboard/referrals`

---

## 🧪 Testing Checklist

### Test Maps:
- [ ] Create cleaner account
- [ ] Allow location access
- [ ] Go to Map View
- [ ] See your location (blue circle)
- [ ] See nearby jobs (green markers)
- [ ] Click a marker to view details

### Test Smart Pricing:
- [ ] Create client account
- [ ] Go to Post Job
- [ ] Enter address: "123 Oxford Street, London, W1D 2LH"
- [ ] See price suggestion with London premium
- [ ] Click info icon to see breakdown
- [ ] Try weekend date to see time premium

### Test Referrals:
- [ ] Go to Referrals page
- [ ] Click "Invite Now"
- [ ] Enter email: test@example.com
- [ ] Select role: Cleaner
- [ ] Generate link
- [ ] Copy link
- [ ] Open in incognito window
- [ ] Register with the link
- [ ] Check both accounts for credits

---

## 🔥 Firebase Functions Deployed

```bash
# Location & Maps
✓ notifyNearbyCleaners
✓ updateCleanerLocation
✓ getNearbyJobs

# Referrals
✓ generateReferralLink
✓ processReferralSignup
✓ processFirstJobBonus
✓ getReferralStats
```

---

## 📊 Database Collections Added

```
referrals/     - Referral invitations
credits/       - User credit balances
users/         - Enhanced with location & credits
jobs/          - Enhanced with geocoded location
```

---

## 🎨 UI Components Created

```
/web/components/
├── JobMapView.tsx           - Interactive map for cleaners
└── ReferralRewards.tsx      - Referral dashboard

/web/app/dashboard/
├── cleaner/jobs-map/        - Map view page
├── client/post-job/         - Enhanced job posting
└── referrals/               - Referral page
```

---

## 🛠️ Utilities Created

```
/web/lib/
├── geocoding.ts             - Address verification & location utils
└── pricing.ts               - Smart pricing algorithm
```

---

## ⚠️ Important Notes

1. **Google Maps API Key**: Required for maps and geocoding to work
2. **Firebase Functions**: Must be deployed for referrals and location alerts
3. **Location Permission**: Cleaners must allow browser location access
4. **Address Format**: Use full addresses (street, city, postcode) for best geocoding

---

## 🐛 Common Issues

### "Google Maps API key is not configured"
→ Add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to `.env.local`

### "Failed to geocode address"
→ Enable Geocoding API in Google Cloud Console

### "Referral credits not awarded"
→ Check Firebase Functions are deployed: `firebase deploy --only functions`

### "Jobs not showing on map"
→ Ensure jobs have valid latitude/longitude coordinates

---

## 📈 What's Next?

Ready to enhance further? Consider:
- [ ] Push notifications for nearby jobs
- [ ] Credit redemption during payment
- [ ] Social media sharing for referrals
- [ ] Map clustering for busy areas
- [ ] Price history analytics

---

## 🎯 Success Criteria

Your implementation is successful when:
- ✅ Cleaners can see jobs on a map
- ✅ Client addresses are automatically verified
- ✅ Prices adjust based on location and time
- ✅ Users can generate and share referral links
- ✅ Credits are automatically awarded

---

Need help? Check `IMPLEMENTATION_GUIDE.md` for detailed documentation!
