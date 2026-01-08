# clirnar Architecture

## Overview

clirnar is built with a modern, scalable architecture using Flutter for the frontend and Firebase for the backend infrastructure.

## Tech Stack

### Frontend
- **Flutter**: Cross-platform UI framework (Web-first, mobile-ready)
- **Material Design 3**: Modern, accessible UI components
- **Riverpod**: State management solution
- **go_router**: Declarative routing
- **Google Maps**: Location services and mapping

### Backend
- **Firebase Authentication**: User authentication
- **Cloud Firestore**: NoSQL database
- **Cloud Functions**: Serverless backend logic
- **Firebase Cloud Messaging**: Push notifications
- **Firebase Storage**: File storage
- **Firebase Hosting**: Web app hosting

### Payments
- **Stripe Connect**: Payment processing and marketplace payouts

## Project Structure

```
clirnar/
├── flutter_app/              # Flutter application
│   ├── lib/
│   │   ├── core/            # Core utilities and config
│   │   │   ├── config/      # App configuration
│   │   │   ├── models/      # Data models
│   │   │   ├── router/      # Navigation configuration
│   │   │   └── theme/       # App theming
│   │   ├── features/        # Feature modules
│   │   │   ├── auth/        # Authentication
│   │   │   ├── client/      # Client features
│   │   │   ├── cleaner/     # Cleaner features
│   │   │   ├── admin/       # Admin features
│   │   │   └── shared/      # Shared components
│   │   └── main.dart        # App entry point
│   └── pubspec.yaml         # Flutter dependencies
│
├── firebase/                 # Firebase configuration
│   ├── functions/           # Cloud Functions
│   │   └── src/
│   │       ├── index.ts     # Functions entry point
│   │       ├── jobMatching.ts
│   │       ├── notifications.ts
│   │       ├── payments.ts
│   │       └── cleanup.ts
│   ├── firestore.rules      # Firestore security rules
│   ├── firestore.indexes.json
│   └── storage.rules        # Storage security rules
│
└── docs/                    # Documentation
```

## Data Models

### User Model
```typescript
{
  id: string
  email: string
  fullName: string
  role: 'client' | 'cleaner' | 'admin'
  phoneNumber?: string
  photoUrl?: string
  isActive: boolean
  createdAt: Timestamp
  updatedAt: Timestamp

  // Role-specific profiles
  cleanerProfile?: {
    bio: string
    serviceRadiusMiles: number
    level: 'bronze' | 'silver' | 'gold'
    rating: number
    totalJobs: number
    totalReviews: number
    availability: string[]
    isVerified: boolean
    stripeConnectId?: string
    currentLocation?: GeoLocation
  }

  clientProfile?: {
    defaultAddress?: string
    totalJobsPosted: number
    favoriteCleaners: string[]
    stripeCustomerId?: string
  }
}
```

### Job Model
```typescript
{
  id: string
  clientId: string
  clientName: string
  cleanerId?: string
  cleanerName?: string
  jobType: 'home' | 'office' | 'deepClean' | 'moveInOut' | 'postConstruction' | 'other'
  status: 'pending' | 'matched' | 'accepted' | 'inProgress' | 'completed' | 'cancelled' | 'disputed'
  priority: 'instant' | 'scheduled'

  // Location
  address: string
  location: GeoLocation

  // Scheduling
  requestedDate: Timestamp
  requestedTime: string
  estimatedDurationMinutes: number

  // Pricing
  suggestedPrice: number
  agreedPrice?: number
  platformFee?: number
  cleanerEarnings?: number

  // Details
  description: string
  requirements: string[]
  photos: string[]

  // Timestamps
  createdAt: Timestamp
  updatedAt: Timestamp
  acceptedAt?: Timestamp
  completedAt?: Timestamp
  cancelledAt?: Timestamp

  // Payment
  stripePaymentIntentId?: string
  isPaid: boolean

  // Matching
  notifiedCleaners: string[]
}
```

### Rating Model
```typescript
{
  id: string
  jobId: string
  clientId: string
  clientName: string
  cleanerId: string
  cleanerName: string
  rating: number (1-5)
  review?: string
  tags: string[]
  createdAt: Timestamp
}
```

## Key Features

### 1. Job Matching Flow

```mermaid
sequenceDiagram
    Client->>Firestore: Create Job
    Firestore->>Cloud Function: Trigger onJobCreated
    Cloud Function->>Firestore: Query nearby cleaners
    Cloud Function->>Firestore: Create notifications
    Cleaner->>Firestore: Accept job
    Firestore->>Cloud Function: Trigger onJobAccepted
    Cloud Function->>Firestore: Notify client
```

### 2. Payment Flow

1. Client posts job with suggested price
2. Cleaner accepts job
3. Client confirms and pays (Stripe Payment Intent)
4. Funds held by platform
5. Job completed
6. Platform deducts commission (15%)
7. Remaining funds transferred to cleaner (Stripe Connect)

### 3. Authentication Flow

1. User signs up (email/password or phone)
2. Selects role (Client or Cleaner)
3. Firebase Authentication creates user
4. User document created in Firestore
5. If Cleaner: Redirect to profile setup
6. If Client: Redirect to home page

## Security

### Firestore Rules

- Users can only read/write their own data
- Admins have full access
- Clients can create jobs
- Cleaners can update jobs they're assigned to
- All writes require authentication

### Cloud Functions

- All functions require authentication
- Input validation on all parameters
- Error handling and logging
- Rate limiting (via Firebase)

## Scalability

### Database
- Firestore indexes for efficient queries
- Geohashing for location-based queries
- Pagination for large datasets

### Functions
- Serverless auto-scaling
- Async processing for non-critical tasks
- Batch operations for bulk updates

### Frontend
- Lazy loading of routes
- Optimistic UI updates
- Caching with Riverpod
- Image optimization

## Performance Optimization

1. **Query Optimization**
   - Composite indexes for complex queries
   - Limit query results
   - Use snapshots for real-time updates

2. **Code Splitting**
   - Feature-based code organization
   - Lazy route loading

3. **Caching**
   - Riverpod providers cache data
   - Firestore offline persistence
   - Image caching

## Monitoring & Analytics

- Firebase Analytics for user behavior
- Cloud Functions logs for debugging
- Crashlytics for error tracking (future)
- Custom events for business metrics

## Future Enhancements

1. **Native Mobile Apps**
   - iOS and Android builds
   - Push notifications
   - Background location updates

2. **Advanced Features**
   - In-app messaging
   - Video verification
   - AI-based price estimation
   - Subscription plans

3. **Infrastructure**
   - CDN for static assets
   - Multi-region deployment
   - Advanced monitoring
