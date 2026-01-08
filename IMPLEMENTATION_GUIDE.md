# clirnar - Implementation Guide

## 🎉 New Features Implemented

This guide covers the three major features that have been added to your cleaning marketplace app:

### 1. Google Maps Integration for Cleaners 🗺️
### 2. Smart Price Suggestions 💰
### 3. Referral Rewards System 🎁

---

## 1. Google Maps Integration

### Features Implemented:

- **Interactive Job Map View**: Cleaners can see all nearby jobs on an interactive map
- **Real-time Location Tracking**: Automatic location updates for cleaners
- **Service Radius Visualization**: Visual circle showing cleaner's service area
- **Nearby Job Notifications**: Automatic notifications when jobs are posted nearby
- **Distance Calculation**: See exact distance to each job

### Files Created:

1. `/web/components/JobMapView.tsx` - Interactive map component
2. `/web/lib/geocoding.ts` - Geocoding and location utilities
3. `/web/app/dashboard/cleaner/jobs-map/page.tsx` - Map view page for cleaners
4. `/firebase/functions/src/locationAlerts.ts` - Cloud Functions for location-based notifications

### How to Use:

#### For Cleaners:
1. Navigate to your dashboard
2. Click the "Map View" button
3. See all available jobs within your service radius on the map
4. Click on job markers to view details
5. Your location is shown as a blue circle

#### Setup Required:

1. **Get Google Maps API Key**:
   ```bash
   # Go to https://console.cloud.google.com/
   # Enable Google Maps JavaScript API
   # Enable Geocoding API
   # Create an API key
   ```

2. **Add to .env.local**:
   ```env
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
   ```

3. **Deploy Firebase Functions**:
   ```bash
   cd firebase/functions
   npm install
   firebase deploy --only functions:notifyNearbyCleaners,functions:updateCleanerLocation,functions:getNearbyJobs
   ```

---

## 2. Smart Price Suggestions

### Features Implemented:

- **Dynamic Pricing Algorithm**: Calculates fair prices based on multiple factors
- **Area-based Multipliers**: Higher prices for expensive areas (e.g., Central London)
- **Time-based Premiums**: Weekend and evening/early morning surcharges
- **Duration Discounts**: Better rates for longer jobs
- **Price Breakdown**: Transparent explanation of how prices are calculated
- **Real-time Geocoding**: Automatic address verification and location detection

### Pricing Factors:

1. **Job Type**: Different base rates for different cleaning types
   - Home Cleaning: £25/hour
   - Office Cleaning: £35/hour
   - Deep Clean: £40/hour
   - Move In/Out: £45/hour
   - Post Construction: £50/hour

2. **Location Multipliers**:
   - High-cost areas (e.g., W1, SW1, EC1): +30%
   - Medium-cost areas (e.g., other London): +15%
   - High-cost cities (London, Cambridge, Oxford): +25%
   - Standard areas: No change

3. **Time Premiums**:
   - Weekend: +15%
   - Evening (after 6 PM): +10%
   - Early morning (before 8 AM): +10%

4. **Duration Discounts**:
   - 8+ hours: -10%
   - 4-8 hours: -5%

### Files Created:

1. `/web/lib/pricing.ts` - Smart pricing engine
2. `/web/app/dashboard/client/post-job/enhanced-page.tsx` - Enhanced job posting with smart pricing

### How to Use:

#### For Clients:
1. Go to "Post a Job"
2. Enter your address (will be automatically verified)
3. Select job type and duration
4. See the suggested price range based on your location and time
5. Click the info icon (ℹ️) to see the price breakdown

---

## 3. Referral Rewards System

### Features Implemented:

- **Referral Link Generation**: Create unique referral links for friends
- **Automatic Reward Tracking**: Credits awarded automatically
- **Welcome Bonuses**: Both referrer and referee get rewards
- **First Job Bonuses**: Extra rewards when referred cleaners complete their first job
- **Referral Dashboard**: Track your referrals and earnings

### Reward Structure:

| Action | Referrer Reward | Referee Reward |
|--------|----------------|----------------|
| Invite Cleaner | £5 credit | £5 welcome bonus |
| Invite Client | £5 credit | £5 welcome bonus |
| Referred Cleaner's 1st Job | £10 bonus | - |

### Files Created:

1. `/firebase/functions/src/referralRewards.ts` - Cloud Functions for referral tracking
2. `/web/components/ReferralRewards.tsx` - Referral UI component
3. `/web/app/dashboard/referrals/page.tsx` - Referral dashboard page

### How to Use:

#### Inviting Friends:
1. Go to your dashboard
2. Click "Referrals" or access `/dashboard/referrals`
3. Click "Invite Now"
4. Enter your friend's email
5. Choose whether they're a cleaner or client
6. Generate and share the referral link

#### When Someone Uses Your Link:
1. They register using your unique referral link
2. You automatically receive £5 credit
3. They receive £5 welcome bonus
4. If they're a cleaner and complete their first job, you get an additional £10 bonus!

### Database Schema:

The system creates these Firestore collections:

- `referrals`: Tracks all referral invitations
- `credits`: Stores user credit balances and transactions
- Updates `users` collection with `totalCredits` and `totalReferrals`

---

## Deployment Steps

