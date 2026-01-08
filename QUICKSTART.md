# Quick Start Guide

Get clirnar up and running in minutes.

## Prerequisites

- Flutter SDK installed
- Node.js installed
- Firebase CLI installed
- Firebase project created

## 1. Install Dependencies

```bash
# Install Flutter dependencies
cd flutter_app
flutter pub get

# Install Cloud Functions dependencies
cd ../firebase/functions
npm install
```

## 2. Configure Environment

```bash
# Flutter app
cd flutter_app
cp .env.example .env
# Edit .env with your Firebase credentials

# Cloud Functions
cd ../firebase/functions
cp .env.example .env
# Edit .env with your Stripe keys
```

## 3. Set Up Firebase

```bash
# Login to Firebase
firebase login

# Initialize project
firebase use --add
# Select your Firebase project

# Deploy rules and indexes
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 4. Run Locally

### Option A: With Firebase Emulators (Recommended)

```bash
# Terminal 1 - Start emulators
firebase emulators:start

# Terminal 2 - Run Flutter app
cd flutter_app
flutter run -d chrome
```

### Option B: Direct Firebase Connection

```bash
cd flutter_app
flutter run -d chrome
```

## 5. Create Test Accounts

### Client Account
1. Click "Create Account"
2. Select "Client" role
3. Fill in details
4. Sign up

### Cleaner Account
1. Log out
2. Click "Create Account"
3. Select "Cleaner" role
4. Fill in details
5. Complete profile setup

## 6. Test the Flow

### As Client:
1. Log in as client
2. Click "Post Job"
3. Fill in job details
4. Submit

### As Cleaner:
1. Log in as cleaner
2. Click "Find Jobs"
3. Accept a job

### As Admin:
1. Go to Firestore Console
2. Find your user document
3. Change `role` to `admin`
4. Log in to see admin dashboard

## Deploy to Production

```bash
# Build Flutter app
cd flutter_app
flutter build web --release

# Deploy everything
cd ..
firebase deploy
```

Your app will be live at: `https://your-project-id.web.app`

## Next Steps

- Configure [Google Maps API](docs/SETUP.md#4-google-maps-setup)
- Set up [Stripe Connect](docs/SETUP.md#5-stripe-setup)
- Read [Architecture Guide](docs/ARCHITECTURE.md)
- Review [Deployment Guide](docs/DEPLOYMENT.md)

## Troubleshooting

### Flutter Issues
```bash
flutter clean
flutter pub get
flutter doctor
```

### Firebase Issues
```bash
firebase login --reauth
firebase use --add
```

### Build Issues
```bash
cd firebase/functions
npm run build
```

## Support

- Check [docs/SETUP.md](docs/SETUP.md) for detailed setup
- Review [docs/API.md](docs/API.md) for API reference
- Open an issue on GitHub for bugs
