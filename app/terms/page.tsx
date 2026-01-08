'use client'

import Link from 'next/link'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white border-b border-teal-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20 items-center">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-7 h-7 text-white">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                </svg>
              </div>
              <span className="text-2xl font-bold font-display bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Clirnar</span>
            </Link>
            <Link href="/" className="text-gray-600 hover:text-teal-600 font-semibold transition-colors">
              ← Back to Home
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold font-display text-gray-900 mb-4">Terms of Service</h1>
          <p className="text-gray-600">Last updated: December 31, 2024</p>
        </div>

        <div className="prose prose-lg max-w-none">
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              By accessing and using Clirnar ("the Platform"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms of Service, please do not use the Platform.
            </p>
            <p className="text-gray-700 leading-relaxed">
              Clirnar is a marketplace platform that connects clients who need cleaning services with independent cleaners. We are not an employment agency and do not employ cleaners directly.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. User Accounts</h2>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">2.1 Registration</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              You must register for an account to use certain features of the Platform. You agree to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Provide accurate, current, and complete information</li>
              <li>Maintain and promptly update your account information</li>
              <li>Maintain the security of your password</li>
              <li>Accept all responsibility for activity that occurs under your account</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
            </ul>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">2.2 Account Types</h3>
            <p className="text-gray-700 leading-relaxed">
              <strong>Client Accounts:</strong> For users seeking cleaning services<br/>
              <strong>Cleaner Accounts:</strong> For independent cleaning professionals offering services
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Platform Services</h2>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">3.1 For Clients</h3>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Post cleaning job requests</li>
              <li>Review and accept cleaner applications</li>
              <li>Make secure payments through our escrow system</li>
              <li>Rate and review cleaners after job completion</li>
            </ul>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">3.2 For Cleaners</h3>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Browse and accept cleaning jobs</li>
              <li>Receive payments for completed work (85% of job price, 15% platform fee)</li>
              <li>Build your profile and reputation</li>
              <li>Communicate with clients through the platform</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Payments and Fees</h2>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">4.1 Payment Processing</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              All payments are processed securely through Stripe. Client payments are held in escrow until job completion is confirmed.
            </p>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">4.2 Platform Fees</h3>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li><strong>Clients:</strong> No additional fees beyond the agreed job price</li>
              <li><strong>Cleaners:</strong> 15% platform fee deducted from each job payment</li>
            </ul>
            <h3 className="text-xl font-semibold text-gray-900 mb-3">4.3 Refunds and Cancellations</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Cancellation policies:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2">
              <li>Cancellations before cleaner acceptance: Full refund</li>
              <li>Cancellations after acceptance but 24+ hours before scheduled time: 90% refund</li>
              <li>Cancellations within 24 hours of scheduled time: 50% refund</li>
              <li>No-shows or same-day cancellations: No refund</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">5. User Conduct</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              You agree not to:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2">
              <li>Use the Platform for any illegal purpose</li>
              <li>Violate any laws in your jurisdiction</li>
              <li>Harass, abuse, or harm another person</li>
              <li>Provide false or misleading information</li>
              <li>Circumvent the Platform to avoid fees</li>
              <li>Use automated systems to access the Platform</li>
              <li>Attempt to gain unauthorized access to the Platform</li>
              <li>Share your account credentials with others</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Background Checks and Verification</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              While we encourage cleaners to complete verification and background checks, Clirnar is not responsible for verifying the accuracy of information provided by users. Clients should exercise their own judgment when selecting cleaners.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Liability and Insurance</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Clirnar acts as a marketplace platform only. We are not liable for:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2 mb-4">
              <li>Quality of cleaning services provided</li>
              <li>Damages or losses incurred during service provision</li>
              <li>Disputes between clients and cleaners</li>
              <li>Actions or omissions of cleaners or clients</li>
            </ul>
            <p className="text-gray-700 leading-relaxed">
              Cleaners are independent contractors and should maintain their own liability insurance.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Dispute Resolution</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              In case of disputes:
            </p>
            <ol className="list-decimal pl-6 text-gray-700 space-y-2 mb-4">
              <li>Users should first attempt to resolve disputes directly</li>
              <li>Disputes can be submitted through our platform for mediation</li>
              <li>We will review evidence from both parties</li>
              <li>Our decision on payment releases and refunds is final</li>
            </ol>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Intellectual Property</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              All content on the Platform, including text, graphics, logos, and software, is the property of Clirnar and is protected by intellectual property laws.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Termination</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              We reserve the right to suspend or terminate your account at any time for:
            </p>
            <ul className="list-disc pl-6 text-gray-700 space-y-2">
              <li>Violation of these Terms of Service</li>
              <li>Fraudulent activity</li>
              <li>Abusive behavior</li>
              <li>Non-payment of fees</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Changes to Terms</h2>
            <p className="text-gray-700 leading-relaxed">
              We may update these Terms of Service from time to time. We will notify users of significant changes via email or platform notification. Continued use of the Platform after changes constitutes acceptance of the new terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">12. Governing Law</h2>
            <p className="text-gray-700 leading-relaxed">
              These Terms shall be governed by and construed in accordance with the laws of England and Wales, without regard to its conflict of law provisions.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">13. Contact Information</h2>
            <p className="text-gray-700 leading-relaxed">
              For questions about these Terms of Service, please contact us at:<br/>
              <strong>Email:</strong> legal@clirnar.com<br/>
              <strong>Address:</strong> Clirnar Ltd, United Kingdom
            </p>
          </section>

          <div className="bg-teal-50 border border-teal-200 rounded-lg p-6 mt-12">
            <p className="text-gray-700 leading-relaxed">
              By clicking "I Accept" or by accessing or using the Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
            </p>
          </div>
        </div>

        <div className="mt-12 text-center">
          <Link href="/" className="inline-block bg-gradient-to-r from-teal-600 to-cyan-600 text-white px-8 py-3 rounded-xl font-bold hover:shadow-lg transition-all">
            Back to Home
          </Link>
        </div>
      </main>
    </div>
  )
}
