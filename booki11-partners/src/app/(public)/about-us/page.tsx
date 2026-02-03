import { Shield, Award, Users, TrendingUp, Globe, Zap, CheckCircle } from 'lucide-react';
import { Metadata } from 'next';

/**
 * About Us Page Component
 * 
 * Professional about page showcasing company mission, vision, and values
 * with modern design and engaging content layout.
 */

export const metadata: Metadata = {
  title: 'About Us - World\'s Leading Cricket Betting Affiliate Program',
  description: 'Join 7,000+ partners earning unlimited commissions with Booki11 Partners. Industry-leading commission structure, transparent tracking, and 24/7 support across 48+ countries.',
  keywords: [
    'about booki11 partners',
    'betting affiliate program',
    'cricket betting affiliate',
    'sports betting commission',
    'affiliate program benefits',
    'partner program details',
  ],
  alternates: {
    canonical: 'https://booki11partners.com/about-us',
  },
  openGraph: {
    title: 'About Booki11 Partners - Leading Cricket Betting Affiliate',
    description: '7,000+ active partners, 48+ countries, $35M+ paid out. Join the #1 cricket betting affiliate program.',
    url: 'https://booki11partners.com/about-us',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'About Booki11 Partners',
      },
    ],
  },
};

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900">
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-yellow-500/10 backdrop-blur-sm px-4 py-2 rounded-full border border-yellow-500/30 mb-6">
            <Award className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 text-sm font-semibold">World&apos;s Leading Betting Affiliate Program</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 mb-6">
            About Booki11 Partners
          </h1>
          
          <p className="text-gray-300 text-lg md:text-xl max-w-3xl mx-auto leading-relaxed">
            Join thousands of partners worldwide earning unlimited commissions from the #1 cricket betting platform. 
            We provide cutting-edge tools, transparent tracking, and dedicated support to help you succeed.
          </p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-20">
          {[
            { icon: <Users className="w-8 h-8" />, value: '7,000+', label: 'Active Partners' },
            { icon: <Globe className="w-8 h-8" />, value: '48+', label: 'Countries' },
            { icon: <TrendingUp className="w-8 h-8" />, value: '$35M+', label: 'Paid Out' },
            { icon: <Zap className="w-8 h-8" />, value: '24/7', label: 'Support' }
          ].map((stat, index) => (
            <div 
              key={index}
              className="relative group bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700 hover:border-yellow-500/50 transition-all duration-300"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-orange-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="text-yellow-400 mb-3">{stat.icon}</div>
                <div className="text-3xl font-black text-white mb-1">{stat.value}</div>
                <div className="text-gray-400 text-sm">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-20">
          
          {/* Our Mission */}
          <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 backdrop-blur-sm rounded-2xl p-8 border border-yellow-500/30">
            <div className="w-14 h-14 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center mb-6">
              <Award className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
            <p className="text-gray-300 leading-relaxed">
              To empower partners worldwide with the most profitable and transparent affiliate program 
              in the sports betting industry. We believe in mutual growth, fair commissions, and providing 
              world-class marketing tools that help our partners succeed.
            </p>
          </div>

          {/* Our Vision */}
          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-2xl p-8 border border-blue-500/30">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mb-6">
              <Globe className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Our Vision</h2>
            <p className="text-gray-300 leading-relaxed">
              To become the global leader in sports betting affiliate partnerships by 2030. We envision 
              a future where every partner has access to cutting-edge technology, real-time analytics, 
              and unlimited earning potential through our innovative platform.
            </p>
          </div>
        </div>

        {/* Why Choose Us */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              Why Partner With <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">Booki11?</span>
            </h2>
            <p className="text-gray-400 text-lg">
              We offer the best commission structure and support in the industry
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <TrendingUp className="w-6 h-6" />,
                title: 'Highest Commissions',
                description: 'Earn up to 40% revenue share with our industry-leading commission structure. No negative carryover.'
              },
              {
                icon: <Shield className="w-6 h-6" />,
                title: 'Secure & Licensed',
                description: 'Fully licensed and regulated platform with bank-grade security protecting your data and earnings.'
              },
              {
                icon: <Zap className="w-6 h-6" />,
                title: 'Instant Tracking',
                description: 'Real-time tracking dashboard with detailed analytics, reports, and transparent commission calculations.'
              },
              {
                icon: <Users className="w-6 h-6" />,
                title: 'Dedicated Support',
                description: '24/7 multilingual support team ready to help you maximize your earnings and resolve any issues.'
              },
              {
                icon: <Globe className="w-6 h-6" />,
                title: 'Global Reach',
                description: 'Access to 48+ countries and 15 languages, allowing you to target diverse markets and audiences.'
              },
              {
                icon: <CheckCircle className="w-6 h-6" />,
                title: 'Marketing Tools',
                description: 'Professional banners, landing pages, and promotional materials in multiple formats and languages.'
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className="group bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 hover:border-yellow-500/50 transition-all duration-300"
              >
                <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center text-yellow-400 mb-4 group-hover:bg-yellow-500/20 transition-colors">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-gray-400 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Our Values */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Our Core Values</h2>
            <p className="text-gray-400 text-lg">Principles that guide everything we do</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                title: 'Transparency',
                description: 'We believe in complete transparency. All commission calculations, tracking data, and payment terms are clearly visible and accessible to our partners at all times.'
              },
              {
                title: 'Innovation',
                description: 'We continuously invest in cutting-edge technology and marketing tools to give our partners a competitive advantage in the market.'
              },
              {
                title: 'Partnership',
                description: "Your success is our success. We treat every partner as a valued business partner, not just an affiliate. We're committed to your long-term growth."
              },
              {
                title: 'Integrity',
                description: 'We operate with the highest ethical standards, ensuring fair play, honest communication, and timely payments to all our partners.'
              }
            ].map((value, index) => (
              <div 
                key={index}
                className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-xl p-8 border border-gray-700"
              >
                <h3 className="text-xl font-bold text-yellow-400 mb-3">{value.title}</h3>
                <p className="text-gray-300 leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="relative bg-gradient-to-br from-yellow-500/10 to-orange-500/10 backdrop-blur-sm rounded-2xl p-12 border border-yellow-500/30 text-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/5 to-orange-500/5"></div>
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              Ready to Start Earning?
            </h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Join thousands of successful partners already earning unlimited commissions with Booki11 Partners
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/sign-up"
                className="inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold rounded-xl hover:shadow-lg hover:shadow-yellow-500/50 transition-all duration-300"
              >
                Become a Partner
              </a>
              <a
                href="/contact-us"
                className="inline-flex items-center justify-center px-8 py-4 bg-gray-800 text-white font-semibold rounded-xl border border-gray-700 hover:border-yellow-500/50 transition-all duration-300"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}