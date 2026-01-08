# Deployment Guide

Complete guide to deploying clirnar to production.

## Prerequisites

- Completed [Setup Guide](SETUP.md)
- Firebase project in Blaze plan
- Domain name (optional)
- Stripe account configured

## Pre-Deployment Checklist

### 1. Environment Configuration

- [ ] All `.env` files configured with production values
- [ ] Stripe keys are production keys (not test)
- [ ] Google Maps API key has proper restrictions
- [ ] Firebase project is in production mode

### 2. Code Review

- [ ] All TODO comments addressed
- [ ] No console.log or debug code
- [ ] Error handling implemented
- [ ] Security rules reviewed

### 3. Testing

- [ ] Authentication flow tested
- [ ] Job posting and acceptance tested
- [ ] Payment flow tested
- [ ] Admin dashboard tested
- [ ] Mobile responsive design verified

## Deployment Steps

### 1. Build Flutter Web App

```bash
cd flutter_app

# Clean previous builds
flutter clean

# Get dependencies
flutter pub get

# Build for web (production)
flutter build web --release

# Output will be in flutter_app/build/web
```

### 2. Deploy Firestore Rules and Indexes

```bash
# From project root
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage
```

### 3. Deploy Cloud Functions

```bash
# Build functions
cd firebase/functions
npm run build

# Deploy
cd ../..
firebase deploy --only functions
```

### 4. Deploy to Firebase Hosting

```bash
firebase deploy --only hosting
```

Your app will be live at: `https://your-project-id.web.app`

## Custom Domain Setup

### 1. Add Custom Domain in Firebase

1. Go to Firebase Console > Hosting
2. Click "Add custom domain"
3. Enter your domain (e.g., clirnar.com)
4. Follow verification steps

### 2. Update DNS Records

Add the provided DNS records to your domain registrar:
- A records
- TXT record for verification

### 3. Wait for SSL Certificate

Firebase automatically provisions SSL certificates (may take up to 24 hours).

## Environment-Specific Deployments

### Staging Environment

```bash
# Create staging Firebase project
firebase use --add

# Deploy to staging
firebase use staging
firebase deploy
```

### Production Environment

```bash
# Switch to production
firebase use production

# Deploy with confirmation
firebase deploy
```

## Post-Deployment

### 1. Create Admin Account

```bash
# Register through the app
# Then update in Firestore:
# users/{userId} -> role: 'admin'
```

### 2. Configure Stripe Webhook

1. Go to Stripe Dashboard > Developers > Webhooks
2. Add endpoint: `https://your-region-your-project.cloudfunctions.net/handleStripeWebhook`
3. Select events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Copy webhook secret to Cloud Functions environment

```bash
firebase functions:config:set stripe.webhook_secret="whsec_..."
```

### 3. Test Production

- [ ] Register new account
- [ ] Post a job (client)
- [ ] Accept a job (cleaner)
- [ ] Complete payment flow
- [ ] Check admin dashboard

### 4. Monitor

```bash
# View function logs
firebase functions:log

# View hosting logs
firebase hosting:channel:list
```

## Performance Optimization

### 1. Enable Compression

Already configured in `firebase.json`:
```json
{
  "hosting": {
    "headers": [{
      "source": "**/*.@(js|css)",
      "headers": [{
        "key": "Cache-Control",
        "value": "max-age=31536000"
      }]
    }]
  }
}
```

### 2. Image Optimization

- Use WebP format
- Compress images before upload
- Use Firebase Storage CDN URLs

### 3. Code Splitting

Flutter automatically code-splits by route when building for web.

## Scaling Considerations

### Database

**Free Tier Limits:**
- 50K document reads/day
- 20K document writes/day
- 1GB storage

**Scaling:**
- Monitor usage in Firebase Console
- Upgrade plan when approaching limits
- Implement caching strategies

### Cloud Functions

**Free Tier:**
- 2M invocations/month
- 400K GB-seconds

**Scaling:**
- Functions auto-scale
- Monitor execution times
- Optimize cold starts

### Hosting

**Free Tier:**
- 10GB storage
- 360MB/day transfer

**Scaling:**
- Unlimited with Blaze plan
- Uses global CDN

## Monitoring & Alerts

### Set Up Alerts

1. Go to Firebase Console > Alerts
2. Configure alerts for:
   - Function execution errors
   - Database quota exceeded
   - Hosting quota exceeded

### Analytics

```typescript
// Already configured in Flutter app
import 'package:firebase_analytics/firebase_analytics.dart';

// Track custom events
FirebaseAnalytics.instance.logEvent(
  name: 'job_posted',
  parameters: {'job_type': jobType},
);
```

## Rollback Procedure

### Roll Back Hosting

```bash
# List previous versions
firebase hosting:channel:list

# Deploy previous version
firebase hosting:rollback
```

### Roll Back Functions

```bash
# Redeploy previous version
git checkout <previous-commit>
firebase deploy --only functions
git checkout main
```

## Security Checklist

- [ ] Firestore rules deployed and tested
- [ ] Storage rules deployed
- [ ] API keys have proper restrictions
- [ ] HTTPS enforced (automatic with Firebase Hosting)
- [ ] Sensitive data encrypted
- [ ] CORS configured properly

## Backup Strategy

### Firestore Backup

Enable automatic backups:
```bash
gcloud firestore backups schedules create \
  --database='(default)' \
  --recurrence=weekly
```

### Cloud Functions

- Store source code in Git
- Tag releases
- Document configuration

## Cost Estimation

**Free Tier (Initial Launch):**
- Most features covered
- Good for MVP and initial users

**Expected Monthly Costs (1000 active users):**
- Hosting: $0 (within free tier)
- Firestore: ~$5-10
- Cloud Functions: ~$10-20
- Cloud Storage: ~$5
- Total: ~$20-35/month

**Scaling (10,000+ users):**
- Firestore: ~$50-100
- Cloud Functions: ~$100-200
- Cloud Storage: ~$20-50
- Total: ~$170-350/month

## Support

For deployment issues:
1. Check Firebase Console for errors
2. Review function logs: `firebase functions:log`
3. Check GitHub issues
4. Contact support

## Next Steps

After successful deployment:
1. Set up analytics dashboards
2. Configure monitoring alerts
3. Plan marketing launch
4. Gather user feedback
5. Plan feature roadmap
