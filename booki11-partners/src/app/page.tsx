'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import Link from "next/link";
import { StructuredData } from "@/components/seo/StructuredData";
import { 
  ArrowRight, 
  Users, 
  DollarSign, 
  TrendingUp,
  Star,
  Shield,
  Zap,
  Globe,
  Award,
  Target,
  Gamepad2,
  Trophy,
  Crown,
  Sparkles,
  ChevronDown,
  HelpCircle
} from "lucide-react";
import Footer from "@/components/Footer";

/**
 * Professional Home Page for Betting Application
 * 
 * Features:
 * - Premium dark blue gradient background (betting theme)
 * - 3D animated floating elements (chips, dice)
 * - Glass morphism effects
 * - Animated particles and glowing effects
 * - Eye-catching hero section with phone mockup
 * - Professional typography and color scheme
 * - Responsive design for all devices
 */
export default function HomePage() {
  const [currentOfferIndex, setCurrentOfferIndex] = useState(0);
  const [currentBenefitIndex, setCurrentBenefitIndex] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  /**
   * Handle scroll effects for parallax
   */
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  /**
   * Auto-rotate offers and benefits
   */
  useEffect(() => {
    const offerInterval = setInterval(() => {
      setCurrentOfferIndex((prev) => (prev + 1) % 3);
    }, 4000);

    const benefitInterval = setInterval(() => {
      setCurrentBenefitIndex((prev) => (prev + 1) % 3);
    }, 5000);

    return () => {
      clearInterval(offerInterval);
      clearInterval(benefitInterval);
    };
  }, []);

  const offers = [
    {
      title: "CPA",
      description: "The best option for making money from key actions carried out by customers you refer",
      icon: <Target className="w-8 h-8" />,
      color: "from-blue-600 to-blue-700"
    },
    {
      title: "RevShare",
      description: "Up to 30% commission from every customer you refer",
      icon: <TrendingUp className="w-8 h-8" />,
      color: "from-green-600 to-green-700"
    },
    {
      title: "Hybrid",
      description: "A flexible approach that combines both collaboration options",
      icon: <Crown className="w-8 h-8" />,
      color: "from-purple-600 to-purple-700"
    }
  ];

  const benefits = [
    {
      title: "Secure payments",
      description: "Quick and secure payments using a variety of methods",
      icon: <Shield className="w-8 h-8" />
    },
    {
      title: "Flexible Commission",
      description: "Earn up to 30% commission",
      icon: <DollarSign className="w-8 h-8" />
    },
    {
      title: "Swift sign-up",
      description: "Just a few steps to start earning",
      icon: <Zap className="w-8 h-8" />
    }
  ];

  // Products data for future use
  // const products = [
  //   {
  //     title: "Sports",
  //     description: "50+ types of sports, 1,000+ daily events",
  //     icon: <Trophy className="w-12 h-12" />
  //   },
  //   {
  //     title: "Esports",
  //     description: "3,500 events in over 25 esports",
  //     icon: <Gamepad2 className="w-12 h-12" />
  //   },
  //   {
  //     title: "Casino",
  //     description: "Over 13,000 various online games",
  //     icon: <Star className="w-12 h-12" />
  //   }
  // ];

  return (
    <div className="min-h-screen overflow-hidden">
      {/* SEO Structured Data */}
      <StructuredData type="organization" />
      <StructuredData type="website" />
      <StructuredData type="affiliate" />
      
      {/* Premium Hero Section - Image Inspired Design */}
      <section 
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at center top, #1e3a8a 0%, #0f172a 50%, #020617 100%)',
        }}
      >
        {/* Animated Background Grid */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'linear-gradient(rgba(59, 130, 246, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.1) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
            transform: `translateY(${scrollY * 0.5}px)`
          }}></div>
        </div>

        {/* Floating Animated Elements - Casino Theme */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Top Left Chip */}
          <div 
            className="absolute top-20 left-10 w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-2xl shadow-yellow-500/50 animate-float-slow"
            style={{
              animation: 'float 6s ease-in-out infinite',
              animationDelay: '0s'
            }}
          >
            <div className="absolute inset-2 rounded-full border-4 border-white/30"></div>
          </div>

          {/* Top Right Dice */}
          <div 
            className="absolute top-32 right-20 w-20 h-20 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg shadow-2xl shadow-blue-500/50 transform rotate-12 animate-float-slow"
            style={{
              animation: 'float 8s ease-in-out infinite, rotate3d 10s ease-in-out infinite',
              animationDelay: '1s'
            }}
          >
            <div className="absolute top-2 left-2 w-3 h-3 bg-white rounded-full"></div>
            <div className="absolute top-2 right-2 w-3 h-3 bg-white rounded-full"></div>
            <div className="absolute bottom-2 left-2 w-3 h-3 bg-white rounded-full"></div>
          </div>

          {/* Bottom Left Chip */}
          <div 
            className="absolute bottom-40 left-20 w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 shadow-2xl shadow-purple-500/50 animate-float-slow"
            style={{
              animation: 'float 7s ease-in-out infinite',
              animationDelay: '2s'
            }}
          >
            <div className="absolute inset-2 rounded-full border-4 border-white/30"></div>
          </div>

          {/* Bottom Right Small Chip */}
          <div 
            className="absolute bottom-60 right-32 w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 shadow-2xl shadow-green-500/50 animate-float-slow"
            style={{
              animation: 'float 5s ease-in-out infinite',
              animationDelay: '3s'
            }}
          >
            <div className="absolute inset-2 rounded-full border-4 border-white/30"></div>
          </div>

          {/* Sparkle Effects */}
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full animate-twinkle"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            ></div>
          ))}
        </div>

        {/* Main Content Container */}
        <div className="container relative z-10 px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Content - Text */}
            <div className="text-center lg:text-left space-y-6 sm:space-y-8">
              {/* Premium Badge */}
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-sm px-4 py-2 rounded-full border border-yellow-500/30 mb-4">
                <Sparkles className="w-4 h-4 text-yellow-400 animate-pulse" />
                <span className="text-yellow-300 text-sm font-semibold tracking-wide">PREMIUM AFFILIATE PROGRAM</span>
              </div>

              {/* Main Heading */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-white leading-tight">
                <span className="block mb-2">Make easy money with</span>
                <span className="block">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 animate-gradient">
                    Booki11 Partners
                  </span>
                </span>
                <span className="block mt-2 text-3xl sm:text-4xl lg:text-5xl">fantastic affiliate</span>
                <span className="block text-3xl sm:text-4xl lg:text-5xl">program</span>
              </h1>
              
              {/* Subtitle */}
              <p className="text-xl sm:text-2xl lg:text-3xl text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 font-bold">
                The no. 1 betting company
              </p>

              {/* CTA Button - Premium Style */}
              <Link href="/sign-up" className="inline-block group">
                <Button 
                  size="lg" 
                  className="relative px-8 sm:px-12 py-6 sm:py-7 text-lg sm:text-xl font-bold bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 hover:from-green-400 hover:via-emerald-400 hover:to-green-500 text-white rounded-xl shadow-2xl shadow-green-500/50 hover:shadow-green-500/70 transition-all duration-300 transform hover:scale-105 cursor-pointer overflow-hidden"
                >
                  <span className="relative z-10 flex items-center gap-3">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                    BECOME A PARTNER
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
                  </span>
                  {/* Animated shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </Button>
              </Link>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-gray-300">Secure & Trusted</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-sm text-gray-300">4.9/5 Rating</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-sm text-gray-300">53K+ Partners</span>
                </div>
              </div>
            </div>

            {/* Right Content - 3D Phone Mockup Platform */}
            <div className="relative hidden lg:flex items-center justify-center">
              {/* Circular Glowing Platform */}
              <div className="relative w-full max-w-lg">
                {/* Main Platform Circle */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-96 h-96 rounded-full bg-gradient-to-r from-blue-600/20 via-cyan-500/20 to-blue-600/20 blur-3xl animate-pulse-slow"></div>
                </div>
                
                {/* Platform Rings */}
                <div className="relative z-10 flex items-center justify-center">
                  <div className="w-80 h-80 rounded-full border-2 border-blue-500/30 flex items-center justify-center animate-spin-slow">
                    <div className="w-64 h-64 rounded-full border-2 border-cyan-500/40 flex items-center justify-center">
                      <div className="w-48 h-48 rounded-full border-2 border-blue-400/50 flex items-center justify-center bg-gradient-to-br from-blue-500/10 to-cyan-500/10 backdrop-blur-sm">
                        {/* Phone Placeholder Icon */}
                        <div className="text-center">
                          <div className="w-32 h-48 bg-gradient-to-br from-gray-800 to-gray-900 rounded-3xl border-4 border-gray-700 shadow-2xl mx-auto mb-4 flex items-center justify-center relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-500/20"></div>
                            <div className="relative z-10">
                              <Gamepad2 className="w-12 h-12 text-green-400 animate-pulse" />
                            </div>
                            {/* Phone Notch */}
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-4 bg-black rounded-full"></div>
                          </div>
                          <p className="text-xs text-cyan-400 font-semibold">LIVE BETTING APP</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Badges Around Platform */}
                <div className="absolute top-10 -left-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl p-3 shadow-lg shadow-purple-500/50 animate-float-slow">
                  <Crown className="w-8 h-8 text-white" />
                </div>
                <div className="absolute bottom-10 -right-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl p-3 shadow-lg shadow-green-500/50 animate-float-slow" style={{ animationDelay: '1s' }}>
                  <Trophy className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <ChevronDown className="w-8 h-8 text-cyan-400" />
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-16 px-4 sm:px-6 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 border-y border-yellow-500/20">
        <div className="container">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-8">
            {[
              { value: "10K", label: "Affiliates", icon: <Users className="w-6 h-6" /> },
              { value: "200K+", label: "Customers", icon: <Target className="w-6 h-6" /> },
              { value: "5", label: "Payment methods", icon: <DollarSign className="w-6 h-6" /> },
              { value: "$1,000+", label: "Avg monthly income", icon: <TrendingUp className="w-6 h-6" /> }
            ].map((stat, index) => (
              <div key={index} className="text-center group cursor-pointer">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full mb-3 group-hover:scale-110 transition-transform duration-300">
                  <div className="text-white">{stat.icon}</div>
                </div>
                <div className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400 mb-2">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rest of the sections with premium styling */}
      <div style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)' }}>
        
        {/* Available Offers Section */}
        <section id="offers" className="py-20 px-4 sm:px-6">
          <div className="container">
            <div className="text-center mb-12">
              <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
                Available <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">Offers</span>
              </h2>
              <p className="text-gray-400 text-lg">Choose the best model for your business</p>
            </div>
            
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {offers.map((offer, index) => (
                <Card 
                  key={index}
                  className={`bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-md border-2 transition-all duration-500 hover:scale-105 cursor-pointer ${
                    index === currentOfferIndex ? 'border-yellow-500 shadow-2xl shadow-yellow-500/30' : 'border-gray-700 hover:border-yellow-500/50'
                  }`}
                >
                  <CardContent className="p-8 text-center">
                    <div className={`w-20 h-20 bg-gradient-to-r ${offer.color} rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg`}>
                      <div className="text-white">{offer.icon}</div>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-4">{offer.title}</h3>
                    <p className="text-gray-400 leading-relaxed">{offer.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section id="benefits" className="py-20 px-4 sm:px-6">
          <div className="container">
            <div className="text-center mb-12">
              <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
                Our <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">Benefits</span>
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {benefits.map((benefit, index) => (
                <Card 
                  key={index}
                  className={`bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-md border-2 transition-all duration-500 hover:scale-105 cursor-pointer ${
                    index === currentBenefitIndex ? 'border-blue-500 shadow-2xl shadow-blue-500/30' : 'border-gray-700 hover:border-blue-500/50'
                  }`}
                >
                  <CardContent className="p-8 text-center">
                    <div className="text-blue-400 mb-6">
                      {benefit.icon}
                    </div>
                    <h3 className="text-xl font-bold text-white mb-4">{benefit.title}</h3>
                    <p className="text-gray-400">{benefit.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 4 Steps Section */}
        <section className="py-20 px-4 sm:px-6 bg-black/20">
          <div className="container">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white text-center mb-12">
              4 STEPS TO YOUR FIRST EARNINGS WITH <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">BOOKI11 PARTNERS</span>
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {[
                { step: 1, title: "Register", icon: <Users className="w-8 h-8" /> },
                { step: 2, title: "Post an advert", icon: <Globe className="w-8 h-8" /> },
                { step: 3, title: "Bring in customers", icon: <Target className="w-8 h-8" /> },
                { step: 4, title: "Withdraw money", icon: <DollarSign className="w-8 h-8" /> }
              ].map((item, index) => (
                <Card key={index} className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-md border-2 border-gray-700 hover:border-yellow-500/50 transition-all duration-300 group cursor-pointer">
                  <CardContent className="p-8 text-center">
                    <div className="w-20 h-20 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-yellow-500/50">
                      <div className="text-white">{item.icon}</div>
                    </div>
                    <div className="text-sm text-yellow-400 mb-2 font-semibold">Step {item.step}</div>
                    <h3 className="text-xl font-bold text-white">{item.title}</h3>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-12">
              <Link href="/sign-up">
                <Button 
                  size="lg" 
                  className="px-12 py-7 text-xl font-bold bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white rounded-xl shadow-2xl shadow-green-500/50 hover:shadow-green-500/70 transition-all duration-300 transform hover:scale-105 cursor-pointer"
                >
                  Become a partner
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Brand Locations */}
        <section className="py-20 px-4 sm:px-6">
          <div className="container">
            <h2 className="text-4xl sm:text-5xl font-bold text-white text-center mb-12">
              Brand <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">Locations</span>
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                { icon: <Globe className="w-8 h-8" />, text: "Over 48+ countries", color: "from-blue-600 to-blue-700" },
                { icon: <Globe className="w-8 h-8" />, text: "15 languages", color: "from-purple-600 to-purple-700" },
                { icon: <Award className="w-8 h-8" />, text: "4 media formats available", color: "from-green-600 to-green-700" }
              ].map((item, index) => (
                <div key={index} className="text-center">
                  <div className={`w-20 h-20 bg-gradient-to-r ${item.color} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                    <div className="text-white">{item.icon}</div>
                  </div>
                  <div className="text-2xl font-bold text-white">{item.text}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 px-4 sm:px-6 bg-black/20">
          <div className="container max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 bg-yellow-500/10 backdrop-blur-sm px-4 py-2 rounded-full border border-yellow-500/30 mb-6">
                <HelpCircle className="w-4 h-4 text-yellow-400" />
                <span className="text-yellow-400 text-sm font-semibold">Got Questions?</span>
              </div>
              
              <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
                Frequently Asked <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400">Questions</span>
              </h2>
              <p className="text-gray-400 text-lg">
                Find answers to common questions about our affiliate program
              </p>
            </div>

            {/* Accordion FAQ */}
            <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-md rounded-2xl border border-gray-700 p-6">
              <Accordion type="single" collapsible className="w-full space-y-4">
                <AccordionItem value="item-1" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    How do I become a partner?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    Simply click the &apos;Register Now&apos; button and fill out the registration form with your details. Once your application is reviewed and approved, you&apos;ll receive access to your partner dashboard where you can start promoting immediately.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-2" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    What commission rates do you offer?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    We offer flexible commission structures including CPA (Cost Per Acquisition), RevShare up to 30%, and Hybrid models. Your commission rate depends on your performance and the model you choose. All rates are competitive and transparent.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-3" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    When and how do I receive payments?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    Payments are processed monthly with a minimum payout threshold of $100. We support multiple payment methods including bank transfer, e-wallets, and cryptocurrency. All transactions are secure and processed within 5-7 business days.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-4" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    What marketing materials do you provide?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    We provide a comprehensive suite of marketing materials including banners in various sizes, landing pages, promotional content in 15 languages, and tracking links. All materials are professionally designed and optimized for conversion.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-5" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    Is there a minimum traffic requirement?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    No, there&apos;s no minimum traffic requirement to join our program. Whether you&apos;re just starting out or have established traffic, you&apos;re welcome to apply. We support partners at all levels and provide guidance to help you grow.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="item-6" className="border-gray-700/50 bg-gray-800/30 rounded-xl px-6 hover:bg-gray-800/50 transition-colors">
                  <AccordionTrigger className="text-white hover:text-yellow-400 text-left font-semibold text-lg py-5">
                    How can I track my performance?
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-300 leading-relaxed pb-6">
                    Your partner dashboard provides real-time tracking with detailed analytics including clicks, conversions, commissions earned, and more. You can monitor your performance 24/7 with our advanced reporting tools.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>

            <div className="text-center mt-12">
              <p className="text-gray-400 mb-4">
                Still have questions?
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/contact-us">
                  <Button className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold px-8 py-6 text-lg shadow-lg shadow-yellow-500/50 cursor-pointer">
                    Contact Support
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Professional Footer */}
      <Footer />

      {/* Custom CSS Animations */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        @keyframes rotate3d {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(180deg); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0; transform: scale(0); }
          50% { opacity: 1; transform: scale(1); }
        }
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-float-slow {
          animation: float 6s ease-in-out infinite;
        }
        .animate-twinkle {
          animation: twinkle 2s ease-in-out infinite;
        }
        .animate-gradient {
          background-size: 200% auto;
          animation: gradient 3s ease-in-out infinite;
        }
        .animate-pulse-slow {
          animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .animate-spin-slow {
          animation: spin 20s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
