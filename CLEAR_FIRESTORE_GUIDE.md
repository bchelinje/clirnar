# How to Clear Firestore Data

## Quick Methods

### 🎯 Method 1: Firebase Console (Easiest - No Code)

**Best for:** Deleting specific collections or all data

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: **clirnar** (or your project name)
3. Click **Firestore Database** in left sidebar
4. Click on a collection (e.g., `job_access`)
5. Check the checkbox at the top (selects all documents)
6. Click **Delete** button (trash icon)
7. Confirm deletion

**Repeat for each collection:**
- `job_access` - Payment records
- `jobs` - All jobs
- `messages` - Chat messages
- `conversations` - Chat threads
- `corporate_locations` - Corporate locations
- `promo_codes` - Promo codes
- `quality_checks` - Quality checks
- `users` - All users (⚠️ Be careful!)

---

### ⚡ Method 2: Firebase CLI (Fast - Command Line)

**Best for:** Bulk deletion, automation

#### Install Firebase CLI

```bash
npm install -g firebase-tools
# or
bun add -g firebase-tools
```

#### Login

```bash
firebase login
```

#### Delete Collections

```bash
# Delete job access payments
firebase firestore:delete job_access --recursive --yes

# Delete all jobs
firebase firestore:delete jobs --recursive --yes

# Delete messages
firebase firestore:delete messages --recursive --yes
firebase firestore:delete conversations --recursive --yes

# Delete corporate locations
firebase firestore:delete corporate_locations --recursive --yes

# Delete promo codes
firebase firestore:delete promo_codes --recursive --yes
```

#### Delete Everything (⚠️ Nuclear Option)

```bash
# Delete ALL collections one by one
firebase firestore:delete job_access --recursive --yes
firebase firestore:delete jobs --recursive --yes
firebase firestore:delete users --recursive --yes
firebase firestore:delete messages --recursive --yes
firebase firestore:delete conversations --recursive --yes
firebase firestore:delete corporate_locations --recursive --yes
firebase firestore:delete promo_codes --recursive --yes
firebase firestore:delete quality_checks --recursive --yes
```

---

### 💻 Method 3: Script (Custom - Most Control)

**Best for:** Selective deletion, testing workflows

#### Option A: Simple TypeScript Script

**Edit the script:**

```typescript
// scripts/clear-firestore-simple.ts

const collectionsToDelete = [
  'job_access',      // ✅ Will delete
  // 'jobs',         // ❌ Won't delete (commented)
  // 'users',        // ❌ Won't delete (commented)
]
```

**Run it:**

```bash
npx tsx scripts/clear-firestore-simple.ts
```

**Or add to package.json:**

```json
{
  "scripts": {
    "clear:firestore": "tsx scripts/clear-firestore-simple.ts"
  }
}
```

Then run:

```bash
npm run clear:firestore
# or
bun run clear:firestore
```

---

## 🎯 Common Scenarios

### Scenario 1: Reset Payment Testing

**Goal:** Clear all payment records to test from scratch

```bash
# Via CLI
firebase firestore:delete job_access --recursive --yes

# Via Console
Firebase Console → job_access → Select All → Delete
```

---

### Scenario 2: Clear All Jobs

**Goal:** Remove all job postings

```bash
# Via CLI
firebase firestore:delete jobs --recursive --yes

# Via Console
Firebase Console → jobs → Select All → Delete
```

---

### Scenario 3: Fresh Start (Everything)

**Goal:** Wipe database clean for new testing

**⚠️ WARNING: This deletes ALL data including users!**

```bash
# Method 1: Delete database in console
Firebase Console → Firestore Database → ⋮ → Delete database

# Method 2: Delete collections individually
firebase firestore:delete job_access --recursive --yes
firebase firestore:delete jobs --recursive --yes
firebase firestore:delete users --recursive --yes
firebase firestore:delete messages --recursive --yes
firebase firestore:delete conversations --recursive --yes
firebase firestore:delete corporate_locations --recursive --yes
firebase firestore:delete promo_codes --recursive --yes
firebase firestore:delete quality_checks --recursive --yes
```

---

### Scenario 4: Keep Users, Clear Everything Else

**Goal:** Preserve user accounts but reset all content

```bash
# Delete everything EXCEPT users
firebase firestore:delete job_access --recursive --yes
firebase firestore:delete jobs --recursive --yes
firebase firestore:delete messages --recursive --yes
firebase firestore:delete conversations --recursive --yes
firebase firestore:delete corporate_locations --recursive --yes
firebase firestore:delete promo_codes --recursive --yes
firebase firestore:delete quality_checks --recursive --yes

# DON'T delete users collection
```

