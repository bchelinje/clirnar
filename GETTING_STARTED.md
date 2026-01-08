# Getting Started with clirnar

## ✅ Dependencies Resolved!

All Flutter dependencies have been successfully installed. You're ready to configure and run the app!

## 🎯 Quick Setup (5 Steps)

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Create a project"
3. Name it (e.g., "clirnar")
4. Enable Google Analytics (optional)
5. Click "Create project"

### Step 2: Enable Firebase Services

In your Firebase project:

**Authentication:**
- Go to Build > Authentication
- Click "Get started"
- Enable "Email/Password" sign-in method

**Firestore Database:**
- Go to Build > Firestore Database
- Click "Create database"
- Start in **production mode**
- Choose a location close to your users

**Storage:**
- Go to Build > Storage
- Click "Get started"
- Start in production mode

**Upgrade to Blaze Plan** (Required for Cloud Functions):
- Go to Upgrade
- Select "Blaze" pay-as-you-go plan
- Don't worry - free tier is generous!

### Step 3: Configure Firebase in the App

1. In Firebase Console, click the Web icon (</>) to add a web app
2. Register app name: "clirnar-web"
3. Copy the configuration values

4. Open `flutter_app/.env` and fill in your values:
```env
FIREBASE_API_KEY=AIzaSy...
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=123456789
FIREBASE_APP_ID=1:123456789:web:abc123
```

### Step 4: Set Up Firebase CLI

```bash
# Login to Firebase
firebase login

# Link your project
firebase use --add
# Select your Firebase project from the list
# Give it an alias: "default"
```

### Step 5: Deploy Firebase Configuration

```bash
# Deploy security rules and indexes
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 🚀 Run the App

### Option A: Local Development (Recommended)

```bash
# Run with Chrome
cd flutter_app
flutter run -d chrome
```

### Option B: With Firebase Emulators

```bash
# Terminal 1: Start Firebase emulators
firebase emulators:start

# Terminal 2: Run Flutter app
cd flutter_app
flutter run -d chrome
```

The app will open at: `http://localhost:PORT`

## 👤 Create Your First Account

1. Click "Create Account"
2. Select role: **Client** or **Cleaner**
3. Fill in your details
4. Click "Create Account"

### Create Admin Account

1. Create a regular account first
2. Go to [Firebase Console](https://console.firebase.google.com)
3. Navigate to Firestore Database
4. Find your user document in the `users` collection
5. Edit the `role` field: change it to `admin`
6. Refresh the app and log in

## 🧪 Test the Complete Flow

### As a Client:
1. Log in with your client account
2. Click "Post Job"
3. Fill in job details:
   - Job Type: Home
   - Address: Your test address
   - Date & Time
   - Price: $100
   - Description: Test cleaning job
4. Click "Post Job"

### As a Cleaner:
1. Log out
2. Create a new account as a **Cleaner**
3. Complete your profile (bio, service radius)
4. Click "Find Jobs"
5. You should see the job posted by the client
6. Click "Accept Job"

### Check Admin Dashboard:
1. Log in with your admin account
2. View all users and jobs
3. See platform statistics

## 💳 Optional: Set Up Stripe (For Payments)

1. Sign up at [Stripe](https://stripe.com)
2. Get your test API keys from Dashboard > Developers > API keys
3. Add to `flutter_app/.env`:
```env
STRIPE_PUBLISHABLE_KEY=pk_test_...
```
4. Add to `firebase/functions/.env`:
```env
STRIPE_SECRET_KEY=sk_test_...
```

## 🗺️ Optional: Set Up Google Maps

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable APIs:
   - Maps JavaScript API
   - Geocoding API
   - Places API
3. Create credentials (API key)
4. Add to `flutter_app/.env`:
```env
GOOGLE_MAPS_API_KEY=AIza...
```

## 📱 Deploy Cloud Functions

When ready to enable job matching and notifications:

```bash
# Build functions
cd firebase/functions
npm run build

# Deploy
cd ../..
firebase deploy --only functions
```

## 🌐 Deploy to Production

```bash
# Build Flutter web app
cd flutter_app
flutter build web --release

# Deploy everything
cd ..
firebase deploy
```

Your app will be live at: `https://your-project-id.web.app`

## 🎨 Project Structure

```
clirnar/
├── flutter_app/           # Flutter application
│   ├── lib/
│   │   ├── core/         # Models, config, theme
│   │   └── features/     # Auth, client, cleaner, admin
│   └── .env              # ← Configure this!
│
├── firebase/
│   ├── functions/        # Cloud Functions
│   │   └── .env          # ← Configure this!
│   ├── firestore.rules   # Database security
│   └── storage.rules     # Storage security
│
└── docs/                 # Full documentation
```

## 📚 Documentation

- **[SETUP.md](docs/SETUP.md)** - Detailed setup guide
- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** - System architecture
- **[API.md](docs/API.md)** - API documentation
- **[DEPLOYMENT.md](docs/DEPLOYMENT.md)** - Deployment guide
- **[QUICKSTART.md](QUICKSTART.md)** - Quick reference

## 🐛 Troubleshooting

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
firebase deploy --only firestore:rules
```

### Dependency Issues
```bash
cd flutter_app
flutter pub upgrade
```

## 🆘 Common Issues

**"Firebase not configured"**
- Make sure you filled in `flutter_app/.env` with your Firebase config
- Restart the app after editing .env

**"User not found" when logging in**
- Make sure Firestore database is created
- Check Firebase Console > Authentication for the user

**Functions not working**
- Make sure you're on Firebase Blaze plan
- Deploy functions: `firebase deploy --only functions`

**Map not showing**
- Add Google Maps API key to `.env`
- Enable required APIs in Google Cloud Console

## 💡 Next Steps

1. ✅ Run the app locally
2. ✅ Create test accounts (Client, Cleaner, Admin)
3. ✅ Test the job posting flow
4. ⬜ Set up Stripe for payments
5. ⬜ Deploy Cloud Functions
6. ⬜ Customize branding and colors
7. ⬜ Deploy to production

## 🎉 You're All Set!

The complete two-sided marketplace is ready. Start by running:

```bash
cd flutter_app
flutter run -d chrome
```

Happy coding! 🚀
