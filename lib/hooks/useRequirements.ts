import { useState, useEffect } from 'react'
import { db } from '@/lib/firebase/config'
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore'
import { Requirement } from '@/lib/types'

export function useRequirements() {
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const q = query(
      collection(db, 'requirements'),
      where('isActive', '==', true)
      // orderBy('label', 'asc') // Temporarily commented - uncomment once index is built
    )

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const reqs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        })) as Requirement[]
        setRequirements(reqs)
        setLoading(false)
      },
      (error) => {
        console.error('Error fetching requirements:', error)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [])

  return { requirements, loading }
}