---

## 📋 Your Collections

Here are the collections in your Clirnar app:

| Collection | What It Stores | Safe to Delete? |
|------------|----------------|-----------------|
| `job_access` | Payment records (£10 unlocks) | ✅ Yes (for testing) |
| `jobs` | All cleaning jobs | ⚠️ Careful (real jobs) |
| `users` | User accounts | ❌ No (you'll lose logins) |
| `messages` | Chat messages | ✅ Yes (can rebuild) |
| `conversations` | Chat threads | ✅ Yes (can rebuild) |
| `corporate_locations` | Corporate locations | ✅ Yes (can re-add) |
| `promo_codes` | Promo codes | ✅ Yes (can recreate) |
| `quality_checks` | Quality checks | ✅ Yes (for testing) |

---

## 🛡️ Safety Tips

### 1. Backup First (Production Only)

```bash
# Export before deleting
firebase firestore:export gs://your-bucket/backup-2024-01-01
```

### 2. Test in Development

- Use different Firebase projects for dev/staging/production
- Test destructive operations in dev first

### 3. Create Test Data Script

Instead of using real data, create test data:

```typescript
// scripts/seed-test-data.ts
async function seedTestData() {
  // Create 10 test jobs
  for (let i = 0; i < 10; i++) {
    await addDoc(collection(db, 'jobs'), {
      clientName: `Test Client ${i}`,
      jobType: 'home',
      status: 'pending',
      // ... more test data
    })
  }
}
```

---

## 🚨 Emergency: Undo Deletion

**Bad news:** Firestore deletions are **permanent**.

**Can't undo unless:**
- You have a backup (Firebase exports)
- You have point-in-time recovery enabled (Firebase Blaze plan)

**Prevention:**
- Always double-check collection name before deleting
- Use Firebase Emulator for local testing
- Keep backups of production data

---

## 🧪 Using Firebase Emulator (Recommended for Testing)

**Best practice:** Test with local emulator instead of deleting production data

```bash
# Install
npm install -g firebase-tools

# Initialize emulators
firebase init emulators

# Start emulator
firebase emulators:start

# Now your app uses LOCAL data
# Clear it anytime without affecting production!
```

---

## 📝 Quick Reference

### Delete Single Collection
```bash
firebase firestore:delete COLLECTION_NAME --recursive --yes
```

### Check Before Deleting
```bash
# Preview (without --yes flag, it will ask for confirmation)
firebase firestore:delete COLLECTION_NAME --recursive
```

### Delete with Specific Path
```bash
# Delete subcollection
firebase firestore:delete users/userId/settings --recursive --yes
```

---

## 💡 Pro Tips

1. **Create aliases** for common operations:
   ```bash
   # Add to ~/.zshrc or ~/.bashrc
   alias fb-clear-jobs="firebase firestore:delete jobs --recursive --yes"
   alias fb-clear-payments="firebase firestore:delete job_access --recursive --yes"
   ```

2. **Use package.json scripts:**
   ```json
   {
     "scripts": {
       "clear:payments": "firebase firestore:delete job_access --recursive --yes",
       "clear:jobs": "firebase firestore:delete jobs --recursive --yes",
       "clear:all": "npm run clear:payments && npm run clear:jobs"
     }
   }
   ```

3. **Keep a reset script:**
   ```bash
   # scripts/reset-dev-data.sh
   #!/bin/bash
   echo "🗑️  Clearing dev data..."
   firebase firestore:delete job_access --recursive --yes
   firebase firestore:delete jobs --recursive --yes
   echo "✅ Done!"
   ```

---

## 🎯 Recommendation

For your current testing:

```bash
# 1. Clear payment records
firebase firestore:delete job_access --recursive --yes

# 2. Keep jobs and users for now
# (So you can test the payment flow multiple times)
```

This lets you:
- Test payment flow repeatedly
- See jobs go from locked → paid → unlocked
- Keep your test users/jobs intact

---

## Need Help?

If you run into issues:
1. Check Firebase Console → Firestore → Data tab
2. Verify you're in the right project
3. Check Firestore security rules (might block deletion)
4. Try deleting manually via console first

**Common issue:** Security rules preventing deletion
- Go to: Firestore → Rules
- Temporarily allow writes for testing (don't forget to restore!)

```javascript
// Temporarily allow all writes (TESTING ONLY!)
match /{document=**} {
  allow write: if true;
}
```

Remember to restore proper rules after testing!
