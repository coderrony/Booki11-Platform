import { Metadata } from 'next';
import { Shield, Lock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy - Data Protection & Security | Booki11',
  description: 'Booki11\'s privacy policy. Learn how we protect your personal data, ensure security, and maintain confidentiality on our cricket betting platform.',
  keywords: [
    'privacy policy',
    'data protection',
    'user privacy',
    'security policy',
  ],
  openGraph: {
    title: 'Privacy Policy | Booki11',
    description: 'Understanding how Booki11 protects your privacy and secures your personal information.',
    url: 'https://booki11.com/privacy-policy',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Lock className="w-16 h-16 text-emerald-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-gray-400">Last Updated: November 2025</p>
        </div>

        {/* Content */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 space-y-8">
          
          <section>
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Shield className="w-6 h-6 text-emerald-400" />
              Our Commitment to Privacy
            </h2>
            <div className="text-gray-300 space-y-3">
              <p>
                At Booki11, we take your privacy seriously. This Privacy Policy explains how we collect, 
                use, disclose, and protect your personal information when you use our platform.
              </p>
              <p>
                By using Booki11, you consent to the data practices described in this policy. 
                If you do not agree with our policies, please do not use our services.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">1. Information We Collect</h2>
            <div className="text-gray-300 space-y-4">
              <div>
                <h3 className="text-white font-semibold mb-2">1.1 Personal Information</h3>
                <p>When you register, we collect:</p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                  <li>Full name</li>
                  <li>Email address</li>
                  <li>Phone number</li>
                  <li>Date of birth</li>
                  <li>Payment method details (account numbers, wallet IDs)</li>
                  <li>Verification documents (if required)</li>
                </ul>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-2">1.2 Transaction Information</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Betting history and outcomes</li>
                  <li>P2P trade records</li>
                  <li>Deposit and withdrawal transactions</li>
                  <li>Payment confirmations and receipts</li>
                  <li>Chat messages with other users</li>
                </ul>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-2">1.3 Technical Information</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>IP address and device information</li>
                  <li>Browser type and version</li>
                  <li>Operating system</li>
                  <li>Login times and session duration</li>
                  <li>Cookies and tracking data</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">2. How We Use Your Information</h2>
            <div className="text-gray-300 space-y-3">
              <p>We use your information to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Create and manage your account</li>
                <li>Process betting transactions and settlements</li>
                <li>Facilitate P2P trades between users</li>
                <li>Verify your identity and prevent fraud</li>
                <li>Provide customer support</li>
                <li>Send important notifications and updates</li>
                <li>Comply with legal and regulatory requirements</li>
                <li>Improve our platform and services</li>
                <li>Detect and prevent prohibited activities</li>
                <li>Analyze usage patterns and trends</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">3. Information Sharing and Disclosure</h2>
            <div className="text-gray-300 space-y-4">
              <div>
                <h3 className="text-white font-semibold mb-2">3.1 With Other Users</h3>
                <p>
                  In P2P trades, we share limited information (username, trading history, reputation) 
                  with your trading partners to facilitate transactions. Payment details are shared 
                  only after trade initiation.
                </p>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-2">3.2 Service Providers</h3>
                <p>
                  We may share information with third-party service providers who assist with:
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                  <li>Payment processing and verification</li>
                  <li>Identity verification services</li>
                  <li>Cloud hosting and data storage</li>
                  <li>Customer support tools</li>
                  <li>Analytics and performance monitoring</li>
                </ul>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-2">3.3 Legal Requirements</h3>
                <p>We may disclose information when required by law or to:</p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                  <li>Comply with legal obligations or court orders</li>
                  <li>Protect our rights and property</li>
                  <li>Prevent fraud or illegal activities</li>
                  <li>Ensure user safety and security</li>
                </ul>
              </div>

              <div>
                <h3 className="text-white font-semibold mb-2">3.4 What We Never Share</h3>
                <p className="text-emerald-300 font-semibold">
                  We NEVER sell your personal information to third parties for marketing purposes.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">4. Data Security</h2>
            <div className="text-gray-300 space-y-3">
              <p>We implement industry-standard security measures including:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>256-bit SSL encryption for all data transmission</li>
                <li>Encrypted storage of sensitive information</li>
                <li>Regular security audits and penetration testing</li>
                <li>Secure authentication with JWT tokens</li>
                <li>Two-factor authentication (2FA) options</li>
                <li>24/7 security monitoring and threat detection</li>
                <li>Restricted access to personal data (need-to-know basis)</li>
              </ul>
              <p className="text-orange-300">
                While we strive to protect your data, no method of transmission over the internet 
                is 100% secure. You are responsible for maintaining your account security.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">5. Cookies and Tracking</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                We use cookies and similar technologies to enhance your experience, remember preferences, 
                and analyze platform usage. Cookies help us:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Keep you logged in securely</li>
                <li>Remember your settings and preferences</li>
                <li>Understand how you use our platform</li>
                <li>Improve performance and functionality</li>
                <li>Detect and prevent fraud</li>
              </ul>
              <p>
                You can control cookies through your browser settings, but disabling them may limit 
                certain features of the platform.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">6. Your Rights and Choices</h2>
            <div className="text-gray-300 space-y-3">
              <p>You have the right to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong className="text-white">Access:</strong> Request a copy of your personal data</li>
                <li><strong className="text-white">Correction:</strong> Update or correct inaccurate information</li>
                <li><strong className="text-white">Deletion:</strong> Request deletion of your account and data</li>
                <li><strong className="text-white">Portability:</strong> Receive your data in a structured format</li>
                <li><strong className="text-white">Opt-out:</strong> Unsubscribe from promotional communications</li>
                <li><strong className="text-white">Objection:</strong> Object to certain data processing activities</li>
              </ul>
              <p>
                To exercise these rights, contact us at privacy@booki11.com. We will respond within 30 days.
              </p>
              <p className="text-orange-300">
                Note: Some information must be retained for legal compliance even after account deletion.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">7. Data Retention</h2>
            <div className="text-gray-300 space-y-3">
              <p>We retain your information for as long as necessary to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Provide our services to you</li>
                <li>Comply with legal obligations (typically 5-7 years for financial records)</li>
                <li>Resolve disputes and enforce agreements</li>
                <li>Prevent fraud and abuse</li>
              </ul>
              <p>
                After account deletion, we may retain anonymized data for analytics and logs for security purposes.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">8. Children&apos;s Privacy</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                Booki11 is not intended for users under 18 years of age. We do not knowingly collect 
                information from children. If we discover that a child has provided personal information, 
                we will delete it immediately and terminate the account.
              </p>
              <p>
                Parents or guardians who believe their child has provided information should contact us immediately.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">9. International Data Transfers</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                Your information may be transferred to and maintained on secure servers located globally. 
                We ensure appropriate safeguards are in place to protect your data during international transfers.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">10. Changes to Privacy Policy</h2>
            <div className="text-gray-300 space-y-3">
              <p>
                We may update this Privacy Policy periodically. Changes will be posted on this page with 
                an updated &quot;Last Updated&quot; date. Significant changes will be communicated via email or 
                platform notification.
              </p>
              <p>
                Your continued use after changes constitutes acceptance of the updated policy.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-white mb-4">11. Contact Us</h2>
            <div className="text-gray-300 space-y-3">
              <p>For privacy-related questions or concerns, contact us:</p>
              <ul className="space-y-2">
                <li><strong className="text-white">Privacy Email:</strong> privacy@booki11.com</li>
                <li><strong className="text-white">Data Protection:</strong> dpo@booki11.com</li>
                <li><strong className="text-white">General Support:</strong> support@booki11.com</li>
                <li><strong className="text-white">Phone:</strong> +971 50 123 4567</li>
              </ul>
            </div>
          </section>

        </div>

        {/* Trust Badge */}
        <div className="mt-8 bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-lg p-6 text-center">
          <Lock className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-white font-semibold text-xl mb-2">Your Privacy is Our Priority</h3>
          <p className="text-gray-300">
            We are committed to protecting your personal information with the highest security standards.
          </p>
        </div>
      </div>
    </div>
  );
}

