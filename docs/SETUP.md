# clirnar Setup Guide

Complete guide to setting up the clirnar cleaning marketplace.

## Prerequisites

- Flutter SDK 3.0+
- Node.js 18+
- Firebase CLI
- Git
- A Firebase account
- A Stripe account

## 1. Firebase Project Setup

### Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add Project"
3. Name it "clirnar" (or your choice)
4. Enable Google Analytics (optional)

### Enable Firebase Services

1. **Authentication**
   - Go to Authentication > Sign-in method
   - Enable Email/Password
   - Enable Phone (optional)

2. **Firestore Database**
   - Go to Firestore Database
   - Click "Create database"
   - Start in production mode
   - Choose a location

3. **Cloud Functions**
   - Upgrade to Blaze (pay-as-you-go) plan
   - Required for Cloud Functions

4. **Firebase Storage**
   - Go to Storage
   - Click "Get started"

5. **Cloud Messaging (FCM)**
   - Automatically enabled with Firebase

## 2. Clone and Configure

```bash
# Clone the repository
git clone <your-repo-url>
cd clirnar

# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Set your Firebase project
firebase use --add
# Select your project and give it an alias (e.g., "default")
```

## 3. Flutter App Setup

### Install Dependencies

```bash
cd flutter_app
flutter pub get
```

### Configure Environment

```bash
# Copy example env file
cp .env.example .env
```

Edit `.env` with your Firebase configuration:

```env
FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
GOOGLE_MAPS_API_KEY=your_google_maps_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
API_BASE_URL=https://us-central1-your_project_id.cloudfunctions.net
```

### Get Firebase Config

1. Go to Project Settings in Firebase Console
2. Under "Your apps", add a Web app
3. Copy the configuration values to `.env`

## 4. Google Maps Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable the following APIs:
   - Maps JavaScript API
   - Geocoding API
   - Places API
3. Create API credentials
4. Add the API key to `.env`

## 5. Stripe Setup

### Create Stripe Account

1. Sign up at [Stripe](https://stripe.com)
2. Get your API keys from the Dashboard
3. Add publishable key to `.env`

### Configure Stripe Connect

For marketplace functionality:
1. Go to Stripe Dashboard > Connect
2. Enable Stripe Connect
3. Configure your platform settings

## 6. Firebase Functions Setup

```bash
cd firebase/functions

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Edit `firebase/functions/.env`:

```env
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
PLATFORM_COMMISSION_PERCENTAGE=15
```

## 7. Deploy Firebase Configuration

```bash
# From project root
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage
```

## 8. Deploy Cloud Functions

```bash
firebase deploy --only functions
```

## 9. Run the App

### Web (Development)

```bash
cd flutter_app
flutter run -d chrome
```

### With Firebase Emulators (Recommended for Development)

```bash
# Terminal 1 - Start emulators
cd clirnar
firebase emulators:start

# Terminal 2 - Run Flutter app
cd flutter_app
flutter run -d chrome
```

### Build for Production

```bash
# Web
cd flutter_app
flutter build web

# Deploy to Firebase Hosting
cd ..
firebase deploy --only hosting
```

## 10. Create Admin User

After deploying, create your first admin user:

1. Register a new account through the app
2. Go to Firebase Console > Firestore
3. Find your user document
4. Edit the `role` field to `admin`

## Troubleshooting

### Flutter Build Issues

```bash
flutter clean
flutter pub get
flutter pub upgrade
```

### Firebase Functions Issues

```bash
cd firebase/functions
npm install
npm run build
```

### CORS Issues

If you encounter CORS errors, ensure your Firebase project is properly configured and you're using the correct domain.

## Next Steps

- [Architecture Documentation](ARCHITECTURE.md)
- [API Reference](API.md)
- [Deployment Guide](DEPLOYMENT.md)
