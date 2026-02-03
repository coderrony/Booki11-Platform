import { Metadata } from 'next';
import { CheckCircle, Shield, TrendingUp } from 'lucide-react';

export const metadata: Metadata = {
  title: 'How It Works - P2P Cricket Betting Guide',
  description: 'Learn how to bet on cricket matches using Booki11\'s P2P platform. Step-by-step guide to creating offers, accepting bets, and winning.',
  keywords: [
    'how cricket betting works',
    'P2P betting guide',
    'cricket betting tutorial',
    'how to bet on cricket',
    'cricket betting guide',
  ],
  alternates: {
    canonical: 'https://booki11.com/how-it-works',
  },
  openGraph: {
    title: 'How Booki11 Works - Easy Cricket Betting Guide',
    description: 'Simple guide to P2P cricket betting. Learn how to create offers, accept bets, and win on Booki11.',
    url: 'https://booki11.com/how-it-works',
    siteName: 'Booki11',
    type: 'website',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'How Booki11 Works',
      },
    ],
  },
};

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            How Booki11 Works
          </h1>
          <p className="text-xl text-gray-400">
            Simple, Secure, and Transparent P2P Betting
          </p>
        </div>

        {/* Getting Started */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Getting Started in 4 Easy Steps
          </h2>
          <div className="space-y-6">
            {/* Step 1 */}
            <div className="bg-gradient-to-r from-emerald-900/20 to-emerald-800/20 border border-emerald-500/30 rounded-xl p-6 flex items-start gap-4">
              <div className="bg-emerald-500 text-white font-bold text-2xl rounded-full w-12 h-12 flex items-center justify-center flex-shrink-0">
                1
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Create Your Account
                </h3>
                <p className="text-gray-300">
                  Sign up with your email and complete the verification process. 
                  Set up your profile and add your preferred payment methods (bKash, Nagad, Rocket, Bank).
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-gradient-to-r from-blue-900/20 to-blue-800/20 border border-blue-500/30 rounded-xl p-6 flex items-start gap-4">
              <div className="bg-blue-500 text-white font-bold text-2xl rounded-full w-12 h-12 flex items-center justify-center flex-shrink-0">
                2
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Deposit Funds
                </h3>
                <p className="text-gray-300">
                  Add balance to your wallet through our secure P2P trading system. 
                  Connect with verified sellers and transfer funds using your preferred payment method.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-gradient-to-r from-purple-900/20 to-purple-800/20 border border-purple-500/30 rounded-xl p-6 flex items-start gap-4">
              <div className="bg-purple-500 text-white font-bold text-2xl rounded-full w-12 h-12 flex items-center justify-center flex-shrink-0">
                3
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Place Your Bets
                </h3>
                <p className="text-gray-300">
                  Browse live and upcoming cricket matches. Create your own betting offers 
                  or accept existing offers from other users. All bets are held securely in escrow.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-gradient-to-r from-orange-900/20 to-orange-800/20 border border-orange-500/30 rounded-xl p-6 flex items-start gap-4">
              <div className="bg-orange-500 text-white font-bold text-2xl rounded-full w-12 h-12 flex items-center justify-center flex-shrink-0">
                4
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Win & Withdraw
                </h3>
                <p className="text-gray-300">
                  Automatic settlement after match completion. Instant credit to your wallet. 
                  Withdraw anytime through P2P trades with verified buyers.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* How Betting Works */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Two Ways to Bet</h2>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Create Offer */}
            <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/30 border border-emerald-500/30 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Create Your Offer
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Choose a betting option (runs, wickets, winner, etc.)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Set your odds and stake amount</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Wait for other users to accept your offer</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">You set the terms!</span>
                </li>
              </ul>
            </div>

            {/* Accept Offer */}
            <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/30 border border-blue-500/30 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400" />
                Accept Existing Offer
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Browse available betting offers</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Review odds and stake amounts</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Accept offers that match your prediction</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-300">Quick and easy!</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Betting Options */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Available Betting Options</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              { name: 'Match Winner', desc: 'Which team will win the match' },
              { name: 'Total Runs', desc: 'Over/Under total runs scored' },
              { name: 'Top Batsman', desc: 'Which player will score most runs' },
              { name: 'Top Bowler', desc: 'Which bowler will take most wickets' },
              { name: 'Total Wickets', desc: 'Over/Under total wickets fallen' },
              { name: 'Over Runs', desc: 'Runs scored in specific over' },
              { name: 'First Innings Score', desc: 'Total first innings runs' },
              { name: 'Player Performance', desc: 'Individual player outcomes' }
            ].map((option, idx) => (
              <div key={idx} className="bg-gray-900/50 border border-gray-700 rounded-lg p-4">
                <h4 className="text-white font-semibold mb-1">{option.name}</h4>
                <p className="text-gray-400 text-sm">{option.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Security & Settlement */}
        <div className="bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">
            Security & Settlement Process
          </h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="bg-emerald-500 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
                ✓
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Secure Escrow</h4>
                <p className="text-gray-300">
                  When bets are matched, funds are immediately locked in our secure escrow system. 
                  Neither party can cancel or withdraw until settlement.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-blue-500 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
                ✓
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Automated Settlement</h4>
                <p className="text-gray-300">
                  Our system automatically fetches official match results and settles all bets 
                  within minutes of match completion. No manual intervention needed.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-purple-500 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
                ✓
              </div>
              <div>
                <h4 className="text-white font-semibold mb-1">Instant Payouts</h4>
                <p className="text-gray-300">
                  Winners receive their payouts (minus 5% commission) instantly credited to their wallet. 
                  Withdraw anytime through our P2P marketplace.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

