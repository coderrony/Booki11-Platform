'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs: FAQItem[] = [
    {
      category: 'Getting Started',
      question: 'What is Booki11?',
      answer: 'Booki11 is a global premier peer-to-peer cricket betting marketplace. Unlike traditional bookmakers, we connect bettors worldwide directly, allowing you to create or accept betting offers with complete transparency and fair odds.'
    },
    {
      category: 'Getting Started',
      question: 'How do I create an account?',
      answer: 'Click the "Sign Up" button, provide your email, create a password, and verify your email through the OTP sent to you. Once verified, complete your profile and add payment methods to start betting.'
    },
    {
      category: 'Getting Started',
      question: 'Is Booki11 safe and secure?',
      answer: 'Yes! We use military-grade encryption, secure escrow systems, and comprehensive user verification. All funds are protected, and transactions are monitored for security. Your data and money are always safe with us.'
    },
    {
      category: 'Deposits & Withdrawals',
      question: 'How do I deposit money?',
      answer: 'Booki11 uses a P2P trading system. Go to the Bank section, browse available coin sellers, and initiate a trade. Transfer money using your preferred method (bKash, Nagad, Rocket, Bank), and coins will be credited to your wallet after seller confirmation.'
    },
    {
      category: 'Deposits & Withdrawals',
      question: 'What payment methods are supported?',
      answer: 'We support bKash, Nagad, Rocket, and Bank Transfer. All payments are processed through our secure P2P marketplace where you trade directly with verified users.'
    },
    {
      category: 'Deposits & Withdrawals',
      question: 'How do I withdraw my winnings?',
      answer: 'Go to the Bank section and create a "Sell Coins" order. Set your price and payment method. When a buyer accepts, they\'ll transfer money to your account, and you\'ll release the coins after confirming payment receipt.'
    },
    {
      category: 'Deposits & Withdrawals',
      question: 'How long do withdrawals take?',
      answer: 'P2P withdrawals are instant once you confirm receiving payment from the buyer. Most transactions complete within 15-30 minutes. The speed depends on payment method and buyer responsiveness.'
    },
    {
      category: 'Deposits & Withdrawals',
      question: 'Are there any fees?',
      answer: 'We charge 5% commission only on successful bets. There are no deposit fees. For P2P trades, small service charges may apply (typically 1-2% for transfers between users).'
    },
    {
      category: 'Betting',
      question: 'How does P2P betting work?',
      answer: 'You can either create your own betting offer (setting odds and stake) or accept existing offers from other users. When offers are matched, funds go into secure escrow until match settlement. Winners receive payouts automatically.'
    },
    {
      category: 'Betting',
      question: 'What can I bet on?',
      answer: 'You can bet on match winners, total runs, top batsman, top bowler, total wickets, over runs, first innings score, and various player performances. We offer extensive betting options for all cricket matches.'
    },
    {
      category: 'Betting',
      question: 'Can I cancel a bet?',
      answer: 'You can cancel your offer before someone accepts it. Once matched, bets cannot be cancelled as funds are in escrow. This ensures fairness for both parties.'
    },
    {
      category: 'Betting',
      question: 'How are bets settled?',
      answer: 'Our system automatically fetches official match results and settles all bets within minutes of match completion. Winners receive payouts instantly (minus 5% commission) credited directly to their wallet.'
    },
    {
      category: 'Betting',
      question: 'What happens if a match is cancelled?',
      answer: 'If a match is cancelled or abandoned, all bets are voided and stake amounts are returned to both parties in full. No commission is charged on cancelled matches.'
    },
    {
      category: 'Account & Security',
      question: 'How do I verify my account?',
      answer: 'Email verification is required during signup via OTP. For higher transaction limits, you may need to provide additional verification documents. Contact support for assistance with account verification.'
    },
    {
      category: 'Account & Security',
      question: 'What if I forget my password?',
      answer: 'Click "Forgot Password" on the login page. Enter your registered email, and we\'ll send you an OTP to reset your password. Follow the instructions to create a new password.'
    },
    {
      category: 'Account & Security',
      question: 'How do I enable two-factor authentication?',
      answer: 'Go to Account Settings > Security. Enable 2FA and follow the setup instructions. We recommend using authenticator apps for the highest security level.'
    },
    {
      category: 'Account & Security',
      question: 'Can I have multiple accounts?',
      answer: 'No. Each person is allowed only one account. Multiple accounts will be detected and may result in permanent suspension of all associated accounts.'
    },
    {
      category: 'Troubleshooting',
      question: 'My deposit hasn\'t been credited. What should I do?',
      answer: 'P2P trades require seller confirmation. Check your trade status in the Bank section. If the seller confirmed but coins aren\'t credited within 10 minutes, contact support with your transaction ID.'
    },
    {
      category: 'Troubleshooting',
      question: 'I made a payment but the seller hasn\'t released coins. What now?',
      answer: 'Open the trade chat and provide payment proof (screenshot/transaction ID). Sellers typically confirm within minutes. If issues persist after 30 minutes, contact support to escalate the dispute.'
    },
    {
      category: 'Troubleshooting',
      question: 'My bet wasn\'t settled correctly. How do I report it?',
      answer: 'Contact our support team immediately with your bet ID and details. We review all settlement disputes within 24 hours and make corrections if necessary based on official match data.'
    },
    {
      category: 'General',
      question: 'Is betting legal in my country?',
      answer: 'Users are responsible for ensuring betting is legal in their jurisdiction. Booki11 operates as a global P2P marketplace platform. Please consult local laws before participating.'
    },
    {
      category: 'General',
      question: 'What age do I need to be to use Booki11?',
      answer: 'You must be at least 18 years old to create an account and use our platform. We strictly prohibit underage gambling and verify user ages during registration.'
    },
    {
      category: 'General',
      question: 'How can I contact customer support?',
      answer: 'Email us at support@booki11.com, call +880 1700-000000, or use the live chat feature. Our support team is available 24/7 to assist with any questions or issues.'
    },
    {
      category: 'General',
      question: 'Do you have a mobile app?',
      answer: 'Currently, Booki11 is web-based and fully optimized for mobile browsers. You can access the platform from any device. A dedicated mobile app is planned for future release.'
    }
  ];

  const categories = Array.from(new Set(faqs.map(faq => faq.category)));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <HelpCircle className="w-16 h-16 text-emerald-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Frequently Asked Questions
          </h1>
          <p className="text-xl text-gray-400">
            Find answers to common questions about Booki11
          </p>
        </div>

        {/* FAQs by Category */}
        {categories.map((category) => (
          <div key={category} className="mb-10">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <span className="w-1 h-8 bg-emerald-500 rounded"></span>
              {category}
            </h2>
            <div className="space-y-3">
              {faqs
                .filter(faq => faq.category === category)
                .map((faq) => {
                  const globalIndex = faqs.indexOf(faq);
                  const isOpen = openIndex === globalIndex;
                  
                  return (
                    <div
                      key={globalIndex}
                      className="bg-gray-800/50 border border-gray-700 rounded-lg overflow-hidden hover:border-emerald-500/30 transition-colors"
                    >
                      <button
                        onClick={() => setOpenIndex(isOpen ? null : globalIndex)}
                        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-800/70 transition-colors"
                      >
                        <span className="text-white font-semibold pr-4">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-emerald-400 flex-shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-4 pt-2 text-gray-300 leading-relaxed border-t border-gray-700">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}

        {/* Contact Support */}
        <div className="mt-12 bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">
            Still Have Questions?
          </h2>
          <p className="text-gray-300 mb-6">
            Our support team is here to help 24/7
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="mailto:support@booki11.com"
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Email Support
            </a>
            <Link
              href="/contact"
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

