# Mobile App Migration Plan

**Date**: 2025-12-28
**Goal**: Make Flutter mobile app match web functionality, then delete web & desktop

## Current Status

### ✅ What Mobile App Already Has (Matching Web)
- Firebase Auth, Firestore, Storage integration
- User roles (Client, Cleaner, Admin)
- Job posting and browsing
- Profile setup pages
- Riverpod state management
- **Exact same colors as web** - Primary: #6C63FF, Secondary: #FF6584
- Google Fonts (Inter) matching web
- Material Design 3

### ⚠️ What Needs to Be Updated (Missing from Mobile)

#### 1. **Remove Google Maps** (like we did for web)
- Remove `google_maps_flutter` package
- Remove `google_maps_flutter_web` package
- Remove `geocoding` package (Google's version)
- Use **Postcodes.io** API instead (free, no API key)

#### 2. **Add UK Postcode Autocomplete**
- Web uses Postcodes.io API for autocomplete
- Mobile currently uses dummy location (lat: 37.7749, lng: -122.4194 - San Francisco!)
- Need to add real UK postcode geocoding

#### 3. **Add Pagination & Search to Job Lists**
- Web has search by location/description/client
- Web has filters by job type and priority
- Web has pagination (10 jobs per page)
- Mobile just shows all jobs in a simple ListView

#### 4. **Profile Picture Upload**
- Web has Firebase Storage upload
- Mobile needs to add `image_picker` upload to Firebase Storage
- Already has `image_picker` package installed

#### 5. **Welcome/Onboarding Flow**
- Web has 3-step welcome modal for new users
- Mobile needs similar onboarding

#### 6. **Stripe Payments**
- Web has full Stripe integration (payment intents, transfers)
- Mobile has `flutter_stripe` package but not implemented
- Need to add payment flow

#### 7. **Job Ratings & Reviews**
- Web has rating system after job completion
- Mobile needs to add this

#### 8. **Referral System**
- Web has referral rewards
- Mobile needs to match

#### 9. **Currency Symbol**
- Mobile shows `$` (line 103 in available_jobs_page.dart)
- Should be `£` for UK market

## Implementation Priority

### Phase 1: Critical Features (Do Now)
1. ✅ Colors already match
2. Remove Google Maps dependencies
3. Add UK postcode geocoding with Postcodes.io
4. Fix currency symbols ($ → £)
5. Add pagination & search to job lists
6. Profile picture upload

### Phase 2: Important Features (Next)
7. Stripe payment flow
8. Welcome/onboarding modal
9. Job ratings & reviews

### Phase 3: Nice to Have
10. Referral system
11. In-app messaging
12. Push notifications

## Files to Update

### Remove Google Maps
```
mobile/pubspec.yaml - Remove packages
mobile/lib/features/client/presentation/pages/post_job_page.dart - Replace geocoding
```

### Add Postcodes.io
```
mobile/lib/core/services/postcode_service.dart - NEW FILE
mobile/lib/features/client/presentation/widgets/postcode_autocomplete.dart - NEW WIDGET
```

### Add Pagination & Search
```
mobile/lib/features/cleaner/presentation/pages/available_jobs_page.dart - UPDATE
mobile/lib/features/cleaner/presentation/widgets/job_filters.dart - NEW WIDGET
```

### Profile Picture
```
mobile/lib/features/cleaner/presentation/pages/cleaner_profile_setup_page.dart - UPDATE
mobile/lib/core/services/storage_service.dart - NEW FILE
```

## After Mobile is Ready

### Delete Web & Desktop
```bash
# Delete web directory
rm -rf /Users/bless/Projects/clirnar/web

# Delete desktop support from Flutter
rm -rf /Users/bless/Projects/clirnar/mobile/macos
rm -rf /Users/bless/Projects/clirnar/mobile/web

# Update pubspec.yaml to remove web/desktop support
```

### Update Firebase Deployment
- Keep only Cloud Functions (for Stripe, notifications, etc.)
- Remove Firebase Hosting (was for web app)
- Update `firebase.json` to deploy only functions

## Testing Checklist

### Android Testing
- [ ] Build APK successfully
- [ ] Test on Android emulator
- [ ] Test on physical Android device
- [ ] Test all user flows (post job, accept job, payments)

### iOS Testing
- [ ] Build iOS app successfully
- [ ] Test on iOS simulator
- [ ] Test on physical iPhone/iPad
- [ ] Test all user flows

## Benefits of Mobile-Only Approach

✅ **Better User Experience**
- Native performance
- Offline capabilities
- Push notifications
- Camera/gallery access
- Location services

✅ **Lower Costs**
- No web hosting needed
- No Vercel/hosting bills
- Just Firebase (free tier)

✅ **Simpler Codebase**
- One codebase for iOS + Android
- No web/mobile parity issues
- Easier to maintain

✅ **Better for Marketplace**
- Cleaners can work on-the-go
- Clients can book from anywhere
- Real-time notifications work better on mobile

## Timeline Estimate

- Phase 1 (Critical): 4-6 hours
- Phase 2 (Important): 3-4 hours
- Phase 3 (Nice to have): 2-3 hours
- Testing: 2-3 hours
- **Total**: 11-16 hours of work

## Next Steps

1. Execute Phase 1 updates
2. Test on both Android and iOS
3. Delete web directory
4. Update documentation
5. Deploy to app stores (when ready)
