'use client';

import Link from 'next/link';
import { 
  Shield, 
  Lock, 
  HeadphonesIcon, 
  Mail, 
  Phone,
  MessageCircle,
  CheckCircle2,
  CreditCard,
  Clock,
  Users,
  Handshake,
  TrendingUp,
  DollarSign,
  ArrowRight
} from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const partnerUrl = process.env.NEXT_PUBLIC_PARTNER_URL || 'http://localhost:3001';

  return (
    <footer className="bg-gradient-to-b from-gray-900 to-black border-t border-gray-800">
      {/* Trust Banner */}
      <div className="bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border-y border-emerald-500/20">
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <Shield className="w-8 h-8" />
              <div>
                <div className="font-semibold text-sm">100% Secure</div>
                <div className="text-xs text-gray-400">Encrypted Platform</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-blue-400">
              <Clock className="w-8 h-8" />
              <div>
                <div className="font-semibold text-sm">24/7 Support</div>
                <div className="text-xs text-gray-400">Always Available</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-purple-400">
              <CreditCard className="w-8 h-8" />
              <div>
                <div className="font-semibold text-sm">Fast Payments</div>
                <div className="text-xs text-gray-400">Instant Withdrawals</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-orange-400">
              <Users className="w-8 h-8" />
              <div>
                <div className="font-semibold text-sm">P2P Trading</div>
                <div className="text-xs text-gray-400">Safe & Fair</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Partners Program Banner */}
      <div className="bg-gradient-to-r from-yellow-900/30 via-orange-900/30 to-amber-900/30 border-b border-yellow-500/30">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-start gap-4 flex-1">
              <div className="bg-gradient-to-br from-yellow-500 to-orange-500 p-3 rounded-lg">
                <Handshake className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                  Join Our Partners Program
                  <TrendingUp className="w-5 h-5 text-yellow-400" />
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed mb-3">
                  Earn unlimited commission by referring users to Booki11. Get up to <span className="text-yellow-400 font-bold">40% lifetime revenue share</span> from every user you bring!
                </p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 text-xs text-gray-300 bg-white/10 px-3 py-1.5 rounded-full">
                    <DollarSign className="w-3.5 h-3.5 text-yellow-400" />
                    <span>High Commission Rates</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-300 bg-white/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Real-time Tracking</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-300 bg-white/10 px-3 py-1.5 rounded-full">
                    <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
                    <span>Lifetime Earnings</span>
                  </div>
                </div>
              </div>
            </div>
            <a 
              href={partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-bold px-8 py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg hover:shadow-xl flex items-center gap-2 whitespace-nowrap"
            >
              Become a Partner
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          {/* About Section */}
          <div>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              About Booki11
            </h3>
            <p className="text-gray-400 text-sm mb-4 leading-relaxed">
              Booki11 is a global P2P cricket betting marketplace. 
              We provide a secure, transparent, and fair platform for cricket 
              enthusiasts worldwide to engage in peer-to-peer betting.
            </p>
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Verified & Trusted Platform</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link 
                  href="/about" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  About Us
                </Link>
              </li>
              <li>
                <Link 
                  href="/how-it-works" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  How It Works
                </Link>
              </li>
              <li>
                <a 
                  href={partnerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-yellow-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <Handshake className="w-3 h-3 text-yellow-500 group-hover:text-yellow-400 transition-colors" />
                  Partners Program
                </a>
              </li>
              <li>
                <Link 
                  href="/responsible-gaming" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Responsible Gaming
                </Link>
              </li>
              <li>
                <Link 
                  href="/faq" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  FAQ
                </Link>
              </li>
              <li>
                <Link 
                  href="/payment-methods" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Payment Methods
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Support */}
          <div>
            <h3 className="text-lg font-bold text-white mb-4">Legal & Support</h3>
            <ul className="space-y-2 mb-6">
              <li>
                <Link 
                  href="/terms-conditions" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link 
                  href="/privacy-policy" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link 
                  href="/security" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Security & Safety
                </Link>
              </li>
              <li>
                <Link 
                  href="/contact" 
                  className="text-gray-400 hover:text-emerald-400 transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-gray-600 rounded-full group-hover:bg-emerald-400 transition-colors"></span>
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Telegram */}
          <div>
            <h3 className="text-lg font-bold text-white mb-4">Get In Touch</h3>
            <div className="space-y-3 mb-6">
              <a 
                href="mailto:support@booki11.com"
                className="flex items-center gap-3 text-gray-400 hover:text-emerald-400 transition-colors text-sm group"
              >
                <Mail className="w-4 h-4" />
                <span>support@booki11.com</span>
              </a>
              <a 
                href="mailto:info@booki11.com"
                className="flex items-center gap-3 text-gray-400 hover:text-emerald-400 transition-colors text-sm group"
              >
                <Mail className="w-4 h-4" />
                <span>info@booki11.com</span>
              </a>
              <a 
                href="tel:+971501234567"
                className="flex items-center gap-3 text-gray-400 hover:text-emerald-400 transition-colors text-sm group"
              >
                <Phone className="w-4 h-4" />
                <span>+971 50 123 4567</span>
              </a>
              <div className="flex items-center gap-3 text-gray-400 text-sm">
                <HeadphonesIcon className="w-4 h-4 text-emerald-400" />
                <span>24/7 Customer Support</span>
              </div>
            </div>

            <h4 className="text-sm font-semibold text-white mb-3">Direct Support</h4>
            <a 
              href="https://t.me/booki11support" 
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 rounded-lg p-3 transition-all"
            >
              <div className="flex items-center gap-3">
                <MessageCircle className="w-6 h-6 text-white" />
                <div>
                  <div className="text-white font-semibold text-sm">Telegram Support</div>
                  <div className="text-blue-100 text-xs">@booki11support</div>
                </div>
              </div>
            </a>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="border-t border-gray-800 pt-8 mb-8">
          <h4 className="text-sm font-semibold text-white mb-4 text-center">Supported Payment Methods</h4>
          <div className="flex flex-wrap justify-center items-center gap-4">
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Skrill
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Neteller
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              PayPal
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Perfect Money
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Bank Transfer
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Bitcoin
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              Ethereum
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium">
              USDT
            </div>
            <div className="bg-gray-800 px-5 py-2.5 rounded-lg text-gray-300 text-sm font-medium flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Secure P2P
            </div>
          </div>
        </div>

        {/* Responsible Gaming Notice */}
        <div className="bg-gradient-to-r from-orange-900/20 to-red-900/20 border border-orange-500/30 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <Shield className="w-6 h-6 text-orange-400 flex-shrink-0 mt-1" />
            <div>
              <h4 className="text-white font-semibold mb-2">Responsible Gaming Commitment</h4>
              <p className="text-gray-400 text-sm leading-relaxed">
                Booki11 is committed to responsible gaming. Betting should be entertaining and never 
                interfere with your daily life. Please bet responsibly and within your means. 
                If you feel you have a gambling problem, please seek help immediately.
              </p>
              <Link 
                href="/responsible-gaming" 
                className="inline-flex items-center gap-2 mt-3 text-orange-400 hover:text-orange-300 text-sm font-medium transition-colors"
              >
                Learn More About Responsible Gaming
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-gray-500 text-sm text-center md:text-left">
              © {currentYear} Booki11. All rights reserved. | Global P2P Cricket Betting Marketplace
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <span>18+ Only</span>
              <span>•</span>
              <span>Bet Responsibly</span>
              <span>•</span>
              <span>Terms Apply</span>
            </div>
          </div>
          <div className="mt-4 text-center text-xs text-gray-600">
            <p>
              This platform is for entertainment purposes. Please ensure betting is legal in your jurisdiction 
              before participating. Booki11 operates as a global peer-to-peer marketplace connecting users worldwide.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

