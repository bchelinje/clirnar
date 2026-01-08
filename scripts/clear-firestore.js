/**
 * Clear Firestore Collections Script
 *
 * Usage:
 *   node scripts/clear-firestore.js
 *
 * This will delete all documents in specified collections
 */

const admin = require('firebase-admin');
const readline = require('readline');

// Initialize Firebase Admin
const serviceAccount = require('../path/to/serviceAccountKey.json'); // Update this path

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Collections to clear
const COLLECTIONS_TO_CLEAR = [
  'jobs',
  'job_access',
  'users',
  'messages',
  'conversations',
  'corporate_locations',
  'promo_codes',
  'quality_checks',
  'credit_transactions',
  'user_rewards',
  'training_progress'
];

async function deleteCollection(collectionPath, batchSize = 500) {
  const collectionRef = db.collection(collectionPath);
  const query = collectionRef.orderBy('__name__').limit(batchSize);

  return new Promise((resolve, reject) => {
    deleteQueryBatch(query, resolve).catch(reject);
  });
}

async function deleteQueryBatch(query, resolve) {
  const snapshot = await query.get();

  const batchSize = snapshot.size;
  if (batchSize === 0) {
    // When there are no documents left, we are done
    resolve();
    return;
  }

  // Delete documents in a batch
  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();

  process.stdout.write('.');

  // Recurse on the next process tick, to avoid
  // exploding the stack.
  process.nextTick(() => {
    deleteQueryBatch(query, resolve);
  });
}

async function clearAllCollections() {
  console.log('🗑️  Starting Firestore cleanup...\n');

  for (const collection of COLLECTIONS_TO_CLEAR) {
    try {
      process.stdout.write(`Deleting ${collection} `);
      await deleteCollection(collection);
      console.log(` ✅ Done`);
    } catch (error) {
      console.log(` ❌ Error: ${error.message}`);
    }
  }

  console.log('\n✨ Firestore cleanup complete!\n');
  process.exit(0);
}

// Confirmation prompt
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('⚠️  WARNING: This will DELETE ALL DATA from the following collections:');
console.log(COLLECTIONS_TO_CLEAR.map(c => `  - ${c}`).join('\n'));
console.log('');

rl.question('Are you sure you want to continue? (yes/no): ', (answer) => {
  if (answer.toLowerCase() === 'yes') {
    rl.close();
    clearAllCollections();
  } else {
    console.log('❌ Cancelled');
    rl.close();
    process.exit(0);
  }
});
