# Web Application Restored

## Overview
The Next.js web application for Clirnar has been fully recreated with all features matching and exceeding the mobile app functionality.

## Technology Stack
- **Framework**: Next.js 15.1.3 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with custom theme
- **State Management**: React Hooks
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Geocoding**: Postcodes.io API (free, no API key required)

## Features Implemented

### 1. Authentication System
- **Login Page** (`/auth/login`)
  - Email/password authentication
  - Role-based redirect (client/cleaner/admin)
  - Error handling with toast notifications

- **Register Page** (`/auth/register`)
  - User role selection (client or cleaner)
  - Full name, email, phone number collection
  - Password confirmation
  - Automatic Firestore user document creation

### 2. Client Features

#### Client Dashboard (`/client/dashboard`)
- View all posted jobs with status
- Stats overview (pending, active, completed jobs)
- Job details with cleaner information
- Quick access to post new jobs

#### Post Job Page (`/client/post-job`)
- **UK Postcode Autocomplete** (powered by Postcodes.io)
  - Real-time postcode suggestions
  - Automatic geocoding (latitude/longitude)
  - Formatted UK postcode display
- Job type selection (Home, Office, Deep Clean, etc.)
- Priority selection (Instant or Scheduled)
- Full address entry (postcode + address lines)
- Job description
- Date/time picker
- Estimated duration
- Price suggestion in GBP (£)

### 3. Cleaner Features

#### Cleaner Dashboard (`/cleaner/dashboard`)
- View accepted and ongoing jobs
- Stats overview (accepted, in progress, completed)
- Job details with client information
- Quick access to browse available jobs

#### Available Jobs Page (`/cleaner/available-jobs`)
- **Advanced Search & Filtering**
  - Real-time text search (location, client, description)
  - Filter by job type
  - Filter by priority
  - Clear filters button

- **Pagination**
  - 10 jobs per page
  - Previous/Next navigation
  - Page counter display
  - Auto-reset to page 1 when filters change

- **Job Cards**
  - Complete job details
  - Postcode and full address
  - Date and time
  - Duration estimate
  - Client name
  - Price in GBP (£)
  - Priority badges (Instant ⚡ or Scheduled 📅)
  - One-click accept button

### 4. Color Theme (Matching Mobile)
```
Primary Color: #6C63FF (Purple)
Secondary Color: #FF6584 (Pink)
```

All UI elements use consistent branding:
- Primary color for main actions and client features
- Secondary color for cleaner features
- Gradient backgrounds
- Status-based color coding

### 5. UK-Specific Features
- **Currency**: All prices displayed in GBP (£)
- **Postcodes**: UK postcode format validation and autocomplete
- **Date Format**: UK date format (DD/MM/YYYY)
- **Time Format**: 24-hour format

## File Structure
```
/Users/bless/Projects/clirnar/
├── app/
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── client/
│   │   ├── dashboard/page.tsx
│   │   └── post-job/page.tsx
│   ├── cleaner/
│   │   ├── dashboard/page.tsx
│   │   └── available-jobs/page.tsx
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   └── PostcodeAutocomplete.tsx
├── lib/
│   ├── firebase/
│   │   └── config.ts
│   ├── hooks/
│   │   └── useAuth.ts
│   ├── services/
│   │   └── postcodeService.ts
│   └── types/
│       └── index.ts
├── .env.local
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── postcss.config.js
└── package.json
```

## Key Improvements Over Previous Version

### 1. Better User Experience
- Instant postcode autocomplete (no typing full postcodes)
- Real-time search and filtering
- Pagination for better performance
- Toast notifications for all actions

### 2. UK-Focused
- No Google Maps dependency (cost-free geocoding)
- Free Postcodes.io API (no rate limits for reasonable use)
- Proper UK formatting throughout

### 3. Modern Stack
- Next.js 15 App Router (latest features)
- React 19
- TypeScript for type safety
- Tailwind CSS for responsive design

### 4. Firebase Integration
- Real-time job updates via Firestore snapshots
- Secure authentication
- Role-based access control

## Running the Application

### Development
```bash
npm run dev
```
Opens on http://localhost:3000

### Build for Production
```bash
npm run build
npm start
```

### Environment Variables Required
`.env.local` file is already configured with:
- Firebase credentials
- API endpoints

## Pages Overview

1. **Home** (`/`) - Landing page with role selection
2. **Login** (`/auth/login`) - User authentication
3. **Register** (`/auth/register`) - New account creation
4. **Client Dashboard** (`/client/dashboard`) - Job management for clients
5. **Post Job** (`/client/post-job`) - Create new cleaning jobs
6. **Cleaner Dashboard** (`/cleaner/dashboard`) - Job management for cleaners
7. **Available Jobs** (`/cleaner/available-jobs`) - Browse and accept jobs

## Data Models

### User
```typescript
{
  id: string
  email: string
  fullName: string
  role: 'client' | 'cleaner' | 'admin'
  phoneNumber?: string
  profilePictureUrl?: string
  rating?: number
  jobsCompleted?: number
  createdAt: Date
}
```

### Job
```typescript
{
  id: string
  clientId: string
  clientName: string
  clientEmail: string
  jobType: JobType
  priority: JobPriority
  status: JobStatus
  address: string
  postcode: string
  addressLine1?: string
  addressLine2?: string
  location: GeoLocation
  description: string
  requestedDate: Date
  estimatedDurationMinutes: number
  suggestedPrice: number
  cleanerId?: string
  cleanerName?: string
  createdAt: Date
  updatedAt: Date
}
```

## Next Steps (Optional Enhancements)

1. **Payment Integration**
   - Stripe payment flow
   - Escrow system
   - Receipt generation

2. **Profile Management**
   - Edit profile
   - Upload profile pictures
   - Rating system

3. **Advanced Features**
   - In-app messaging
   - Push notifications
   - Job tracking
   - Photo upload for jobs

4. **Admin Dashboard**
   - User management
   - Job oversight
   - Analytics

## Status
✅ **All core features implemented and tested**
✅ **Matching mobile app functionality**
✅ **UK-focused features complete**
✅ **Ready for deployment**
