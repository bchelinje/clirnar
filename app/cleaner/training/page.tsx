'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { collection, query, where, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Course {
  id: string
  title: string
  description: string
  level: 'beginner' | 'intermediate' | 'advanced'
  duration: number
  modules: Module[]
  requiredFor?: 'silver' | 'gold'
  certificateEarned?: string
  completed?: boolean
  progress?: number
}

interface Module {
  id: string
  title: string
  type: 'video' | 'quiz' | 'reading'
  duration: number
  videoUrl?: string
  completed?: boolean
}

interface CleanerProgress {
  coursesCompleted: string[]
  certificatesEarned: string[]
  totalHours: number
  currentLevel: 'bronze' | 'silver' | 'gold'
}

const COURSES: Course[] = [
  {
    id: 'basics-101',
    title: 'Cleaning Basics 101',
    description: 'Master the fundamentals of professional cleaning',
    level: 'beginner',
    duration: 120,
    modules: [
      { id: 'm1', title: 'Introduction to Professional Cleaning', type: 'video', duration: 15 },
      { id: 'm2', title: 'Essential Cleaning Tools & Equipment', type: 'video', duration: 20 },
      { id: 'm3', title: 'Safe Chemical Handling', type: 'video', duration: 25 },
      { id: 'm4', title: 'Room-by-Room Cleaning Guide', type: 'video', duration: 30 },
      { id: 'm5', title: 'Time Management Tips', type: 'reading', duration: 15 },
      { id: 'm6', title: 'Final Quiz', type: 'quiz', duration: 15 },
    ],
    certificateEarned: 'Certified Professional Cleaner',
  },
  {
    id: 'customer-service',
    title: 'Customer Service Excellence',
    description: 'Deliver outstanding service and build client relationships',
    level: 'beginner',
    duration: 90,
    modules: [
      { id: 'm1', title: 'First Impressions Matter', type: 'video', duration: 15 },
      { id: 'm2', title: 'Communication Best Practices', type: 'video', duration: 20 },
      { id: 'm3', title: 'Handling Difficult Situations', type: 'video', duration: 20 },
      { id: 'm4', title: 'Going Above & Beyond', type: 'reading', duration: 20 },
      { id: 'm5', title: 'Customer Service Quiz', type: 'quiz', duration: 15 },
    ],
    certificateEarned: 'Customer Service Specialist',
  },
  {
    id: 'deep-cleaning',
    title: 'Deep Cleaning Mastery',
    description: 'Advanced techniques for thorough deep cleaning',
    level: 'intermediate',
    duration: 180,
    requiredFor: 'silver',
    modules: [
      { id: 'm1', title: 'Deep Clean vs. Regular Clean', type: 'video', duration: 20 },
      { id: 'm2', title: 'Kitchen Deep Cleaning', type: 'video', duration: 30 },
      { id: 'm3', title: 'Bathroom Sanitization', type: 'video', duration: 30 },
      { id: 'm4', title: 'Carpet & Upholstery Care', type: 'video', duration: 35 },
      { id: 'm5', title: 'Window & Glass Cleaning', type: 'video', duration: 25 },
      { id: 'm6', title: 'Deep Cleaning Checklist', type: 'reading', duration: 20 },
      { id: 'm7', title: 'Final Assessment', type: 'quiz', duration: 20 },
    ],
    certificateEarned: 'Deep Cleaning Specialist',
  },
  {
    id: 'eco-friendly',
    title: 'Eco-Friendly Cleaning',
    description: 'Green cleaning methods and sustainable practices',
    level: 'intermediate',
    duration: 90,
    modules: [
      { id: 'm1', title: 'Why Go Green?', type: 'video', duration: 15 },
      { id: 'm2', title: 'Natural Cleaning Solutions', type: 'video', duration: 20 },
      { id: 'm3', title: 'Eco-Friendly Product Guide', type: 'reading', duration: 25 },
      { id: 'm4', title: 'Waste Reduction Strategies', type: 'video', duration: 20 },
      { id: 'm5', title: 'Green Cleaning Quiz', type: 'quiz', duration: 10 },
    ],
    certificateEarned: 'Eco-Cleaning Expert',
  },
  {
    id: 'commercial-cleaning',
    title: 'Commercial Cleaning Professional',
    description: 'Master office and commercial space cleaning',
    level: 'advanced',
    duration: 240,
    requiredFor: 'gold',
    modules: [
      { id: 'm1', title: 'Commercial vs. Residential', type: 'video', duration: 20 },
      { id: 'm2', title: 'Office Space Standards', type: 'video', duration: 30 },
      { id: 'm3', title: 'Industrial Equipment Training', type: 'video', duration: 40 },
      { id: 'm4', title: 'Healthcare Facility Cleaning', type: 'video', duration: 35 },
      { id: 'm5', title: 'Safety & Compliance', type: 'video', duration: 35 },
      { id: 'm6', title: 'Quality Control Systems', type: 'reading', duration: 30 },
      { id: 'm7', title: 'Commercial Cleaning Certification', type: 'quiz', duration: 30 },
      { id: 'm8', title: 'Practical Assessment', type: 'quiz', duration: 20 },
    ],
    certificateEarned: 'Commercial Cleaning Professional',
  },
  {
    id: 'team-leadership',
    title: 'Cleaning Team Leadership',
    description: 'Lead and manage cleaning teams effectively',
    level: 'advanced',
    duration: 150,
    requiredFor: 'gold',
    modules: [
      { id: 'm1', title: 'Leadership Fundamentals', type: 'video', duration: 25 },
      { id: 'm2', title: 'Team Training & Development', type: 'video', duration: 30 },
      { id: 'm3', title: 'Scheduling & Resource Management', type: 'video', duration: 25 },
      { id: 'm4', title: 'Quality Assurance', type: 'video', duration: 25 },
      { id: 'm5', title: 'Conflict Resolution', type: 'reading', duration: 25 },
      { id: 'm6', title: 'Leadership Assessment', type: 'quiz', duration: 20 },
    ],
    certificateEarned: 'Team Leader Certification',
  },
]

