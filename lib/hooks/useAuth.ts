'use client'

import { useEffect, useState } from 'react'
import { User } from 'firebase/auth'
import { auth, db } from '@/lib/firebase/config'
import { doc, getDoc } from 'firebase/firestore'

export interface CleanerProfile {
  bio?: string
  availability?: string[]
  serviceRadiusMiles?: number
  level?: string
  rating?: number
  totalJobs?: number
  totalReviews?: number
}

export interface UserData {
  id: string
  email: string
  fullName: string
  role: 'client' | 'cleaner' | 'admin'
  phoneNumber?: string
  profilePictureUrl?: string
  profilePicture?: string
  cleanerProfile?: CleanerProfile
  clientProfile?: any
  totalCredits?: number
  referralCode?: string
  createdAt: Date
  updatedAt?: Date
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchUserData = async (firebaseUser: User) => {
    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid))
    if (userDoc.exists()) {
      const data = userDoc.data()
      setUserData({
        id: firebaseUser.uid,
        email: firebaseUser.email!,
        fullName: data.fullName || '',
        role: data.role || 'client',
        phoneNumber: data.phoneNumber,
        profilePictureUrl: data.profilePictureUrl,
        profilePicture: data.profilePicture,
        cleanerProfile: data.cleanerProfile,
        clientProfile: data.clientProfile,
        totalCredits: data.totalCredits || 0,
        referralCode: data.referralCode,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate(),
      })
    }
  }

  const refreshUserData = async () => {
    const currentUser = auth.currentUser
    if (currentUser) {
      await fetchUserData(currentUser)
    }
  }

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        await fetchUserData(firebaseUser)
      } else {
        setUserData(null)
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  return { user, userData, loading, refreshUserData }
}
