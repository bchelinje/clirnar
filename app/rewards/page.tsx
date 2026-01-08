'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface LoyaltyTier {
  name: string
  minPoints: number
  maxPoints: number | null
  color: string
  gradient: string
  benefits: string[]
  icon: string
}

interface Reward {
  id: string
  title: string
  description: string
  pointsCost: number
  category: 'discount' | 'feature' | 'physical' | 'bonus'
  icon: string
  available: boolean
  redeemed?: boolean
}

interface UserRewards {
  totalPoints: number
  lifetimePoints: number
  currentTier: string
  pointsToNextTier: number
  rewardsRedeemed: string[]
  streakDays: number
  referralsCount: number
  milestones: string[]
}

const LOYALTY_TIERS: LoyaltyTier[] = [
  {
    name: 'Bronze',
    minPoints: 0,
    maxPoints: 500,
    color: 'text-orange-600',
    gradient: 'from-orange-500 to-amber-600',
    icon: '🥉',
    benefits: [
      'Earn 1 point per £1 spent',
      'Access to rewards catalog',
      'Birthday bonus points',
    ],
  },
  {
    name: 'Silver',
    minPoints: 501,
    maxPoints: 2000,
    color: 'text-gray-600',
    gradient: 'from-gray-400 to-gray-600',
    icon: '🥈',
    benefits: [
      'Earn 1.5 points per £1 spent',
      '5% discount on all bookings',
      'Priority customer support',
      'Exclusive rewards',
    ],
  },
  {
    name: 'Gold',
    minPoints: 2001,
    maxPoints: 5000,
    color: 'text-yellow-600',
    gradient: 'from-yellow-400 to-yellow-600',
    icon: '🥇',
    benefits: [
      'Earn 2 points per £1 spent',
      '10% discount on all bookings',
      'Free job priority boost (monthly)',
      'Early access to new features',
      'VIP customer support',
    ],
  },
  {
    name: 'Platinum',
    minPoints: 5001,
    maxPoints: null,
    color: 'text-purple-600',
    gradient: 'from-purple-500 to-pink-600',
    icon: '💎',
    benefits: [
      'Earn 2.5 points per £1 spent',
      '15% discount on all bookings',
      'Free job priority boost (weekly)',
      'Dedicated account manager',
      'Exclusive platinum rewards',
      'First access to beta features',
    ],
  },
]

const REWARDS_CATALOG: Reward[] = [
  // Discounts
  {
    id: 'discount-10',
    title: '£10 Off Next Booking',
    description: 'Get £10 discount on your next cleaning service',
    pointsCost: 500,
    category: 'discount',
    icon: '💰',
    available: true,
  },
  {
    id: 'discount-25',
    title: '£25 Off Next Booking',
    description: 'Get £25 discount on your next cleaning service',
    pointsCost: 1200,
    category: 'discount',
    icon: '💵',
    available: true,
  },
  {
    id: 'discount-50',
    title: '£50 Off Next Booking',
    description: 'Get £50 discount on your next cleaning service',
    pointsCost: 2000,
    category: 'discount',
    icon: '💸',
    available: true,
  },

  // Features
  {
    id: 'priority-boost',
    title: 'Priority Job Boost',
    description: 'Your job appears at the top of cleaner listings for 24 hours',
    pointsCost: 300,
    category: 'feature',
    icon: '⚡',
    available: true,
  },
  {
    id: 'favorite-cleaner',
    title: 'Guaranteed Favorite Cleaner',
    description: 'Book your favorite cleaner even if they\'re fully booked',
    pointsCost: 800,
    category: 'feature',
    icon: '⭐',
    available: true,
  },
  {
    id: 'instant-support',
    title: 'Instant Support Access',
    description: 'Skip the queue and get instant priority support for 30 days',
    pointsCost: 600,
    category: 'feature',
    icon: '🎯',
    available: true,
  },

  // Physical Rewards
  {
    id: 'cleaning-kit',
    title: 'Premium Cleaning Kit',
    description: 'Professional eco-friendly cleaning supplies delivered to your door',
    pointsCost: 1500,
    category: 'physical',
    icon: '🧹',
    available: true,
  },
  {
    id: 'amazon-voucher-25',
    title: '£25 Amazon Voucher',
    description: 'Redeem for a £25 Amazon gift card',
    pointsCost: 2500,
    category: 'physical',
    icon: '🎁',
    available: true,
  },

  // Bonuses
  {
    id: 'double-points',
    title: '2x Points Weekend',
    description: 'Earn double points on all bookings for one weekend',
    pointsCost: 1000,
    category: 'bonus',
    icon: '🔥',
    available: true,
  },
  {
    id: 'free-booking',
    title: 'Free 2-Hour Booking',
    description: 'Get a completely free 2-hour cleaning session',
    pointsCost: 3000,
    category: 'bonus',
    icon: '🎉',
    available: true,
  },
]