export default function TrainingPortal() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [progress, setProgress] = useState<CleanerProgress>({
    coursesCompleted: [],
    certificatesEarned: [],
    totalHours: 0,
    currentLevel: 'bronze',
  })
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !userData) {
      router.push('/auth/login')
      return
    }

    if (userData && userData.role !== 'cleaner') {
      router.push('/')
      return
    }

    fetchProgress()
  }, [userData, authLoading, router])

  const fetchProgress = async () => {
    if (!userData) return

    try {
      const docRef = doc(db, 'cleaner_training', userData.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        setProgress(docSnap.data() as CleanerProgress)
      }
    } catch (error) {
      console.error('Error fetching progress:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCoursesWithProgress = () => {
    return COURSES.map((course) => ({
      ...course,
      completed: progress.coursesCompleted.includes(course.id),
      progress: progress.coursesCompleted.includes(course.id) ? 100 : 0,
    }))
  }

  const getLevelRequirements = (targetLevel: 'silver' | 'gold') => {
    const requiredCourses = COURSES.filter((c) => c.requiredFor === targetLevel)
    const completedRequired = requiredCourses.filter((c) =>
      progress.coursesCompleted.includes(c.id)
    ).length

    return {
      total: requiredCourses.length,
      completed: completedRequired,
      percentage: (completedRequired / requiredCourses.length) * 100,
    }
  }

  const handleStartCourse = (course: Course) => {
    setSelectedCourse(course)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const coursesWithProgress = getCoursesWithProgress()
  const beginnerCourses = coursesWithProgress.filter((c) => c.level === 'beginner')
  const intermediateCourses = coursesWithProgress.filter((c) => c.level === 'intermediate')
  const advancedCourses = coursesWithProgress.filter((c) => c.level === 'advanced')

  const silverReq = getLevelRequirements('silver')
  const goldReq = getLevelRequirements('gold')

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white/80 backdrop-blur-md border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link
              href="/cleaner/dashboard"
              className="flex items-center gap-3 hover:opacity-80 transition-opacity cursor-pointer"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Training
              </span>
            </Link>
            <Link
              href="/cleaner/dashboard"
              className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              ← Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">🎓</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Cleaner Training Portal</h1>
          <p className="text-xl text-gray-600">
            Advance your career with professional certifications
          </p>
        </div>

        {/* Progress Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Courses Completed</div>
            <div className="text-3xl font-bold text-teal-600">
              {progress.coursesCompleted.length}/{COURSES.length}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Certificates Earned</div>
            <div className="text-3xl font-bold text-purple-600">
              {progress.certificatesEarned.length}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Training Hours</div>
            <div className="text-3xl font-bold text-blue-600">
              {Math.round(progress.totalHours)}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Current Level</div>
            <div className="text-3xl font-bold text-yellow-600 uppercase">
              {progress.currentLevel}
            </div>
          </div>
        </div>

        {/* Level Upgrade Progress */}
        {progress.currentLevel !== 'gold' && (
          <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200 mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Level Upgrade Progress</h2>

            {progress.currentLevel === 'bronze' && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">🥈</div>
                    <div>
                      <div className="font-semibold text-gray-900">Upgrade to Silver</div>
                      <div className="text-sm text-gray-600">
                        Complete {silverReq.total - silverReq.completed} more required course
                        {silverReq.total - silverReq.completed !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-teal-600">
                      {silverReq.completed}/{silverReq.total}
                    </div>
                  </div>
                </div>
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
                    style={{ width: `${silverReq.percentage}%` }}
                  ></div>
                </div>
              </div>
            )}

            {(progress.currentLevel === 'bronze' || progress.currentLevel === 'silver') && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">🥇</div>
                    <div>
                      <div className="font-semibold text-gray-900">Upgrade to Gold</div>
                      <div className="text-sm text-gray-600">
                        Complete {goldReq.total - goldReq.completed} more required course
                        {goldReq.total - goldReq.completed !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-yellow-600">
                      {goldReq.completed}/{goldReq.total}
                    </div>
                  </div>
                </div>
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-yellow-400 to-yellow-600 transition-all duration-500"
                    style={{ width: `${goldReq.percentage}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Beginner Courses */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">🌱 Beginner Courses</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {beginnerCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onStart={() => handleStartCourse(course)}
              />
            ))}
          </div>
        </div>

        {/* Intermediate Courses */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">📚 Intermediate Courses</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {intermediateCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onStart={() => handleStartCourse(course)}
              />
            ))}
          </div>
        </div>

        {/* Advanced Courses */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">🚀 Advanced Courses</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {advancedCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onStart={() => handleStartCourse(course)}
              />
            ))}
          </div>
        </div>

        {/* Benefits */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-4">Training Benefits</h3>
          <ul className="grid md:grid-cols-2 gap-3 text-sm text-blue-800">
            <li>✓ Earn professional certifications</li>
            <li>✓ Upgrade your cleaner level</li>
            <li>✓ Access higher-paying jobs</li>
            <li>✓ Build client trust</li>
            <li>✓ Learn industry best practices</li>
            <li>✓ Stand out from competition</li>
          </ul>
        </div>
      </main>

      {/* Course Modal */}
      {selectedCourse && (
        <CourseModal course={selectedCourse} onClose={() => setSelectedCourse(null)} />
      )}
    </div>
  )
}

interface CourseCardProps {
  course: Course
  onStart: () => void
}

function CourseCard({ course, onStart }: CourseCardProps) {
  const getLevelColor = () => {
    switch (course.level) {
      case 'beginner':
        return 'from-green-500 to-emerald-500'
      case 'intermediate':
        return 'from-blue-500 to-cyan-500'
      case 'advanced':
        return 'from-purple-500 to-pink-500'
    }
  }

  const getLevelBadgeColor = () => {
    switch (course.level) {
      case 'beginner':
        return 'bg-green-100 text-green-800'
      case 'intermediate':
        return 'bg-blue-100 text-blue-800'
      case 'advanced':
        return 'bg-purple-100 text-purple-800'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      <div className={`h-2 bg-gradient-to-r ${getLevelColor()}`}></div>

      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900">{course.title}</h3>
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getLevelBadgeColor()}`}>
            {course.level}
          </span>
        </div>

        <p className="text-gray-600 mb-4">{course.description}</p>

        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
          <div className="flex items-center gap-1">
            <span>📺</span>
            <span>{course.modules.length} modules</span>
          </div>
          <div className="flex items-center gap-1">
            <span>⏱️</span>
            <span>{course.duration} mins</span>
          </div>
        </div>

        {course.requiredFor && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="text-sm font-semibold text-yellow-800">
              Required for {course.requiredFor.toUpperCase()} level
            </div>
          </div>
        )}

        {course.certificateEarned && (
          <div className="mb-4 flex items-center gap-2 text-sm text-teal-700">
            <span>🏆</span>
            <span className="font-medium">{course.certificateEarned}</span>
          </div>
        )}

        {course.completed ? (
          <div className="flex items-center justify-center gap-2 py-3 bg-green-50 text-green-700 rounded-lg font-semibold">
            <span>✓</span>
            <span>Completed</span>
          </div>
        ) : (
          <button
            onClick={onStart}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition"
          >
            Start Course
          </button>
        )}
      </div>
    </div>
  )
}

interface CourseModalProps {
  course: Course
  onClose: () => void
}

function CourseModal({ course, onClose }: CourseModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{course.title}</h2>
              <p className="text-gray-600">{course.description}</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Total Duration</div>
              <div className="text-2xl font-bold text-gray-900">{course.duration} minutes</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Modules</div>
              <div className="text-2xl font-bold text-gray-900">{course.modules.length}</div>
            </div>
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-4">Course Modules</h3>
          <div className="space-y-3 mb-8">
            {course.modules.map((module, index) => (
              <div
                key={module.id}
                className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <div className="flex-shrink-0 w-8 h-8 bg-teal-600 text-white rounded-full flex items-center justify-center font-bold">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{module.title}</div>
                  <div className="text-sm text-gray-600">
                    {module.type === 'video' ? '📺 Video' : module.type === 'quiz' ? '📝 Quiz' : '📖 Reading'} • {module.duration} min
                  </div>
                </div>
                {module.completed && (
                  <div className="flex-shrink-0 text-green-600">
                    <span className="text-xl">✓</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {course.certificateEarned && (
            <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200 mb-6">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">🏆</span>
                <div>
                  <div className="font-semibold text-gray-900">Certificate Earned</div>
                  <div className="text-teal-700 font-bold">{course.certificateEarned}</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
            >
              Close
            </button>
            <button className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition">
              {course.completed ? 'Review Course' : 'Start Learning'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
