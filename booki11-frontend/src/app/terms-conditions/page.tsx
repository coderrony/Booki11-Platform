import { Metadata } from 'next';
import { FileText, CheckCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions - Legal Agreement',
  description: 'Read Booki11\'s terms and conditions. Understand our platform rules, user responsibilities, betting policies, and legal agreements.',
  keywords: [
    'terms and conditions',
    'betting terms',
    'user agreement',
    'legal terms',
    'booki11 terms',
  ],
  alternates: {
    canonical: 'https://booki11.com/terms-conditions',
  },
  openGraph: {
    title: 'Terms & Conditions | Booki11',
    description: 'Complete terms and conditions for using Booki11 P2P cricket betting platform.',
    url: 'https://booki11.com/terms-conditions',
    siteName: 'Booki11',
    type: 'website',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Terms & Conditions',
      },
    ],
  },
};

export default function TermsConditionsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <FileText className="w-16 h-16 text-blue-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Terms & Conditions
          </h1>
          <p className="text-gray-400">Last Updated: November 2025</p>
        </div>

        {/* Content */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 space-y-8">
          
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-emerald-400" />
              1. Acceptance of Terms
            </h2>
            <div className="text-gray-300 space-y-3">
              <p>
                By accessing and using Booki11, you accept and agree to be bound by these Terms and Conditions. 
                If you do not agree with any part of these terms, you must not use our platform.
              </p>
              <p>
                These terms apply to all users of the platform, including browsers, customers, traders, 
                and any other contributors of content.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">2. Eligibility</h2>
            <div className="text-gray-300 space-y-3">
              <p>To use Booki11, you must:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Be at least 18 years of age</li>
                <li>Have the legal capacity to enter into binding contracts</li>
                <li>Not be prohibited from using our services under any applicable laws</li>
                <li>Provide accurate and complete registration information</li>
                <li>Maintain only one account per person</li>
              </ul>
              <p>
                We reserve the right to request proof of age and identity at any time. 
                Failure to provide requested documentation may result in account suspension.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">3. Account Responsibilities</h2>
            <div className="text-gray-300 space-y-3">
              <p>You are responsible for:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>All activities that occur under your account</li>
                <li>Ensuring your account information is accurate and up-to-date</li>
                <li>Notifying us immediately of any unauthorized access</li>
              </ul>
              <p className="text-orange-300 font-semibold">
                Multiple accounts per person are strictly prohibited and will result in permanent suspension.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">4. Betting Rules</h2>
            <div className="text-gray-300 space-y-3">
              <p><strong className="text-white">4.1 Placing Bets:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>All bets must be placed before the relevant betting market closes</li>
                <li>Bets cannot be cancelled once matched with another user</li>
                <li>Minimum and maximum bet limits apply as specified on the platform</li>
                <li>You must have sufficient balance to cover your bet amount</li>
              </ul>

              <p><strong className="text-white">4.2 Bet Settlement:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Bets are settled based on official match results</li>
                <li>Settlement occurs automatically within minutes of match completion</li>
                <li>A 5% commission is deducted from winning bets</li>
                <li>Disputed settlements are reviewed within 24 hours</li>
              </ul>

              <p><strong className="text-white">4.3 Cancelled Matches:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>If a match is cancelled, all bets are voided</li>
                <li>Stakes are returned to both parties in full</li>
                <li>No commission is charged on voided bets</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">5. P2P Trading System</h2>
            <div className="text-gray-300 space-y-3">
              <p><strong className="text-white">5.1 Deposits (Buying Coins):</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>You trade with individual sellers, not with Booki11 directly</li>
                <li>Complete payment within the specified time limit</li>
                <li>Provide payment proof when requested</li>
                <li>Do not cancel after making payment</li>
              </ul>

              <p><strong className="text-white">5.2 Withdrawals (Selling Coins):</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Release coins only after confirming payment receipt</li>
                <li>Provide accurate payment information</li>
                <li>Respond to buyer messages promptly</li>
                <li>Small service charges may apply for transfers</li>
              </ul>

              <p><strong className="text-white">5.3 Disputes:</strong></p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Contact support immediately if issues arise</li>
                <li>Provide all requested evidence and documentation</li>
                <li>Cooperate with dispute resolution process</li>
                <li>Accept final decisions made by Booki11 support</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">6. Prohibited Activities</h2>
            <div className="text-gray-300 space-y-3">
              <p>The following activities are strictly prohibited:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Using bots, scripts, or automated systems</li>
                <li>Manipulating odds or match-fixing</li>
                <li>Colluding with other users to gain unfair advantage</li>
                <li>Creating multiple accounts</li>
                <li>Money laundering or fraudulent transactions</li>
                <li>Abusing the platform or exploiting bugs</li>
                <li>Harassment or abusive behavior toward other users</li>
                <li>Providing false information or documentation</li>
              </ul>
              <p className="text-red-300 font-semibold">
                Violation of these rules will result in immediate account suspension and forfeiture of funds.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">7. Fees and Charges</h2>
            <div className="text-gray-300 space-y-3">
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>5% commission on all successful bets (deducted from winnings)</li>
                <li>No deposit fees for P2P trades</li>
                <li>Small service charges (1-2%) may apply for internal transfers</li>
                <li>Payment method fees are set by individual traders</li>
                <li>We reserve the right to modify fees with 30 days notice</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">8. Intellectual Property</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                All content, features, and functionality on Booki11 are owned by us and protected by 
                international copyright, trademark, and other intellectual property laws.
              </p>
              <p>You may not:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Copy, modify, or distribute our content without permission</li>
                <li>Use our trademarks or branding without authorization</li>
                <li>Reverse engineer or attempt to extract source code</li>
                <li>Create derivative works based on our platform</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">9. Limitation of Liability</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                Booki11 operates as a peer-to-peer marketplace connecting users. We are not liable for:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Losses incurred through betting activities</li>
                <li>Disputes between users in P2P trades</li>
                <li>Technical issues, downtime, or service interruptions</li>
                <li>Errors in third-party data or match results</li>
                <li>Unauthorized access due to user negligence</li>
                <li>Actions of individual traders on the platform</li>
              </ul>
              <p className="text-orange-300">
                Maximum liability is limited to the amount in your account at the time of the incident.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">10. Privacy and Data Protection</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                Your use of Booki11 is also governed by our Privacy Policy. By using our platform, 
                you consent to our collection and use of personal data as described in the Privacy Policy.
              </p>
              <p>
                We implement industry-standard security measures to protect your data and funds.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">11. Account Suspension and Termination</h2>
            <div className="text-gray-300 space-y-3">
              <p>We reserve the right to suspend or terminate your account if:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>You violate these Terms and Conditions</li>
                <li>You engage in fraudulent or illegal activities</li>
                <li>You create multiple accounts</li>
                <li>You fail to provide requested verification</li>
                <li>We suspect money laundering or other financial crimes</li>
              </ul>
              <p>
                Upon termination, you may withdraw your remaining balance (subject to verification). 
                Funds from prohibited activities will be forfeited.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">12. Changes to Terms</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                We reserve the right to modify these Terms and Conditions at any time. Changes will be 
                effective immediately upon posting on the platform. Your continued use after changes 
                constitutes acceptance of the modified terms.
              </p>
              <p>
                Major changes will be communicated via email or platform notification.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">13. Governing Law</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                These Terms and Conditions are governed by international betting and gaming laws. 
                Any disputes arising from use of the platform will be resolved through international arbitration.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">14. Contact Information</h2>
            <div className="text-gray-300 space-y-3">
              <p>For questions about these Terms and Conditions, contact us:</p>
              <ul className="space-y-2">
                <li><strong className="text-white">Email:</strong> legal@booki11.com</li>
                <li><strong className="text-white">Support:</strong> support@booki11.com</li>
                <li><strong className="text-white">Phone:</strong> +971 50 123 4567</li>
              </ul>
            </div>
          </section>

        </div>

        {/* Acceptance Notice */}
        <div className="mt-8 bg-emerald-900/20 border border-emerald-500/30 rounded-lg p-6 text-center">
          <p className="text-gray-300">
            By using Booki11, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions.
          </p>
        </div>
      </div>
    </div>
  );
}

