# API Reference

Cloud Functions API documentation for clirnar.

## Base URL

```
https://us-central1-{your-project-id}.cloudfunctions.net
```

## Authentication

All callable functions require Firebase Authentication. Include the auth token in the request.

```typescript
const functions = getFunctions();
const result = await httpsCallable(functions, 'functionName')({ data });
```

## Job Matching Functions

### findNearbyCleaners

Find cleaners within a specified radius.

**Endpoint:** `findNearbyCleaners`

**Parameters:**
```typescript
{
  latitude: number;      // Job location latitude
  longitude: number;     // Job location longitude
  radiusMiles?: number;  // Search radius (default: 10)
}
```

**Response:**
```typescript
{
  count: number;
  cleaners: Array<{
    id: string;
    name: string;
    rating: number;
    totalJobs: number;
  }>;
}
```

**Example:**
```dart
final result = await FirebaseFunctions.instance
    .httpsCallable('findNearbyCleaners')
    .call({
      'latitude': 37.7749,
      'longitude': -122.4194,
      'radiusMiles': 15,
    });
```

## Notification Functions

### sendJobNotification

Send a notification to a user.

**Endpoint:** `sendJobNotification`

**Parameters:**
```typescript
{
  userId: string;
  title: string;
  body: string;
  jobId: string;
}
```

**Response:**
```typescript
{
  success: boolean;
}
```

## Payment Functions

### createPaymentIntent

Create a Stripe payment intent for a job.

**Endpoint:** `createPaymentIntent`

**Parameters:**
```typescript
{
  jobId: string;
  amount: number;  // Amount in dollars
}
```

**Response:**
```typescript
{
  clientSecret: string;
  paymentIntentId: string;
}
```

**Example:**
```dart
final result = await FirebaseFunctions.instance
    .httpsCallable('createPaymentIntent')
    .call({
      'jobId': job.id,
      'amount': job.suggestedPrice,
    });

final clientSecret = result.data['clientSecret'];
```

### processPayment

Process payment and distribute funds after job completion.

**Endpoint:** `processPayment`

**Parameters:**
```typescript
{
  jobId: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  platformFee: number;
  cleanerEarnings: number;
}
```

### handleStripeWebhook

HTTP endpoint for Stripe webhooks.

**Endpoint:** `handleStripeWebhook` (HTTP)

**Method:** POST

**Headers:**
```
stripe-signature: <webhook signature>
```

**Events Handled:**
- `payment_intent.succeeded`
- `payment_intent.payment_failed`

## Firestore Triggers

These functions are triggered automatically by Firestore events.

### onJobCreated

**Trigger:** `jobs/{jobId}` onCreate

**Actions:**
- Finds nearby cleaners
- Sends notifications
- Updates job with notified cleaners

### onJobAccepted

**Trigger:** `jobs/{jobId}` onUpdate (when status changes to 'accepted')

**Actions:**
- Notifies client about job acceptance

### onJobCompleted

**Trigger:** `jobs/{jobId}` onUpdate (when status changes to 'completed')

**Actions:**
- Notifies client to rate the cleaner
- Notifies cleaner about payment processing

## Scheduled Functions

### cleanupOldJobs

**Schedule:** Daily at midnight (EST)

**Actions:**
- Archives completed/cancelled jobs older than 90 days
- Moves to `archived_jobs` collection

## Error Handling

All functions return standard error codes:

```typescript
{
  code: string;        // Error code
  message: string;     // Error message
  details?: any;       // Additional error details
}
```

**Common Error Codes:**
- `unauthenticated` - User not authenticated
- `permission-denied` - User lacks required permissions
- `invalid-argument` - Invalid parameters
- `not-found` - Resource not found
- `failed-precondition` - Precondition not met
- `internal` - Internal server error

## Rate Limiting

Firebase Cloud Functions have automatic rate limiting:
- 1000 requests per second per function
- Scales automatically with demand

## Usage Examples

### Complete Job Flow

```dart
// 1. Create job (client)
final job = JobModel(...);
await FirebaseFirestore.instance
    .collection('jobs')
    .add(job.toFirestore());
// -> Triggers onJobCreated
// -> Cleaners get notified

// 2. Accept job (cleaner)
await jobRepository.acceptJob(jobId, cleanerId, cleanerName);
// -> Triggers onJobAccepted
// -> Client gets notified

// 3. Create payment (client)
final paymentResult = await FirebaseFunctions.instance
    .httpsCallable('createPaymentIntent')
    .call({'jobId': jobId, 'amount': 100.00});

// 4. Process payment with Stripe
final paymentIntent = await Stripe.instance.handleCardPayment(
  paymentResult.data['clientSecret'],
);
// -> Webhook triggers handleStripeWebhook
// -> Job marked as paid

// 5. Complete job
await jobRepository.completeJob(jobId);
// -> Triggers onJobCompleted
// -> Notifications sent

// 6. Process payout
await FirebaseFunctions.instance
    .httpsCallable('processPayment')
    .call({'jobId': jobId});
// -> Platform fee deducted
// -> Cleaner paid
```

## Security

All callable functions:
- Require authentication
- Validate input parameters
- Check user permissions
- Log security events

HTTP endpoints:
- Validate webhook signatures
- Use HTTPS only
- Rate limited

## Monitoring

View function logs:
```bash
firebase functions:log --only functionName
```

Monitor in Firebase Console:
- Functions > Dashboard
- View execution count, errors, and latency
