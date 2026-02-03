import { CreditCard, Shield, Zap, CheckCircle, AlertCircle } from 'lucide-react';

export default function PaymentMethodsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <CreditCard className="w-16 h-16 text-emerald-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Payment Methods
          </h1>
          <p className="text-xl text-gray-400">
            Fast, Secure, and Convenient P2P Trading
          </p>
        </div>

        {/* How It Works */}
        <div className="bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border border-emerald-500/30 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-4">How P2P Payment Works</h2>
          <p className="text-gray-300 mb-6">
            Booki11 uses a secure peer-to-peer trading system. You buy and sell coins directly with other verified users 
            using your preferred payment method. We act as an escrow to ensure safe transactions.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <div className="text-emerald-400 font-bold text-3xl mb-2">1</div>
              <h3 className="text-white font-semibold mb-2">Choose Trader</h3>
              <p className="text-gray-400 text-sm">
                Browse verified buyers/sellers with competitive rates
              </p>
            </div>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <div className="text-blue-400 font-bold text-3xl mb-2">2</div>
              <h3 className="text-white font-semibold mb-2">Transfer Money</h3>
              <p className="text-gray-400 text-sm">
                Send payment using your preferred method
              </p>
            </div>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-5">
              <div className="text-purple-400 font-bold text-3xl mb-2">3</div>
              <h3 className="text-white font-semibold mb-2">Receive Coins</h3>
              <p className="text-gray-400 text-sm">
                Coins released from escrow after confirmation
              </p>
            </div>
          </div>
        </div>

        {/* Supported Payment Methods */}
        <h2 className="text-3xl font-bold text-white mb-8 text-center">
          Supported Payment Methods
        </h2>

        <div className="space-y-6 mb-12">
          {/* Skrill */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-purple-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-purple-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-400">Skrill</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Skrill E-Wallet</h3>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-full">
                    Most Popular
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  Global digital wallet trusted by millions. Fast, secure, and convenient international transactions.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Instant transfers
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Global coverage
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Low fees
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Neteller */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-emerald-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-emerald-400">Neteller</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Neteller E-Wallet</h3>
                  <span className="px-3 py-1 bg-blue-500/20 text-blue-400 text-xs font-semibold rounded-full">
                    Popular
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  Trusted payment solution for online transactions worldwide. Secure and reliable.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Quick processing
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Worldwide accepted
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Secure platform
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* PayPal */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-blue-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-blue-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-400">PayPal</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">PayPal</h3>
                </div>
                <p className="text-gray-400 mb-4">
                  World&apos;s leading online payment platform. Trusted by millions globally.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Most trusted
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Buyer protection
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Global reach
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Perfect Money */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-red-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-red-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-400">Perfect Money</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Perfect Money</h3>
                </div>
                <p className="text-gray-400 mb-4">
                  International payment system for secure online transactions and investments.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Multi-currency
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Low commissions
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Instant transfers
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bank Transfer */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-indigo-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-indigo-500/10 p-4 rounded-lg">
                <CreditCard className="w-8 h-8 text-indigo-400" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Bank Transfer</h3>
                  <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-semibold rounded-full">
                    Large Amounts
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  Direct bank-to-bank transfers. Best for larger transactions worldwide.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Higher limits
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    All major banks
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <AlertCircle className="w-4 h-4 text-orange-400" />
                    May take 1-2 hours
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptocurrency Section Header */}
          <div className="pt-8">
            <h3 className="text-2xl font-bold text-white mb-6 text-center">
              Cryptocurrency Payments
            </h3>
          </div>

          {/* Bitcoin */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-orange-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-orange-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-orange-400">₿</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Bitcoin (BTC)</h3>
                  <span className="px-3 py-1 bg-orange-500/20 text-orange-400 text-xs font-semibold rounded-full">
                    Crypto
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  The world&apos;s most popular cryptocurrency. Decentralized, secure, and anonymous.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Decentralized
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Anonymous
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Global acceptance
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Ethereum */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-indigo-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-indigo-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-indigo-400">Ξ</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Ethereum (ETH)</h3>
                  <span className="px-3 py-1 bg-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full">
                    Crypto
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  Leading smart contract platform. Fast transactions with lower fees.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Fast transactions
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Smart contracts
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Wide support
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* USDT */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-start gap-4">
              <div className="bg-emerald-500/10 p-4 rounded-lg">
                <div className="text-2xl font-bold text-emerald-400">₮</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-xl font-semibold text-white">Tether (USDT)</h3>
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-full">
                    Stablecoin
                  </span>
                </div>
                <p className="text-gray-400 mb-4">
                  USD-pegged stablecoin. No volatility, perfect for betting transactions.
                </p>
                <div className="grid md:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Stable value
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    1:1 USD backed
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Most used
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Other Cryptos */}
          <div className="bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 rounded-xl p-6">
            <h3 className="text-xl font-bold text-white mb-4">
              Additional Cryptocurrencies Supported
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-gray-900/50 rounded-lg">
                <div className="text-2xl mb-1">₿</div>
                <div className="text-white font-semibold text-sm">Litecoin</div>
                <div className="text-gray-400 text-xs">LTC</div>
              </div>
              <div className="text-center p-3 bg-gray-900/50 rounded-lg">
                <div className="text-2xl mb-1">◎</div>
                <div className="text-white font-semibold text-sm">Ripple</div>
                <div className="text-gray-400 text-xs">XRP</div>
              </div>
              <div className="text-center p-3 bg-gray-900/50 rounded-lg">
                <div className="text-2xl mb-1">Ð</div>
                <div className="text-white font-semibold text-sm">Dogecoin</div>
                <div className="text-gray-400 text-xs">DOGE</div>
              </div>
              <div className="text-center p-3 bg-gray-900/50 rounded-lg">
                <div className="text-2xl mb-1">₮</div>
                <div className="text-white font-semibold text-sm">USDC</div>
                <div className="text-gray-400 text-xs">Stablecoin</div>
              </div>
            </div>
          </div>
        </div>

        {/* Security Features */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 mb-12">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-400" />
            Security Features
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-emerald-400 mt-1 flex-shrink-0" />
              <div>
                <h3 className="text-white font-semibold mb-1">Escrow Protection</h3>
                <p className="text-gray-400 text-sm">
                  All coins are held in secure escrow until payment is confirmed by both parties.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-blue-400 mt-1 flex-shrink-0" />
              <div>
                <h3 className="text-white font-semibold mb-1">Verified Traders</h3>
                <p className="text-gray-400 text-sm">
                  All traders are verified and rated by the community for safety and reliability.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-purple-400 mt-1 flex-shrink-0" />
              <div>
                <h3 className="text-white font-semibold mb-1">Dispute Resolution</h3>
                <p className="text-gray-400 text-sm">
                  24/7 support team available to resolve any payment disputes quickly.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-orange-400 mt-1 flex-shrink-0" />
              <div>
                <h3 className="text-white font-semibold mb-1">Transaction Monitoring</h3>
                <p className="text-gray-400 text-sm">
                  Advanced fraud detection systems monitor all transactions for suspicious activity.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6">Payment Tips & Best Practices</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Always use the exact payment method specified in the trade
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Keep transaction receipts and screenshots as proof of payment
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Never release coins before confirming payment receipt in your account
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Complete payments within the specified time limit to avoid cancellation
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Use the in-app chat to communicate with your trading partner
              </p>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">
                Contact support immediately if you encounter any issues
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

