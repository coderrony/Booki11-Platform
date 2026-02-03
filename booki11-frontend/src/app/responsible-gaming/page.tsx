import { Metadata } from 'next';
import { AlertTriangle, Shield, Heart, Phone, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Responsible Gaming - Bet Safely & Responsibly | Booki11',
  description: 'Learn about responsible gaming practices on Booki11. Set limits, self-exclude, and get help if needed. Betting should be fun, not a problem.',
  keywords: [
    'responsible gaming',
    'responsible betting',
    'gambling addiction',
    'betting limits',
    'self exclusion',
  ],
  openGraph: {
    title: 'Responsible Gaming | Booki11',
    description: 'Booki11 promotes responsible gaming. Learn how to bet safely and get help if you need it.',
    url: 'https://booki11.com/responsible-gaming',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ResponsibleGamingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Shield className="w-16 h-16 text-orange-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Responsible Gaming
          </h1>
          <p className="text-xl text-gray-400">
            Betting Should Be Fun, Not a Problem
          </p>
        </div>

        {/* Warning Banner */}
        <div className="bg-gradient-to-r from-orange-900/30 to-red-900/30 border border-orange-500/50 rounded-xl p-8 mb-12">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 text-orange-400 flex-shrink-0" />
            <div>
              <h2 className="text-2xl font-bold text-white mb-3">Important Notice</h2>
              <p className="text-gray-300 leading-relaxed mb-4">
                At Booki11, we are committed to promoting responsible gaming. Betting should be 
                an enjoyable form of entertainment, not a way to make money or solve financial problems. 
                We encourage all our users to bet responsibly and within their means.
              </p>
              <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-4">
                <p className="text-red-300 font-semibold">
                  ⚠️ Only bet what you can afford to lose. Never chase losses. 
                  If gambling is affecting your life, seek help immediately.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Guidelines */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Heart className="w-6 h-6 text-emerald-400" />
            Responsible Gaming Guidelines
          </h2>
          <div className="space-y-4">
            {[
              {
                title: 'Set a Budget',
                desc: 'Decide how much you can afford to lose before you start betting. Stick to this budget and never bet more than you can afford.'
              },
              {
                title: 'Set Time Limits',
                desc: 'Limit the time you spend betting. Take regular breaks and don\'t let betting interfere with your daily responsibilities.'
              },
              {
                title: 'Never Chase Losses',
                desc: 'If you lose, accept it and move on. Trying to win back losses often leads to bigger losses.'
              },
              {
                title: 'Don\'t Bet Under Influence',
                desc: 'Never bet while under the influence of alcohol or drugs. Make decisions with a clear mind.'
              },
              {
                title: 'Keep Track of Your Betting',
                desc: 'Monitor your betting activity regularly. Use our transaction history to review your wins and losses.'
              },
              {
                title: 'Understand the Risks',
                desc: 'Remember that betting involves risk. There are no guaranteed wins, and you can lose money.'
              },
              {
                title: 'Betting is Not a Solution',
                desc: 'Never use betting as a way to escape problems or to make money. It should be for entertainment only.'
              },
              {
                title: 'Take Breaks',
                desc: 'Regular breaks help maintain perspective. If betting stops being fun, take a longer break.'
              }
            ].map((guideline, idx) => (
              <div key={idx} className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
                <h3 className="text-white font-semibold mb-2 text-lg">
                  {idx + 1}. {guideline.title}
                </h3>
                <p className="text-gray-400">{guideline.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Warning Signs */}
        <div className="bg-gradient-to-r from-red-900/20 to-orange-900/20 border border-red-500/30 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-red-400" />
            Warning Signs of Problem Gambling
          </h2>
          <p className="text-gray-300 mb-6">
            If you notice any of these signs in yourself or someone you know, it may indicate a gambling problem:
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              'Spending more money or time on betting than you can afford',
              'Betting to escape problems or relieve feelings of anxiety',
              'Borrowing money or selling possessions to bet',
              'Lying about gambling or hiding it from others',
              'Feeling guilty, anxious, or depressed about betting',
              'Neglecting work, school, or family due to betting',
              'Trying to win back losses by betting more',
              'Unable to stop or control betting urges'
            ].map((sign, idx) => (
              <div key={idx} className="flex items-start gap-3 bg-red-900/20 border border-red-500/20 rounded-lg p-4">
                <div className="text-red-400 font-bold">•</div>
                <p className="text-gray-300 text-sm">{sign}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Self-Exclusion */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">Account Management Tools</h2>
          <p className="text-gray-300 mb-6">
            We provide tools to help you manage your betting activity:
          </p>
          <div className="space-y-4">
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Deposit Limits</h3>
              <p className="text-gray-400">
                Set daily, weekly, or monthly deposit limits to control your spending.
              </p>
            </div>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Self-Exclusion</h3>
              <p className="text-gray-400">
                Temporarily or permanently exclude yourself from the platform if you need a break.
              </p>
            </div>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Activity History</h3>
              <p className="text-gray-400">
                Review your complete betting history to monitor your activity and spending.
              </p>
            </div>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <h3 className="text-white font-semibold mb-2">Reality Checks</h3>
              <p className="text-gray-400">
                Regular notifications to remind you how long you&apos;ve been betting.
              </p>
            </div>
          </div>
        </div>

        {/* Help & Support */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Phone className="w-6 h-6 text-blue-400" />
            Get Help & Support
          </h2>
          <p className="text-gray-300 mb-6">
            If you or someone you know has a gambling problem, help is available. 
            Contact these organizations for confidential support:
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-3">Middle East Resources</h3>
              <div className="space-y-3 text-gray-300 text-sm">
                <p><strong>Dubai Mental Health Support:</strong><br />Contact: +971 4 380 5555</p>
                <p><strong>UAE National Crisis Helpline:</strong><br />Support: +971 800 4673</p>
                <p><strong>International Helpline:</strong><br />24/7 Support: +971 50 123 4567</p>
              </div>
            </div>
            <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-3">International Resources</h3>
              <div className="space-y-3 text-gray-300 text-sm">
                <p><strong>Gamblers Anonymous:</strong><br />www.gamblersanonymous.org</p>
                <p><strong>GamCare:</strong><br />www.gamcare.org.uk</p>
                <p><strong>BeGambleAware:</strong><br />www.begambleaware.org</p>
              </div>
            </div>
          </div>
          <div className="mt-6 bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-6 text-center">
            <h3 className="text-white font-semibold mb-2">Need Immediate Help?</h3>
            <p className="text-gray-300 mb-4">Contact our support team anytime</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="mailto:support@booki11.com" 
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                Email Support
              </a>
              <a 
                href="tel:+971501234567" 
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                Call Helpline
              </a>
            </div>
          </div>
        </div>

        {/* Age Restriction */}
        <div className="mt-12 text-center bg-gray-900/50 border border-gray-700 rounded-lg p-6">
          <p className="text-gray-400">
            <strong className="text-white">18+ Only:</strong> You must be at least 18 years old to use Booki11. 
            Underage gambling is strictly prohibited.
          </p>
        </div>
      </div>
    </div>
  );
}

