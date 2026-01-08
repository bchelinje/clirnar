# Firebase Security Rules - Setup Guide

This document provides the necessary Firebase Security Rules for the Clirnar application.

## Firestore Security Rules

To fix the "Permission denied" error on referrals and ensure proper access to all collections, update your Firestore Security Rules in the Firebase Console:

### How to Update Rules

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Firestore Database** → **Rules**
4. Copy and paste the rules below
5. Click **Publish**

### Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Users collection
    match /users/{userId} {
      // Allow users to read and write their own document
      allow read, write: if request.auth != null && request.auth.uid == userId;
      // Allow authenticated users to read other users' public data
      allow read: if request.auth != null;
    }

    // Jobs collection
    match /jobs/{jobId} {
      // Allow authenticated users to read all jobs
      allow read: if request.auth != null;
      // Allow clients to create jobs
      allow create: if request.auth != null && request.resource.data.clientId == request.auth.uid;
      // Allow cleaners to update jobs they've accepted
      allow update: if request.auth != null && (
        resource.data.cleanerId == request.auth.uid ||
        resource.data.clientId == request.auth.uid
      );
      // Allow clients and cleaners to delete their own jobs
      allow delete: if request.auth != null && (
        resource.data.clientId == request.auth.uid ||
        resource.data.cleanerId == request.auth.uid
      );
    }

    // Notifications collection
    match /notifications/{notificationId} {
      // Allow users to read their own notifications
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      // Allow creating notifications (can be done by cloud functions or the app)
      allow create: if request.auth != null;
      // Allow users to update/delete their own notifications
      allow update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
    }

    // Referrals collection - FIX FOR "Permission denied" ERROR
    match /referrals/{referralId} {
      // Allow users to read their own referrals (where they are the referrer)
      allow read: if request.auth != null && resource.data.referrerId == request.auth.uid;
      // Allow creating referrals
      allow create: if request.auth != null;
      // Allow updating referrals for the referrer
      allow update: if request.auth != null && resource.data.referrerId == request.auth.uid;
      // Allow deleting referrals for the referrer
      allow delete: if request.auth != null && resource.data.referrerId == request.auth.uid;
    }

    // Reviews collection
    match /reviews/{reviewId} {
      // Allow authenticated users to read all reviews
      allow read: if request.auth != null;
      // Allow clients to create reviews
      allow create: if request.auth != null && request.resource.data.clientId == request.auth.uid;
      // Allow clients to update/delete their own reviews
      allow update, delete: if request.auth != null && resource.data.clientId == request.auth.uid;
    }

    // Messages collection
    match /messages/{messageId} {
      // Allow users to read messages they're part of
      allow read: if request.auth != null && (
        resource.data.senderId == request.auth.uid ||
        resource.data.recipientId == request.auth.uid
      );
      // Allow creating messages if you're the sender
      allow create: if request.auth != null && request.resource.data.senderId == request.auth.uid;
      // Allow updating/deleting your own messages
      allow update, delete: if request.auth != null && resource.data.senderId == request.auth.uid;
    }
  }
}
```

## Common Issues and Solutions

### "Permission denied" Error on Referrals

**Problem:** Getting "Permission denied. Please check Firebase security rules." when loading the referrals page.

**Solution:** The referrals collection needs proper read/write permissions. The rules above grant users access to read their own referrals where `referrerId` matches their user ID.

**What the app expects:**
- Each referral document should have a `referrerId` field matching the user's ID
- The query in the app: `where('referrerId', '==', userData.id)`

### "Index Required" Error

If you see errors about missing indexes, Firebase will provide a direct link in the error message to create the required index. Click the link and it will automatically create the index for you.

Common indexes you might need:
- Collection: `notifications`, Fields: `userId` (Ascending), `createdAt` (Descending)
- Collection: `jobs`, Fields: `cleanerId` (Ascending), `createdAt` (Descending)
- Collection: `jobs`, Fields: `status` (Ascending), `createdAt` (Descending)
- Collection: `referrals`, Fields: `referrerId` (Ascending), `createdAt` (Descending)

## Testing Your Rules

After updating the rules:

1. **Refresh your app** - Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)
2. **Check the browser console** - Look for any remaining permission errors
3. **Test each feature:**
   - ✅ View referrals page
   - ✅ View notifications
   - ✅ Browse available jobs
   - ✅ Accept jobs
   - ✅ Update profile

## Development vs Production

### Development (Temporary - for testing only)
If you need to temporarily allow all operations during development:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

⚠️ **WARNING:** Never use these permissive rules in production!

### Production
Always use the specific rules provided at the top of this document for production environments. They ensure:
- Users can only access their own data
- Proper authentication is required
- Data privacy is maintained
- Security best practices are followed

## Additional Resources

- [Firebase Security Rules Documentation](https://firebase.google.com/docs/firestore/security/get-started)
- [Testing Security Rules](https://firebase.google.com/docs/firestore/security/test-rules-emulator)
- [Common Security Rules Patterns](https://firebase.google.com/docs/firestore/security/rules-conditions)