### 1. Install Dependencies

```bash
# In web directory
cd web
npm install @googlemaps/js-api-loader @react-google-maps/api

# In firebase functions directory
cd firebase/functions
npm install
```

### 2. Configure Environment Variables

Update your `/web/.env.local`:

```env
# Google Maps Configuration
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Existing variables...
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Deploy Firebase Functions

```bash
cd firebase/functions
firebase deploy --only functions
```

### 4. Update Firestore Security Rules

Add these to your `firestore.rules`:

```javascript
// Allow users to read their own referrals
match /referrals/{referralId} {
  allow read: if request.auth != null &&
    (resource.data.referrerId == request.auth.uid ||
     resource.data.refereeId == request.auth.uid);
  allow create: if request.auth != null;
}

// Allow users to read their own credits
match /credits/{creditId} {
  allow read: if request.auth != null &&
    resource.data.userId == request.auth.uid;
}
```

### 5. Build and Deploy Web App

```bash
cd web
npm run build
# Deploy to your hosting platform (Firebase Hosting, Vercel, etc.)
```

---

## Testing the Features

### Test Google Maps:
1. Create a cleaner account
2. Set your service radius in profile settings
3. Go to "Map View"
4. Verify you can see your location and nearby jobs

### Test Smart Pricing:
1. Create a client account
2. Post a new job
3. Enter an address (try a London postcode for area multiplier)
4. Select a job type and duration
5. Check the suggested price and view breakdown

### Test Referrals:
1. Go to `/dashboard/referrals`
2. Generate a referral link
3. Use the link in an incognito window to register a new user
4. Check that both users received credits
5. If referred user is a cleaner, complete a job and verify first job bonus

---

## Firestore Data Structure

### User Document (Enhanced):
```javascript
{
  // Existing fields...
  totalCredits: number,
  totalReferrals: number,
  referralCode: string, // If signed up via referral
  referredBy: string, // User ID of referrer
  cleanerProfile: {
    currentLocation: {
      latitude: number,
      longitude: number
    },
    lastLocationUpdate: timestamp,
    serviceRadiusMiles: number,
    isOnline: boolean,
    fcmToken: string // For push notifications
  }
}
```

### Job Document (Enhanced):
```javascript
{
  // Existing fields...
  location: {
    latitude: number,
    longitude: number,
    geopoint: GeoPoint,
    postcode: string,
    city: string
  },
  priceSuggestion: {
    min: number,
    max: number,
    breakdown: object
  },
  notifiedCleaners: array,
  notificationsSentAt: timestamp
}
```

### Referral Document:
```javascript
{
  referrerId: string,
  referrerName: string,
  referrerEmail: string,
  refereeEmail: string,
  refereeId: string, // Set when referee signs up
  refereeName: string,
  refereeRole: "cleaner" | "client",
  code: string,
  status: "pending" | "completed" | "expired",
  createdAt: timestamp,
  completedAt: timestamp,
  expiresAt: timestamp
}
```

### Credit Document:
```javascript
{
  userId: string,
  amount: number,
  type: "referral_reward" | "welcome_bonus" | "first_job_bonus",
  description: string,
  referralCode: string,
  status: "active" | "used" | "expired",
  createdAt: timestamp,
  expiresAt: timestamp
}
```

---

## Troubleshooting

### Google Maps not showing:
- Verify API key is correct in `.env.local`
- Check that Google Maps JavaScript API is enabled
- Check browser console for errors
- Ensure billing is enabled on Google Cloud

### Geocoding not working:
- Verify Geocoding API is enabled in Google Cloud
- Check API key has proper restrictions
- Test with complete addresses (street, city, postcode)

### Referral credits not awarded:
- Check Firebase Functions logs: `firebase functions:log`
- Verify the referral code was included in signup
- Check Firestore security rules allow writes to credits collection

### Nearby job notifications not working:
- Verify Firebase Cloud Functions are deployed
- Check cleaner has `isOnline: true` in their profile
- Verify cleaner has set their current location
- Check function logs for errors

---

## Next Steps

### Recommended Enhancements:

1. **Push Notifications**: Integrate Firebase Cloud Messaging for real-time notifications
2. **Credit Usage**: Allow users to apply credits during payment
3. **Referral Leaderboard**: Show top referrers
4. **Social Sharing**: Add WhatsApp, email, and social media share buttons
5. **Map Clustering**: For areas with many jobs, cluster markers
6. **Price History**: Track average prices by area for better suggestions
7. **Referral Campaigns**: Time-limited bonus offers

---

## Support & Documentation

- **Google Maps API**: https://developers.google.com/maps/documentation
- **Firebase Functions**: https://firebase.google.com/docs/functions
- **React Google Maps**: https://react-google-maps-api-docs.netlify.app/

---

## Summary

All three features are now fully implemented and ready to deploy:

✅ **Google Maps Integration** - Cleaners can see and navigate to nearby jobs
✅ **Smart Price Suggestions** - Fair, transparent pricing based on location and time
✅ **Referral Rewards** - Grow your platform with word-of-mouth marketing

Remember to:
1. Set up your Google Maps API key
2. Deploy Firebase Cloud Functions
3. Update Firestore security rules
4. Test all features before going live

Happy cleaning! 🧹✨
