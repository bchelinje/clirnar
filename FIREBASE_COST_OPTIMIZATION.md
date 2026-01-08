# Firebase Cost Optimization Guide

## Current Free Tier Limits

### Firestore
- **Reads**: 50,000/day
- **Writes**: 20,000/day
- **Deletes**: 20,000/day
- **Storage**: 1 GB

### Cloud Functions
- **Invocations**: 2 million/month
- **GB-seconds**: 400,000/month
- **Networking**: 5 GB/month

### Storage
- **Stored data**: 5 GB
- **Downloads**: 1 GB/day
- **Uploads**: 1 GB/day

## Current App Usage Analysis

### High-Read Operations
1. **Dashboard loads** - Each user reads their own jobs (✅ Optimized)
2. **Available jobs** - Cleaners read all PENDING jobs (⚠️ Could scale up)
3. **Real-time listeners** - Active connections that re-read on changes

### High-Write Operations
1. **Job creation** - ~1-2 writes per job
2. **Job updates** - Status changes, acceptance, completion
3. **User profile updates** - Occasional
4. **Notifications** - 1 write per notification

## Optimization Strategies

### 1. Add Pagination to Large Lists

**Before (reads all jobs):**
```typescript
const q = query(
  collection(db, 'jobs'),
  where('status', '==', JobStatus.PENDING),
  orderBy('createdAt', 'desc')
);
```

**After (reads 20 at a time):**
```typescript
const q = query(
  collection(db, 'jobs'),
  where('status', '==', JobStatus.PENDING),
  orderBy('createdAt', 'desc'),
  limit(20)  // Only load 20 jobs
);
```

### 2. Use `getDocs()` Instead of `onSnapshot()` When Real-time Not Needed

**Before (real-time, continuous reads):**
```typescript
onSnapshot(q, (snapshot) => {
  // Re-reads on every change
});
```

**After (one-time read):**
```typescript
const snapshot = await getDocs(q);
// Only reads once when needed
```

### 3. Implement Caching with localStorage

```typescript
// Cache job data
localStorage.setItem('jobs_cache', JSON.stringify(jobs));
localStorage.setItem('jobs_cache_time', Date.now().toString());

// Check cache before fetching
const cached = localStorage.getItem('jobs_cache');
const cacheTime = localStorage.getItem('jobs_cache_time');
const fiveMinutes = 5 * 60 * 1000;

if (cached && cacheTime && (Date.now() - parseInt(cacheTime)) < fiveMinutes) {
  // Use cached data, no Firestore read!
  setJobs(JSON.parse(cached));
}
```

### 4. Batch Writes

**Before (3 writes):**
```typescript
await updateDoc(doc1, data1);
await updateDoc(doc2, data2);
await updateDoc(doc3, data3);
```

**After (1 batch = 3 writes, but faster):**
```typescript
const batch = writeBatch(db);
batch.update(doc1, data1);
batch.update(doc2, data2);
batch.update(doc3, data3);
await batch.commit();
```

### 5. Use Cloud Functions Wisely

**❌ Don't do this:**
```typescript
// Firestore trigger on EVERY job update
export const onJobUpdate = functions.firestore
  .document('jobs/{jobId}')
  .onUpdate(() => {
    // This runs on EVERY field change!
  });
```

**✅ Do this:**
```typescript
// Only trigger on specific status changes
export const onJobComplete = functions.firestore
  .document('jobs/{jobId}')
  .onUpdate((change) => {
    if (change.before.data().status !== 'completed' &&
        change.after.data().status === 'completed') {
      // Only runs when job is completed
    }
  });
```

## Cost Monitoring

### 1. Enable Budget Alerts

1. Go to [Google Cloud Console](https://console.cloud.google.com/billing)
2. Select your Firebase project
3. Click **Budgets & alerts**
4. Click **Create budget**
5. Set limit: **£5/month** (or your preference)
6. Add email notifications

### 2. Check Usage Daily

```bash
# View current usage
firebase projects:list

# Check Firestore usage
https://console.firebase.google.com/project/clirnar/firestore/usage
```

### 3. Set Up Monitoring Dashboard

Create a simple monitoring script:

```typescript
// functions/src/monitoring.ts
export const dailyUsageReport = functions.pubsub
  .schedule('0 0 * * *') // Every day at midnight
  .onRun(async () => {
    // Check usage and send email if approaching limits
    const usage = await getUsageStats();

    if (usage.reads > 40000) { // 80% of free tier
      await sendAlert('Approaching read limit!');
    }
  });
```

## When to Upgrade to Blaze Plan

### You Should Upgrade When:
- ✅ You have paying customers
- ✅ Over 500 active users per day
- ✅ Consistently hitting free tier limits
- ✅ Need production features (Cloud Functions runtime > Node 16)

### Blaze Plan Costs (Pay As You Go):
- **Firestore**: $0.06 per 100,000 reads
- **Cloud Functions**: $0.40 per million invocations
- **Storage**: $0.026 per GB/month

**Example Cost for 100,000 Users/Day:**
- 500,000 reads/day = $0.30/day = ~$9/month
- 10,000 writes/day = FREE (within tier)
- 1,000 function calls/day = FREE (within tier)
- **Total**: ~$10-15/month

## Emergency Cost Control

### If You See Unexpected Charges:

1. **Disable Cloud Functions**
```bash
firebase functions:delete functionName
```

2. **Set Firestore Rules to Require Auth**
```javascript
// Only allow authenticated users
match /{document=**} {
  allow read, write: if request.auth != null;
}
```

3. **Rate Limit API Endpoints**
```typescript
// Limit users to 100 requests/hour
if (userRequests > 100) {
  throw new Error('Rate limit exceeded');
}
```

## Best Practices for Your App

### Current Status: ✅ SAFE FOR FREE TIER

Your app is well-optimized because:
1. ✅ Queries filter by user ID
2. ✅ Not loading unnecessary data
3. ✅ Functions have proper conditions
4. ✅ Small user base (demo/MVP)

### Recommended Actions:

1. **Monitor weekly** - Check Firebase console usage tab
2. **Set £5/month alert** - Get notified before charges
3. **Add pagination** - When you have 100+ jobs
4. **Consider caching** - If you hit 30,000+ reads/day

### When You're Ready to Scale:

1. Implement Redis/Memcached caching
2. Use Firestore query cursors for pagination
3. Consider CDN for static assets
4. Optimize Cloud Function memory allocation
5. Use Firestore composite indexes

## Useful Commands

```bash
# Check current project
firebase use

# View usage
firebase projects:list

# Check function logs (can indicate high usage)
firebase functions:log

# Monitor real-time
firebase deploy --only functions --debug
```

## Support Resources

- [Firebase Pricing Calculator](https://firebase.google.com/pricing)
- [Firestore Usage Dashboard](https://console.firebase.google.com/project/clirnar/firestore/usage)
- [Cloud Functions Quotas](https://cloud.google.com/functions/quotas)
- [Firebase Support](https://firebase.google.com/support)
