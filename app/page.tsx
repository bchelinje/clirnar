'use client'

import Link from 'next/link'

export default function Home() {
  const stats = [
    { label: 'Active Cleaners', value: '500+', icon: '👥' },
    { label: 'Jobs Completed', value: '10,000+', icon: '✅' },
    { label: 'Happy Clients', value: '5,000+', icon: '😊' },
    { label: 'Cities Covered', value: '50+', icon: '🏙️' },
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Clirnar</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/auth/login" className="text-gray-600 hover:text-teal-600 font-semibold transition-colors">
                Login
              </Link>
              <Link href="/auth/register" className="bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-6 py-2.5 rounded-xl font-bold hover:shadow-lg transition-all">
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-teal-50 via-cyan-50 to-blue-50 py-24">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-200/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-200/30 rounded-full blur-3xl"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full border border-teal-200 mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5 text-teal-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
              </svg>
              <span className="text-sm font-semibold text-teal-700">Your Trusted Cleaning Marketplace</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold font-display text-gray-900 mb-6">
              Find Your Perfect
              <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent"> Cleaner</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-12 leading-relaxed">
              Connect with trusted, verified cleaners in your area or find flexible cleaning jobs. Safe payments, instant bookings.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/auth/register?role=client"
                className="group bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-8 py-4 rounded-xl text-lg font-bold hover:shadow-2xl hover:scale-105 transition-all inline-flex items-center justify-center gap-2"
              >
                <span>I Need a Cleaner</span>
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/auth/register?role=cleaner"
                className="group bg-white text-teal-600 px-8 py-4 rounded-xl text-lg font-bold hover:bg-gray-50 transition-all border-2 border-teal-600 inline-flex items-center justify-center gap-2"
              >
                <span>I'm a Cleaner</span>
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <p className="mt-8 text-gray-500">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-teal-600 font-bold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center group hover:scale-105 transition-transform">
                <div className="text-5xl mb-3">{stat.icon}</div>
                <div className="text-4xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">{stat.value}</div>
                <div className="text-gray-600 mt-2 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="py-24 bg-gradient-to-br from-gray-50 to-teal-50/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold font-display text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">Simple steps to get started</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center group">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white text-3xl font-bold shadow-lg group-hover:scale-110 transition-transform">
                1
              </div>
              <h3 className="text-2xl font-bold font-display text-gray-900 mb-3">Post Your Job</h3>
              <p className="text-gray-600 text-lg">
                Describe your cleaning needs, location, and preferred time
              </p>
            </div>

            <div className="text-center group">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white text-3xl font-bold shadow-lg group-hover:scale-110 transition-transform">
                2
              </div>
              <h3 className="text-2xl font-bold font-display text-gray-900 mb-3">Get Matched</h3>
              <p className="text-gray-600 text-lg">
                Nearby verified cleaners will see your job and accept it
              </p>
            </div>

            <div className="text-center group">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center mx-auto mb-6 text-white text-3xl font-bold shadow-lg group-hover:scale-110 transition-transform">
                3
              </div>
              <h3 className="text-2xl font-bold font-display text-gray-900 mb-3">Pay Securely</h3>
              <p className="text-gray-600 text-lg">
                Safe escrow payment released after job completion
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold font-display text-gray-900 mb-4">Why Choose Clirnar?</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl border border-teal-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">🏠</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">All Types of Cleaning</h3>
              <p className="text-gray-600">
                Home, office, deep clean, move in/out, and more
              </p>
            </div>

            <div className="p-8 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-green-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">⚡</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">Instant or Scheduled</h3>
              <p className="text-gray-600">
                Need a cleaner ASAP or plan ahead for later
              </p>
            </div>

            <div className="p-8 bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl border border-purple-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">🔒</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">Secure Payments</h3>
              <p className="text-gray-600">
                Money held in escrow until job is completed
              </p>
            </div>

            <div className="p-8 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-2xl border border-amber-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">✅</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">Verified Cleaners</h3>
              <p className="text-gray-600">
                All cleaners are background checked and rated
              </p>
            </div>

            <div className="p-8 bg-gradient-to-br from-pink-50 to-rose-50 rounded-2xl border border-pink-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">⭐</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">Ratings & Reviews</h3>
              <p className="text-gray-600">
                See ratings from real customers before booking
              </p>
            </div>

            <div className="p-8 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl border border-teal-100 hover:shadow-xl transition-all group">
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform inline-block">💷</div>
              <h3 className="text-xl font-bold font-display text-gray-900 mb-3">Fair Pricing</h3>
              <p className="text-gray-600">
                Transparent pricing with no hidden fees
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24 bg-gradient-to-br from-teal-600 to-cyan-700 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-400/20 rounded-full blur-3xl"></div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold font-display text-white mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-xl md:text-2xl text-teal-100 mb-12">
            Join thousands of happy clients and cleaners on Clirnar
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/auth/register?role=client"
              className="bg-white text-teal-600 px-8 py-4 rounded-xl text-lg font-bold hover:bg-gray-100 transition-all shadow-lg hover:shadow-2xl"
            >
              Post a Job
            </Link>
            <Link
              href="/auth/register?role=cleaner"
              className="bg-teal-700 text-white px-8 py-4 rounded-xl text-lg font-bold hover:bg-teal-800 transition-all border-2 border-white/20 hover:shadow-2xl"
            >
              Become a Cleaner
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-5 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-xl flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6 text-white">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                  </svg>
                </div>
                <span className="text-2xl font-bold font-display">Clirnar</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                Your trusted marketplace for cleaning services
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">For Clients</h3>
              <ul className="space-y-3 text-gray-400">
                <li><Link href="/auth/register?role=client" className="hover:text-teal-400 transition-colors">Post a Job</Link></li>
                <li><Link href="/auth/login" className="hover:text-teal-400 transition-colors">Find Cleaners</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">For Cleaners</h3>
              <ul className="space-y-3 text-gray-400">
                <li><Link href="/auth/register?role=cleaner" className="hover:text-teal-400 transition-colors">Sign Up</Link></li>
                <li><Link href="/auth/login" className="hover:text-teal-400 transition-colors">Find Jobs</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">Company</h3>
              <ul className="space-y-3 text-gray-400">
                <li><Link href="/about" className="hover:text-teal-400 transition-colors">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-teal-400 transition-colors">Contact</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg mb-4">Legal</h3>
              <ul className="space-y-3 text-gray-400">
                <li><Link href="/terms" className="hover:text-teal-400 transition-colors">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-teal-400 transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Clirnar. All rights reserved. | <Link href="/terms" className="hover:text-teal-400">Terms</Link> | <Link href="/privacy" className="hover:text-teal-400">Privacy</Link></p>
          </div>
        </div>
      </footer>
    </div>
  )
}
