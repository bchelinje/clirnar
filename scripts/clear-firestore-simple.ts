/**
 * Simple Firestore Clear Script
 *
 * Clear specific collections for testing
 *
 * Usage:
 *   npx tsx scripts/clear-firestore-simple.ts
 */

import { initializeApp } from 'firebase/app'
import {
  getFirestore,
  collection,
  getDocs,
  deleteDoc,
  doc
} from 'firebase/firestore'

// Your Firebase config (from .env or config)
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

// Collections to clear - EDIT THIS LIST
const collectionsToDelete = [
  'job_access',      // Payment records
  // 'jobs',         // Uncomment to delete jobs
  // 'users',        // Uncomment to delete users
  // 'messages',     // Uncomment to delete messages
]

async function clearCollection(collectionName: string) {
  console.log(`🗑️  Clearing ${collectionName}...`)

  try {
    const querySnapshot = await getDocs(collection(db, collectionName))

    if (querySnapshot.empty) {
      console.log(`   ✅ ${collectionName} is already empty`)
      return
    }

    const deletePromises = querySnapshot.docs.map(docSnapshot =>
      deleteDoc(doc(db, collectionName, docSnapshot.id))
    )

    await Promise.all(deletePromises)
    console.log(`   ✅ Deleted ${querySnapshot.size} documents from ${collectionName}`)
  } catch (error: any) {
    console.error(`   ❌ Error clearing ${collectionName}:`, error.message)
  }
}

async function main() {
  console.log('\n⚠️  WARNING: About to delete data from:')
  collectionsToDelete.forEach(c => console.log(`   - ${c}`))
  console.log('')

  // Simple confirmation - comment out if you want to skip
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
  })

  readline.question('Continue? (yes/no): ', async (answer: string) => {
    readline.close()

    if (answer.toLowerCase() !== 'yes') {
      console.log('❌ Cancelled')
      process.exit(0)
    }

    console.log('\n🚀 Starting cleanup...\n')

    for (const collectionName of collectionsToDelete) {
      await clearCollection(collectionName)
    }

    console.log('\n✨ Cleanup complete!\n')
    process.exit(0)
  })
}

main()
