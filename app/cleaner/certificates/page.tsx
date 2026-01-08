'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/hooks/useAuth'
import { db } from '@/lib/firebase/config'
import { doc, getDoc } from 'firebase/firestore'
import Link from 'next/link'

interface Certificate {
  id: string
  name: string
  courseId: string
  earnedAt: Date
  certificateNumber: string
  level: 'beginner' | 'intermediate' | 'advanced'
  verified: boolean
}

interface CleanerCertifications {
  certificates: Certificate[]
  totalCertificates: number
  verifiedCertificates: number
}

const CERTIFICATE_TEMPLATES: Record<string, { icon: string; color: string; gradient: string }> = {
  beginner: {
    icon: '🌱',
    color: 'text-green-600',
    gradient: 'from-green-500 to-emerald-500',
  },
  intermediate: {
    icon: '📚',
    color: 'text-blue-600',
    gradient: 'from-blue-500 to-cyan-500',
  },
  advanced: {
    icon: '🚀',
    color: 'text-purple-600',
    gradient: 'from-purple-500 to-pink-500',
  },
}

export default function CertificatesPage() {
  const router = useRouter()
  const { userData, loading: authLoading } = useAuth()
  const [certifications, setCertifications] = useState<CleanerCertifications>({
    certificates: [],
    totalCertificates: 0,
    verifiedCertificates: 0,
  })
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null)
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

    fetchCertificates()
  }, [userData, authLoading, router])

  const fetchCertificates = async () => {
    if (!userData) return

    try {
      const docRef = doc(db, 'cleaner_certifications', userData.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        const data = docSnap.data()
        const certificates = (data.certificates || []).map((cert: any) => ({
          ...cert,
          earnedAt: cert.earnedAt?.toDate() || new Date(),
        }))

        setCertifications({
          certificates,
          totalCertificates: certificates.length,
          verifiedCertificates: certificates.filter((c: Certificate) => c.verified).length,
        })
      }
    } catch (error) {
      console.error('Error fetching certificates:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadCertificate = (certificate: Certificate) => {
    // In production, this would generate a PDF
    alert(`Certificate download feature coming soon!\n\nCertificate: ${certificate.name}\nNumber: ${certificate.certificateNumber}`)
  }

  const handleShareCertificate = (certificate: Certificate) => {
    // In production, this would use Web Share API or generate a shareable link
    const shareText = `I earned the "${certificate.name}" certificate from Clirnar! Certificate #${certificate.certificateNumber}`

    if (navigator.share) {
      navigator.share({
        title: certificate.name,
        text: shareText,
      })
    } else {
      navigator.clipboard.writeText(shareText)
      alert('Certificate details copied to clipboard!')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const beginnerCerts = certifications.certificates.filter((c) => c.level === 'beginner')
  const intermediateCerts = certifications.certificates.filter((c) => c.level === 'intermediate')
  const advancedCerts = certifications.certificates.filter((c) => c.level === 'advanced')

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
                Certificates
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
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">My Certificates</h1>
          <p className="text-xl text-gray-600">
            Your professional achievements and certifications
          </p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Total Certificates</div>
            <div className="text-4xl font-bold text-teal-600">
              {certifications.totalCertificates}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Verified</div>
            <div className="text-4xl font-bold text-green-600">
              {certifications.verifiedCertificates}
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Latest Achievement</div>
            <div className="text-lg font-bold text-gray-900">
              {certifications.certificates.length > 0
                ? certifications.certificates[certifications.certificates.length - 1].name
                : 'None yet'}
            </div>
          </div>
        </div>

        {certifications.certificates.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-6xl mb-4">📜</p>
            <p className="text-2xl font-bold text-gray-900 mb-4">No certificates yet</p>
            <p className="text-gray-600 mb-8">
              Complete training courses to earn professional certificates
            </p>
            <Link
              href="/cleaner/training"
              className="inline-block bg-primary text-white px-8 py-4 rounded-lg font-semibold hover:bg-primary-600 transition text-lg"
            >
              Start Training
            </Link>
          </div>
        ) : (
          <>
            {/* Beginner Certificates */}
            {beginnerCerts.length > 0 && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">🌱 Beginner Certifications</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {beginnerCerts.map((cert) => (
                    <CertificateCard
                      key={cert.id}
                      certificate={cert}
                      onView={() => setSelectedCertificate(cert)}
                      onDownload={() => handleDownloadCertificate(cert)}
                      onShare={() => handleShareCertificate(cert)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Intermediate Certificates */}
            {intermediateCerts.length > 0 && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">📚 Intermediate Certifications</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {intermediateCerts.map((cert) => (
                    <CertificateCard
                      key={cert.id}
                      certificate={cert}
                      onView={() => setSelectedCertificate(cert)}
                      onDownload={() => handleDownloadCertificate(cert)}
                      onShare={() => handleShareCertificate(cert)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Advanced Certificates */}
            {advancedCerts.length > 0 && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">🚀 Advanced Certifications</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {advancedCerts.map((cert) => (
                    <CertificateCard
                      key={cert.id}
                      certificate={cert}
                      onView={() => setSelectedCertificate(cert)}
                      onDownload={() => handleDownloadCertificate(cert)}
                      onShare={() => handleShareCertificate(cert)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Info Box */}
        <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-lg border border-teal-200">
          <h3 className="font-semibold text-teal-900 mb-4">Certificate Benefits</h3>
          <ul className="grid md:grid-cols-2 gap-3 text-sm text-teal-800">
            <li>✓ Showcase your expertise to clients</li>
            <li>✓ Stand out from other cleaners</li>
            <li>✓ Qualify for premium jobs</li>
            <li>✓ Upgrade your cleaner level</li>
            <li>✓ Build professional credibility</li>
            <li>✓ Share on social media</li>
          </ul>
        </div>
      </main>

      {/* Certificate Detail Modal */}
      {selectedCertificate && (
        <CertificateDetailModal
          certificate={selectedCertificate}
          cleanerName={userData?.fullName || 'Cleaner'}
          onClose={() => setSelectedCertificate(null)}
          onDownload={() => handleDownloadCertificate(selectedCertificate)}
          onShare={() => handleShareCertificate(selectedCertificate)}
        />
      )}
    </div>
  )
}

interface CertificateCardProps {
  certificate: Certificate
  onView: () => void
  onDownload: () => void
  onShare: () => void
}

function CertificateCard({ certificate, onView, onDownload, onShare }: CertificateCardProps) {
  const template = CERTIFICATE_TEMPLATES[certificate.level]

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      <div className={`h-2 bg-gradient-to-r ${template.gradient}`}></div>

      <div className="p-6">
        <div className="text-center mb-4">
          <div className="text-5xl mb-3">{template.icon}</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">{certificate.name}</h3>
          <div className="text-sm text-gray-500">
            Certificate #{certificate.certificateNumber}
          </div>
        </div>

        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Earned</span>
            <span className="font-semibold text-gray-900">
              {certificate.earnedAt.toLocaleDateString()}
            </span>
          </div>
        </div>

        {certificate.verified && (
          <div className="mb-4 flex items-center justify-center gap-2 text-green-600">
            <span className="text-xl">✓</span>
            <span className="text-sm font-semibold">Verified Certificate</span>
          </div>
        )}

        <div className="space-y-2">
          <button
            onClick={onView}
            className="w-full bg-primary text-white py-2 rounded-lg font-semibold hover:bg-primary-600 transition"
          >
            View Certificate
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onDownload}
              className="bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition text-sm"
            >
              Download
            </button>
            <button
              onClick={onShare}
              className="bg-gray-100 text-gray-700 py-2 rounded-lg font-semibold hover:bg-gray-200 transition text-sm"
            >
              Share
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface CertificateDetailModalProps {
  certificate: Certificate
  cleanerName: string
  onClose: () => void
  onDownload: () => void
  onShare: () => void
}

function CertificateDetailModal({
  certificate,
  cleanerName,
  onClose,
  onDownload,
  onShare,
}: CertificateDetailModalProps) {
  const template = CERTIFICATE_TEMPLATES[certificate.level]

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-4xl w-full">
        <div className="p-8">
          {/* Close Button */}
          <div className="flex justify-end mb-4">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-3xl leading-none"
            >
              ×
            </button>
          </div>

          {/* Certificate Design */}
          <div className="border-8 border-double border-teal-600 p-12 bg-gradient-to-br from-white to-teal-50">
            <div className="text-center">
              <div className="text-7xl mb-6">{template.icon}</div>

              <h1 className="text-4xl font-bold text-gray-900 mb-2 font-serif">
                Certificate of Completion
              </h1>

              <div className="w-32 h-1 bg-gradient-to-r from-teal-500 to-cyan-500 mx-auto mb-8"></div>

              <p className="text-lg text-gray-700 mb-4">This certifies that</p>

              <p className="text-3xl font-bold text-teal-700 mb-6">{cleanerName}</p>

              <p className="text-lg text-gray-700 mb-4">has successfully completed</p>

              <p className="text-2xl font-bold text-gray-900 mb-8">{certificate.name}</p>

              <div className="grid grid-cols-2 gap-8 mb-8 max-w-2xl mx-auto">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Certificate Number</p>
                  <p className="font-mono font-bold text-gray-900">
                    {certificate.certificateNumber}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Date of Completion</p>
                  <p className="font-bold text-gray-900">
                    {certificate.earnedAt.toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {certificate.verified && (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 border-2 border-green-600 rounded-full">
                  <span className="text-green-600 text-xl">✓</span>
                  <span className="font-semibold text-green-700">Verified Certificate</span>
                </div>
              )}

              <div className="mt-8 pt-8 border-t-2 border-teal-200">
                <div className="flex items-center justify-center gap-12">
                  <div>
                    <div className="w-48 border-t-2 border-gray-400 mb-2"></div>
                    <p className="text-sm text-gray-600">Clirnar Training Authority</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={onDownload}
              className="flex-1 bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
            >
              <span>📥</span>
              Download PDF
            </button>
            <button
              onClick={onShare}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
            >
              <span>🔗</span>
              Share
            </button>
            <button
              onClick={onClose}
              className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
