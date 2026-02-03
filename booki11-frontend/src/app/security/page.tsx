import Link from 'next/link';
import { Shield, Lock, Eye, AlertTriangle, CheckCircle, Key } from 'lucide-react';

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Shield className="w-16 h-16 text-emerald-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Security & Safety
          </h1>
          <p className="text-xl text-gray-400">
            Your Security is Our Top Priority
          </p>
        </div>

        {/* Security Promise */}
        <div className="bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">Our Security Commitment</h2>
          <p className="text-gray-300 leading-relaxed">
            At Booki11, we employ enterprise-grade security measures to protect your funds, 
            personal information, and transactions. Our platform is built on industry best practices 
            and continuously monitored by security experts to ensure the highest level of protection.
          </p>
        </div>

        {/* Security Features */}
        <h2 className="text-3xl font-bold text-white mb-8 text-center">
          Multi-Layer Security System
        </h2>

        <div className="space-y-6 mb-12">
          {/* Encryption */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-emerald-500/10 p-4 rounded-lg">
                <Lock className="w-8 h-8 text-emerald-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-3">
                  256-bit SSL Encryption
                </h3>
                <p className="text-gray-400 mb-4">
                  All data transmitted between your device and our servers is protected with 
                  military-grade 256-bit SSL encryption. This ensures that your sensitive information 
                  cannot be intercepted or read by unauthorized parties.
                </p>
                <div className="flex flex-wrap gap-3">
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded-full">
                    End-to-End Encryption
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded-full">
                    Secure Socket Layer
                  </span>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded-full">
                    HTTPS Protocol
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Authentication */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-blue-500/10 p-4 rounded-lg">
                <Key className="w-8 h-8 text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-3">
                  Two-Factor Authentication (2FA)
                </h3>
                <p className="text-gray-400 mb-4">
                  Add an extra layer of security to your account with 2FA. Even if someone obtains 
                  your password, they cannot access your account without the second authentication factor.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-blue-400" />
                    <span>OTP via Email</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-blue-400" />
                    <span>SMS Verification</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-blue-400" />
                    <span>Authenticator Apps</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Escrow System */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-purple-500/10 p-4 rounded-lg">
                <Shield className="w-8 h-8 text-purple-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-3">
                  Secure Escrow System
                </h3>
                <p className="text-gray-400 mb-4">
                  All bet amounts and P2P trade coins are held in a secure escrow system. 
                  Funds are only released when both parties confirm the transaction, ensuring 
                  complete protection against fraud.
                </p>
                <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-4">
                  <p className="text-purple-300 text-sm">
                    <strong>How it works:</strong> When you place a bet or initiate a trade, 
                    funds are immediately locked in escrow. They cannot be withdrawn or accessed 
                    until the bet is settled or trade is completed.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Fraud Detection */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-orange-500/10 p-4 rounded-lg">
                <Eye className="w-8 h-8 text-orange-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-3">
                  24/7 Fraud Detection
                </h3>
                <p className="text-gray-400 mb-4">
                  Our advanced AI-powered fraud detection system monitors all transactions in real-time 
                  to identify and prevent suspicious activities, unauthorized access, and fraudulent behavior.
                </p>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-orange-400" />
                    <span className="text-sm">Real-time monitoring</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-orange-400" />
                    <span className="text-sm">Suspicious activity alerts</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-orange-400" />
                    <span className="text-sm">IP tracking</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <CheckCircle className="w-4 h-4 text-orange-400" />
                    <span className="text-sm">Automated risk assessment</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Data Protection */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-pink-500/10 p-4 rounded-lg">
                <Lock className="w-8 h-8 text-pink-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-3">
                  Encrypted Data Storage
                </h3>
                <p className="text-gray-400 mb-4">
                  All sensitive information including passwords, payment details, and personal data 
                  are encrypted using industry-standard algorithms before being stored in our secure databases.
                </p>
                <div className="flex flex-wrap gap-3">
                  <span className="px-3 py-1 bg-pink-500/20 text-pink-400 text-sm rounded-full">
                    bcrypt Hashing
                  </span>
                  <span className="px-3 py-1 bg-pink-500/20 text-pink-400 text-sm rounded-full">
                    AES-256 Encryption
                  </span>
                  <span className="px-3 py-1 bg-pink-500/20 text-pink-400 text-sm rounded-full">
                    Secure Databases
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Security Tips */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-yellow-400" />
            Keep Your Account Secure
          </h2>
          <p className="text-gray-400 mb-6">
            While we implement robust security measures, your cooperation is essential. 
            Follow these best practices to keep your account safe:
          </p>
          <div className="space-y-4">
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Use a Strong Password</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400 text-sm ml-4">
                <li>At least 12 characters long</li>
                <li>Mix of uppercase, lowercase, numbers, and symbols</li>
                <li>Avoid common words or personal information</li>
                <li>Never reuse passwords from other sites</li>
              </ul>
            </div>

            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Enable Two-Factor Authentication</h3>
              <p className="text-gray-400 text-sm">
                Always enable 2FA for an extra layer of security. This makes it nearly impossible 
                for unauthorized users to access your account even if they know your password.
              </p>
            </div>

            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Beware of Phishing</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400 text-sm ml-4">
                <li>Never share your password or OTP with anyone</li>
                <li>Check URL carefully - only use official Booki11 website</li>
                <li>Be suspicious of unsolicited emails asking for credentials</li>
                <li>We will never ask for your password via email or chat</li>
              </ul>
            </div>

            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Monitor Your Account</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400 text-sm ml-4">
                <li>Regularly review your transaction history</li>
                <li>Check login activity for unfamiliar devices or locations</li>
                <li>Report suspicious activity immediately</li>
                <li>Log out after each session, especially on shared devices</li>
              </ul>
            </div>

            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Secure Your Device</h3>
              <ul className="list-disc list-inside space-y-1 text-gray-400 text-sm ml-4">
                <li>Keep your device and browser up to date</li>
                <li>Use antivirus software</li>
                <li>Avoid public WiFi when accessing your account</li>
                <li>Don&apos;t save passwords in browsers on shared devices</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Compliance */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">Compliance & Standards</h2>
          <p className="text-gray-300 mb-6">
            Booki11 adheres to international security standards and best practices:
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span className="text-gray-300">PCI DSS Compliance for payment security</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span className="text-gray-300">GDPR-compliant data protection</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span className="text-gray-300">Regular security audits by third parties</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span className="text-gray-300">Penetration testing and vulnerability assessments</span>
            </div>
          </div>
        </div>

        {/* Report Security Issue */}
        <div className="bg-red-900/20 border border-red-500/30 rounded-xl p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-3">
            Report a Security Issue
          </h2>
          <p className="text-gray-300 mb-6">
            If you discover a security vulnerability or suspicious activity, please report it immediately.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="mailto:security@booki11.com" 
              className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Email Security Team
            </a>
            <Link 
              href="/contact" 
              className="bg-gray-700 hover:bg-gray-600 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