const EARNING_ACTIONS = [
  { action: 'Complete a booking', points: '50-200', icon: '✓' },
  { action: 'Refer a friend', points: '500', icon: '👥' },
  { action: 'Leave a review', points: '25', icon: '⭐' },
  { action: '5-star rating received', points: '50', icon: '🌟' },
  { action: 'Weekly streak (7 days)', points: '100', icon: '🔥' },
  { action: 'Monthly milestone (4 weeks)', points: '500', icon: '🏆' },
  { action: 'Profile completion', points: '100', icon: '📝' },
  { action: 'Verification badges', points: '200 each', icon: '✓' },
]

export default function RewardsPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [rewards, setRewards] = useState<UserRewards>({
    totalPoints: 0,
    lifetimePoints: 0,
    currentTier: 'Bronze',
    pointsToNextTier: 501,
    rewardsRedeemed: [],
    streakDays: 0,
    referralsCount: 0,
    milestones: [],
  })
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    fetchRewards()
  }, [userData, authLoading, router])

  const fetchRewards = async () => {
    if (!userData) return

    try {
      const docRef = doc(db, 'user_rewards', userData.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        const data = docSnap.data() as UserRewards
        setRewards(data)
      }
    } catch (error) {
      console.error('Error fetching rewards:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentTier = (): LoyaltyTier => {
    return LOYALTY_TIERS.find((tier) => tier.name === rewards.currentTier) || LOYALTY_TIERS[0]
  }

  const getNextTier = (): LoyaltyTier | null => {
    const currentIndex = LOYALTY_TIERS.findIndex((tier) => tier.name === rewards.currentTier)
    return currentIndex < LOYALTY_TIERS.length - 1 ? LOYALTY_TIERS[currentIndex + 1] : null
  }

  const getProgressToNextTier = (): number => {
    const nextTier = getNextTier()
    if (!nextTier) return 100

    const currentTier = getCurrentTier()
    const tierRange = nextTier.minPoints - currentTier.minPoints
    const progress = rewards.totalPoints - currentTier.minPoints

    return Math.min((progress / tierRange) * 100, 100)
  }

  const getFilteredRewards = () => {
    if (selectedCategory === 'all') return REWARDS_CATALOG

    return REWARDS_CATALOG.filter((reward) => reward.category === selectedCategory)
  }

  const handleRedeemReward = (reward: Reward) => {
    if (rewards.totalPoints < reward.pointsCost) {
      toast.error('Not enough points to redeem this reward')
      return
    }

    setSelectedReward(reward)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const currentTier = getCurrentTier()
  const nextTier = getNextTier()
  const progress = getProgressToNextTier()

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : userData?.role === 'admin' ? '/admin/dashboard' : '/cleaner/dashboard'}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Rewards
              </span>
            </Link>
            <Link
              href={userData?.role === 'client' ? '/client/dashboard' : userData?.role === 'admin' ? '/admin/dashboard' : '/cleaner/dashboard'}
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">🎁</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Rewards Program</h1>
          <p className="text-xl text-gray-600">Earn points, unlock benefits, redeem rewards</p>
        </div>

        {/* Points & Tier Card */}
        <div className={`bg-gradient-to-r ${currentTier.gradient} p-8 rounded-xl shadow-xl text-white mb-12`}>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-7xl mb-2">{currentTier.icon}</div>
              <div className="text-2xl font-bold mb-1">{currentTier.name} Tier</div>
              <div className="text-sm opacity-90">Current Status</div>
            </div>

            <div className="text-center">
              <div className="text-6xl font-bold mb-2">{rewards.totalPoints}</div>
              <div className="text-lg font-semibold mb-1">Total Points</div>
              <div className="text-sm opacity-90">{rewards.lifetimePoints} lifetime</div>
            </div>

            <div className="text-center">
              <div className="text-6xl font-bold mb-2">{rewards.streakDays}</div>
              <div className="text-lg font-semibold mb-1">Day Streak</div>
              <div className="text-sm opacity-90">🔥 Keep it going!</div>
            </div>
          </div>

          {/* Progress to Next Tier */}
          {nextTier && (
            <div className="mt-8 bg-white bg-opacity-20 rounded-lg p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Progress to {nextTier.name}</span>
                </div>
                <div className="text-sm font-bold">
                  {rewards.pointsToNextTier} points needed
                </div>
              </div>
              <div className="h-4 bg-white bg-opacity-30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-500"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-3xl mb-2">🎯</div>
            <div className="text-2xl font-bold text-gray-900">{rewards.rewardsRedeemed.length}</div>
            <div className="text-sm text-gray-600">Rewards Redeemed</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-3xl mb-2">👥</div>
            <div className="text-2xl font-bold text-gray-900">{rewards.referralsCount}</div>
            <div className="text-sm text-gray-600">Referrals Made</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-3xl mb-2">🏆</div>
            <div className="text-2xl font-bold text-gray-900">{rewards.milestones.length}</div>
            <div className="text-sm text-gray-600">Milestones Reached</div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-3xl mb-2">⚡</div>
            <div className="text-2xl font-bold text-teal-600">
              {currentTier.name === 'Bronze' ? '1x' : currentTier.name === 'Silver' ? '1.5x' : currentTier.name === 'Gold' ? '2x' : '2.5x'}
            </div>
            <div className="text-sm text-gray-600">Points Multiplier</div>
          </div>
        </div>

        {/* How to Earn Points */}
        <div className="bg-white rounded-lg shadow p-8 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">How to Earn Points</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {EARNING_ACTIONS.map((item, index) => (
              <div key={index} className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl">{item.icon}</div>
                <div>
                  <div className="font-semibold text-gray-900">{item.action}</div>
                  <div className="text-sm text-teal-600 font-bold">+{item.points} pts</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rewards Catalog */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Rewards Catalog</h2>

            {/* Category Filter */}
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedCategory('discount')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedCategory === 'discount'
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Discounts
              </button>
              <button
                onClick={() => setSelectedCategory('feature')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedCategory === 'feature'
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Features
              </button>
              <button
                onClick={() => setSelectedCategory('physical')}
                className={`px-4 py-2 rounded-lg font-semibold transition ${
                  selectedCategory === 'physical'
                    ? 'bg-primary text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Physical
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {getFilteredRewards().map((reward) => (
              <div
                key={reward.id}
                className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow"
              >
                <div className="text-5xl mb-4">{reward.icon}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{reward.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{reward.description}</p>

                <div className="flex items-center justify-between mb-4">
                  <div className="text-2xl font-bold text-teal-600">{reward.pointsCost}</div>
                  <div className="text-sm text-gray-500">points</div>
                </div>

                <button
                  onClick={() => handleRedeemReward(reward)}
                  disabled={rewards.totalPoints < reward.pointsCost}
                  className={`w-full py-3 rounded-lg font-semibold transition ${
                    rewards.totalPoints >= reward.pointsCost
                      ? 'bg-primary text-white hover:bg-primary-600'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {rewards.totalPoints >= reward.pointsCost ? 'Redeem' : 'Not Enough Points'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Tier Benefits */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Loyalty Tiers & Benefits</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {LOYALTY_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`bg-white rounded-lg shadow-lg overflow-hidden ${
                  tier.name === currentTier.name ? 'ring-4 ring-teal-500' : ''
                }`}
              >
                <div className={`h-2 bg-gradient-to-r ${tier.gradient}`}></div>
                <div className="p-6">
                  <div className="text-5xl mb-3 text-center">{tier.icon}</div>
                  <h3 className={`text-xl font-bold text-center mb-2 ${tier.color}`}>
                    {tier.name}
                  </h3>
                  <div className="text-center text-sm text-gray-600 mb-4">
                    {tier.minPoints}+ points
                  </div>

                  <ul className="space-y-2 text-sm">
                    {tier.benefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-teal-600 flex-shrink-0">✓</span>
                        <span className="text-gray-700">{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  {tier.name === currentTier.name && (
                    <div className="mt-4 text-center">
                      <span className="inline-block px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-xs font-bold">
                        CURRENT TIER
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Referral Program */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-8 rounded-lg border border-purple-200">
          <div className="flex items-center gap-4 mb-4">
            <div className="text-5xl">👥</div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Referral Program</h3>
              <p className="text-gray-600">Earn 500 points for each friend you refer!</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg mb-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-gray-100 px-4 py-3 rounded-lg font-mono text-gray-900">
                {userData?.referralCode || 'CLIRNAR2024'}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(userData?.referralCode || 'CLIRNAR2024')
                  toast.success('Referral code copied!')
                }}
                className="bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
              >
                Copy Code
              </button>
            </div>
          </div>

          <div className="text-sm text-gray-700">
            <p className="font-semibold mb-2">How it works:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Share your referral code with friends</li>
              <li>They sign up and complete their first booking</li>
              <li>You both get 500 bonus points!</li>
            </ol>
          </div>
        </div>
      </main>

      {/* Redeem Reward Modal */}
      {selectedReward && (
        <RedeemModal
          reward={selectedReward}
          userPoints={rewards.totalPoints}
          onClose={() => setSelectedReward(null)}
          onConfirm={() => {
            toast.success(`Successfully redeemed: ${selectedReward.title}!`)
            setSelectedReward(null)
            fetchRewards()
          }}
        />
      )}
    </div>
  )
}

interface RedeemModalProps {
  reward: Reward
  userPoints: number
  onClose: () => void
  onConfirm: () => void
}

function RedeemModal({ reward, userPoints, onClose, onConfirm }: RedeemModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-lg w-full p-8">
        <div className="text-center mb-6">
          <div className="text-7xl mb-4">{reward.icon}</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Confirm Redemption</h2>
          <p className="text-gray-600">{reward.title}</p>
        </div>

        <div className="bg-gray-50 p-6 rounded-lg mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-700">Current Points:</span>
            <span className="text-2xl font-bold text-gray-900">{userPoints}</span>
          </div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-700">Cost:</span>
            <span className="text-2xl font-bold text-red-600">-{reward.pointsCost}</span>
          </div>
          <div className="border-t pt-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-900">Remaining:</span>
              <span className="text-2xl font-bold text-teal-600">
                {userPoints - reward.pointsCost}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
          >
            Confirm Redemption
          </button>
        </div>
      </div>
    </div>
  )
}
