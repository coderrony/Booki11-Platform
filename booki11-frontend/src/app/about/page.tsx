import { Metadata } from 'next';
import { Shield, Users, Zap, TrendingUp, Lock, Award } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Us - Premier P2P Cricket Betting Platform',
  description: 'Learn about Booki11, the leading global P2P cricket betting marketplace. Secure, transparent, and fair betting platform for cricket enthusiasts worldwide.',
  keywords: [
    'about booki11',
    'P2P betting platform',
    'cricket betting platform',
    'secure betting',
    'transparent betting',
  ],
  alternates: {
    canonical: 'https://booki11.com/about',
  },
  openGraph: {
    title: 'About Booki11 - Secure P2P Cricket Betting Platform',
    description: 'Discover why Booki11 is the most trusted global P2P cricket betting marketplace with 100% secure transactions and instant settlements.',
    url: 'https://booki11.com/about',
    siteName: 'Booki11',
    type: 'website',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'About Booki11',
      },
    ],
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            About Booki11
          </h1>
          <p className="text-xl text-gray-400">
            Global Premier P2P Cricket Betting Marketplace
          </p>
        </div>

        {/* Mission Statement */}
        <div className="bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
          <p className="text-gray-300 leading-relaxed text-lg">
            Booki11 revolutionizes cricket betting globally by providing a secure, 
            transparent, and fair peer-to-peer marketplace. We connect cricket enthusiasts 
            worldwide directly, eliminating intermediaries and ensuring the best odds and complete 
            transparency in every transaction across borders.
          </p>
        </div>

        {/* Key Features */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-emerald-500/10 p-3 rounded-lg">
                <Shield className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  100% Secure Platform
                </h3>
                <p className="text-gray-400">
                  Military-grade encryption, secure escrow system, and comprehensive 
                  user verification ensure your funds and data are always protected.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-blue-500/10 p-3 rounded-lg">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  True P2P Marketplace
                </h3>
                <p className="text-gray-400">
                  Connect directly with other bettors. Create your own offers or accept 
                  others&apos; bets with complete transparency and fair odds.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-purple-500/10 p-3 rounded-lg">
                <Zap className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Instant Settlements
                </h3>
                <p className="text-gray-400">
                  Automated settlement system processes results immediately. 
                  Withdraw your winnings instantly through multiple payment methods.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="bg-orange-500/10 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Live Betting Options
                </h3>
                <p className="text-gray-400">
                  Bet on live matches with real-time odds on runs, wickets, overs, 
                  and match outcomes. Dynamic betting opportunities throughout the game.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6">Why Choose Booki11?</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-emerald-400 mt-1" />
              <div>
                <h4 className="text-white font-semibold mb-1">No House Edge</h4>
                <p className="text-gray-400">
                  Unlike traditional bookmakers, we charge only a small 5% commission 
                  on successful bets. Better odds, fairer system.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-blue-400 mt-1" />
              <div>
                <h4 className="text-white font-semibold mb-1">Secure Escrow System</h4>
                <p className="text-gray-400">
                  All bet amounts are held securely in escrow until match completion. 
                  Guaranteed payouts for winners.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-purple-400 mt-1" />
              <div>
                <h4 className="text-white font-semibold mb-1">Community-Driven</h4>
                <p className="text-gray-400">
                  Built by cricket fans for cricket fans. Your feedback shapes our platform.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Our Values */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Our Core Values</h2>
          <div className="grid md:grid-cols-3 gap-6 text-center">
            <div>
              <div className="text-3xl font-bold text-emerald-400 mb-2">Transparency</div>
              <p className="text-gray-400">
                Every transaction is visible and verifiable. No hidden fees or manipulation.
              </p>
            </div>
            <div>
              <div className="text-3xl font-bold text-blue-400 mb-2">Fairness</div>
              <p className="text-gray-400">
                Equal opportunity for all users. Automated systems ensure unbiased outcomes.
              </p>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-400 mb-2">Security</div>
              <p className="text-gray-400">
                Your safety is our priority. Advanced security measures protect every user.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

