import Image from 'next/image';
import { Mail, Send, MessageCircle, Clock, Headphones } from 'lucide-react';
import { Metadata } from 'next';

/**
 * Contact Us Page Component
 * 
 * Professional contact page with contact information
 * Includes email, telegram with QR code, support hours, and response time
 */

export const metadata: Metadata = {
  title: 'Contact Us - 24/7 Support',
  description: 'Get in touch with Booki11 Partners support team. 24/7 support available via email and Telegram. Average response time: 2-4 hours.',
  keywords: [
    'contact booki11 partners',
    'betting affiliate support',
    'partner support',
    'affiliate help',
    '24/7 support',
  ],
  alternates: {
    canonical: 'https://booki11partners.com/contact-us',
  },
  openGraph: {
    title: 'Contact Booki11 Partners - 24/7 Support Available',
    description: 'Need help? Contact our dedicated support team via email or Telegram. We\'re here 24/7 to assist you.',
    url: 'https://booki11partners.com/contact-us',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Contact Booki11 Partners Support',
      },
    ],
  },
};

export default function ContactUs() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900">
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-yellow-500/10 backdrop-blur-sm px-4 py-2 rounded-full border border-yellow-500/30 mb-6">
            <Headphones className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 text-sm font-semibold">24/7 Support Available</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 mb-6">
            Get In Touch
          </h1>
          
          <p className="text-gray-300 text-lg md:text-xl max-w-3xl mx-auto leading-relaxed">
            Have questions? We&apos;re here to help! Reach out to our dedicated support team 
            and we&apos;ll get back to you as soon as possible.
          </p>
        </div>

        {/* Contact Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          
          {/* Email Card */}
          <a 
            href="mailto:support@booki11partners.com"
            className="block bg-gradient-to-br from-yellow-500/10 to-orange-500/10 backdrop-blur-sm rounded-2xl p-6 border border-yellow-500/30 hover:border-yellow-500/50 transition-all duration-300 group"
          >
            <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-yellow-500/30 transition-colors">
              <Mail className="w-6 h-6 text-yellow-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Email Support</h3>
            <p className="text-gray-400 text-sm mb-3">
              Send us an email anytime
            </p>
            <p className="text-yellow-400 font-medium break-all">
              support@booki11partners.com
            </p>
          </a>

          {/* Telegram Card */}
          <a 
            href="https://t.me/booki11partners"
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-2xl p-6 border border-blue-500/30 hover:border-blue-500/50 transition-all duration-300 group"
          >
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-500/30 transition-colors">
              <Send className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Telegram</h3>
            <p className="text-gray-400 text-sm mb-3">
              Chat with us instantly
            </p>
            <p className="text-blue-400 font-medium">
              @booki11partners
            </p>
          </a>

          {/* Support Hours Card */}
          <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 backdrop-blur-sm rounded-2xl p-6 border border-green-500/30">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4">
              <Clock className="w-6 h-6 text-green-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Support Hours</h3>
            <p className="text-gray-400 text-sm mb-3">
              We&apos;re available 24/7
            </p>
            <p className="text-green-400 font-medium">
              Round-the-clock support
            </p>
          </div>

          {/* Response Time Card */}
          <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 backdrop-blur-sm rounded-2xl p-6 border border-purple-500/30">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4">
              <MessageCircle className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Response Time</h3>
            <p className="text-gray-400 text-sm mb-3">
              Average response time
            </p>
            <p className="text-purple-400 font-medium">
              Within 2-4 hours
            </p>
          </div>
        </div>

        {/* Telegram QR Code Section */}
        <div className="flex justify-center mb-16">
          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-2xl p-8 border border-blue-500/30 max-w-md w-full">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 bg-blue-500/10 backdrop-blur-sm px-4 py-2 rounded-full border border-blue-500/30 mb-4">
                <Send className="w-4 h-4 text-blue-400" />
                <span className="text-blue-400 text-sm font-semibold">Scan to Connect</span>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                Connect on Telegram
              </h2>
              <p className="text-gray-400">
                Scan the QR code below to instantly chat with our support team
              </p>
            </div>

            {/* QR Code */}
            <div className="relative bg-white rounded-2xl p-6 mb-6">
              <Image
                src="/telegram-scanner.png"
                alt="Telegram QR Code - @booki11partners"
                width={320}
                height={320}
                className="w-full h-auto"
                priority
              />
            </div>

            {/* Username */}
            <div className="text-center">
              <p className="text-gray-400 text-sm mb-2">Or search for us on Telegram</p>
              <a
                href="https://t.me/booki11partners"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 font-semibold text-lg transition-colors"
              >
                <Send className="w-5 h-5" />
                @booki11partners
              </a>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Frequently Asked Questions</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                question: 'How do I become a partner?',
                answer: 'Simply click "Register Now" and fill out the registration form. Once approved, you can start promoting immediately.'
              },
              {
                question: 'When do I receive commissions?',
                answer: 'Commissions are calculated in real-time and paid out monthly. Minimum payout threshold is $100.'
              },
              {
                question: 'What marketing materials do you provide?',
                answer: 'We provide banners, landing pages, promotional content in 15 languages and 4 different media formats.'
              },
              {
                question: 'Is there a minimum traffic requirement?',
                answer: 'No minimum traffic requirement. Whether you have 100 or 100,000 visitors, you can join our program.'
              }
            ].map((faq, index) => (
              <div key={index} className="bg-gray-900/50 rounded-xl p-6">
                <h3 className="text-lg font-bold text-yellow-400 mb-3">{faq.question}</h3>
                <p className="text-gray-400 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <p className="text-gray-400 mb-2">
              Can&apos;t find the answer you&apos;re looking for?
            </p>
            <p className="text-gray-300">
              Contact us via{' '}
              <a href="mailto:support@booki11partners.com" className="text-yellow-400 hover:text-yellow-300 font-medium transition-colors">
                Email
              </a>
              {' '}or{' '}
              <a href="https://t.me/booki11partners" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                Telegram
              </a>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}