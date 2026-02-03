/* eslint-disable @next/next/no-img-element */
import { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Phone, MessageCircle, MapPin, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact Us - 24/7 Support | Booki11',
  description: 'Get in touch with Booki11 support team. Available 24/7 via email, phone, and WhatsApp. Fast response for all your cricket betting queries.',
  keywords: [
    'contact booki11',
    'betting support',
    'customer service',
    'help desk',
    'Bangladesh betting support',
  ],
  openGraph: {
    title: 'Contact Booki11 - 24/7 Customer Support',
    description: 'Need help? Contact our support team available 24/7 for all your cricket betting questions.',
    url: 'https://booki11.com/contact',
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Contact Us
          </h1>
          <p className="text-xl text-gray-400">
            We&apos;re here to help 24/7. Get in touch with our support team
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* Contact Information */}
          <div className="space-y-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h2 className="text-2xl font-bold text-white mb-6">Get In Touch</h2>
              
              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="bg-emerald-500/10 p-3 rounded-lg">
                    <Mail className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Email Support</h3>
                    <a 
                      href="mailto:support@booki11.com" 
                      className="text-gray-400 hover:text-emerald-400 transition-colors block"
                    >
                      support@booki11.com
                    </a>
                    <a 
                      href="mailto:info@booki11.com" 
                      className="text-gray-400 hover:text-emerald-400 transition-colors block mt-1"
                    >
                      info@booki11.com
                    </a>
                    <p className="text-sm text-gray-500 mt-1">Response within 24 hours</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-blue-500/10 p-3 rounded-lg">
                    <Phone className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Phone Support</h3>
                    <a 
                      href="tel:+971501234567" 
                      className="text-gray-400 hover:text-blue-400 transition-colors"
                    >
                      +971 50 123 4567
                    </a>
                    <p className="text-sm text-gray-500 mt-1">Available 24/7</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-purple-500/10 p-3 rounded-lg">
                    <MessageCircle className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Live Chat Support</h3>
                    <p className="text-gray-400">
                      Chat with our support team
                    </p>
                    <p className="text-sm text-gray-500 mt-1">Real-time assistance</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-orange-500/10 p-3 rounded-lg">
                    <MapPin className="w-6 h-6 text-orange-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Office Location</h3>
                    <p className="text-gray-400">
                      Dubai, United Arab Emirates
                    </p>
                    <p className="text-sm text-gray-500 mt-1">By appointment only</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-pink-500/10 p-3 rounded-lg">
                    <Clock className="w-6 h-6 text-pink-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Business Hours</h3>
                    <p className="text-gray-400">
                      24/7 Customer Support
                    </p>
                    <p className="text-sm text-gray-500 mt-1">Every day, all year round</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Telegram Support */}
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-900/30 to-blue-800/30 border border-blue-500/30 rounded-xl p-8 text-center">
              <div className="mb-6">
                <MessageCircle className="w-16 h-16 text-blue-400 mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-white mb-3">
                  Telegram Support
                </h2>
                <p className="text-gray-300 text-lg mb-2">
                  Get Instant Help on Telegram
                </p>
                <p className="text-blue-400 font-semibold text-xl">
                  @booki11support
                </p>
              </div>

              {/* QR Code Scanner */}
              <div className="bg-white rounded-xl p-6 mb-6 inline-block">
                <img
                  src="/booki11-t-scanner.png"
                  alt="Telegram QR Scanner"
                  width={250}
                  height={250}
                  className="rounded-lg"
                />
              </div>

              <div className="space-y-4">
                <p className="text-gray-300 text-sm">
                  Scan the QR code above or click the button below to start chatting
                </p>
                <a
                  href="https://t.me/booki11support"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-lg font-bold text-lg transition-colors"
                >
                  Open Telegram Chat
                </a>
              </div>
            </div>

            {/* Why Telegram */}
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-4">
                Why Use Telegram?
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="text-emerald-400 font-bold mt-0.5">✓</div>
                  <span className="text-gray-300">Instant real-time responses</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="text-emerald-400 font-bold mt-0.5">✓</div>
                  <span className="text-gray-300">Secure end-to-end encryption</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="text-emerald-400 font-bold mt-0.5">✓</div>
                  <span className="text-gray-300">24/7 availability</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="text-emerald-400 font-bold mt-0.5">✓</div>
                  <span className="text-gray-300">Share screenshots easily</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="text-emerald-400 font-bold mt-0.5">✓</div>
                  <span className="text-gray-300">Fastest support channel</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* FAQ Link */}
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-6 text-center">
          <h3 className="text-white font-semibold text-xl mb-2">
            Looking for Quick Answers?
          </h3>
          <p className="text-gray-300 mb-4">
            Check out our FAQ page for instant answers to common questions
          </p>
          <Link 
            href="/faq" 
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-colors"
          >
            Visit FAQ
          </Link>
        </div>
      </div>
    </div>
  );
}
