'use client';

import { useState, useEffect } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, Zap, Shield, Trophy, Users, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Slide Data Interface
 * Defines the structure for promotional slides
 */
interface SlideData {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonLink: string;
  backgroundImage: string;
  gradientFrom: string;
  gradientTo: string;
  icon: any;
  badge?: string;
  stats?: { label: string; value: string }[];
}

/**
 * Professional Promotional Slides Data
 * Eye-catching content for betting platform
 */
const slides: SlideData[] = [
  {
    id: 1,
    title: 'Start Your Winning Journey',
    subtitle: 'P2P Cricket Betting Platform',
    description: 'Join thousands of winners! Create custom bets, set your own odds, and experience the thrill of peer-to-peer betting.',
    buttonText: 'Start Betting Now',
    buttonLink: '/register',
    backgroundImage: '/images/slider-images/cricket-stadium.png',
    gradientFrom: '#0a4d3c',
    gradientTo: '#1a5f4a',
    icon: Trophy,
    badge: '🔥 Hot',
    stats: [
      { label: 'Active Users', value: '10K+' },
      { label: 'Daily Bets', value: '50K+' },
    ]
  },
  {
    id: 2,
    title: 'Live Match Betting',
    subtitle: 'Real-Time Odds & Instant Payouts',
    description: 'Experience the excitement of live cricket betting with dynamic odds and instant settlements. Never miss a moment!',
    buttonText: 'Explore Live Matches',
    buttonLink: '/matches',
    backgroundImage: '/images/slider-images/cricket-action.png',
    gradientFrom: '#1e3a5f',
    gradientTo: '#2d5a8e',
    icon: Zap,
    badge: '⚡ Live',
    stats: [
      { label: 'Live Matches', value: '24/7' },
      { label: 'Win Rate', value: '94%' },
    ]
  },
  {
    id: 3,
    title: 'Bank-Grade Security',
    subtitle: 'Secure Escrow Protection',
    description: 'Your funds are protected with military-grade encryption and secure escrow system. Bet with confidence and peace of mind.',
    buttonText: 'Learn Security',
    buttonLink: '/about',
    backgroundImage: '/images/slider-images/escrow.png',
    gradientFrom: '#4a1a5c',
    gradientTo: '#6b2f7a',
    icon: Shield,
    badge: '🔒 Secure',
    stats: [
      { label: 'Protected', value: '৳100M+' },
      { label: 'Trust Score', value: '5.0' },
    ]
  },
  {
    id: 4,
    title: 'Join Elite Community',
    subtitle: 'P2P Trading & Social Betting',
    description: 'Connect with pro bettors, share strategies, and trade coins using flexible payment methods. Build your empire today!',
    buttonText: 'Join Community',
    buttonLink: '/register',
    backgroundImage: '/images/slider-images/cricket-fans.png',
    gradientFrom: '#8b4513',
    gradientTo: '#a0522d',
    icon: Users,
    badge: '👥 Popular',
    stats: [
      { label: 'Members', value: '50K+' },
      { label: 'Countries', value: '25+' },
    ]
  }
];

/**
 * Professional Promotional Slider Component
 * Features:
 * - Premium glassmorphism design
 * - Smooth animations and transitions
 * - Interactive navigation controls
 * - Real-time statistics display
 * - Badge system for highlights
 * - Responsive across all devices
 * - Auto-play with manual override
 */
export default function PromotionalSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');

  /**
   * Auto-play functionality
   * Automatically advances slides every 6 seconds
   */
  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setDirection('next');
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  /**
   * Navigate to specific slide
   * Temporarily pauses auto-play
   */
  const goToSlide = (index: number) => {
    setDirection(index > currentSlide ? 'next' : 'prev');
    setCurrentSlide(index);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 12000);
  };

  /**
   * Navigate to previous slide
   */
  const goToPrevious = () => {
    setDirection('prev');
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 12000);
  };

  /**
   * Navigate to next slide
   */
  const goToNext = () => {
    setDirection('next');
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 12000);
  };

  const currentSlideData = slides[currentSlide];
  const IconComponent = currentSlideData.icon;

  return (
    <div className="relative w-full h-[240px] sm:h-[320px] md:h-[380px] lg:h-[450px] overflow-hidden rounded-xl sm:rounded-2xl shadow-2xl group">
      {/* Animated Background Gradient */}
      <div 
        className="absolute inset-0 transition-all duration-1000 ease-in-out"
        style={{
          background: `linear-gradient(135deg, ${currentSlideData.gradientFrom} 0%, ${currentSlideData.gradientTo} 100%)`,
        }}
      />

      {/* Background Pattern Overlay - Hidden on mobile */}
      <div className="hidden sm:block absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      {/* Background Image with Parallax Effect */}
      {currentSlideData.backgroundImage && (
        <div 
          className="absolute inset-0 bg-cover bg-center transition-all duration-1000"
          style={{ 
            backgroundImage: `url(${currentSlideData.backgroundImage})`,
            opacity: 0.15,
            transform: direction === 'next' ? 'scale(1.1)' : 'scale(1)',
          }}
        />
      )}

      {/* Main Content Container */}
      <div className="relative h-full flex items-center justify-center px-3 sm:px-6 md:px-12">
        <div className="w-full max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left space-y-2 sm:space-y-3 md:space-y-4 lg:space-y-6">
              {/* Badge */}
              {currentSlideData.badge && (
                <div 
                  className={cn(
                    "inline-flex items-center space-x-1 sm:space-x-2 px-2 py-1 sm:px-3 sm:py-1.5 md:px-4 md:py-2 rounded-full",
                    "bg-white/10 backdrop-blur-md border border-white/20",
                    "animate-bounce-slow"
                  )}
                >
                  <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 text-yellow-300" />
                  <span className="text-[10px] sm:text-xs md:text-sm font-bold text-white">{currentSlideData.badge}</span>
                </div>
              )}

              {/* Icon */}
              <div className="flex justify-center lg:justify-start">
                <div className="relative group-hover:scale-110 transition-transform duration-300">
                  <div className="hidden sm:block absolute inset-0 bg-white/20 rounded-2xl blur-xl animate-pulse"></div>
                  <div className="relative w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-white/20 to-white/5 backdrop-blur-md rounded-lg sm:rounded-xl md:rounded-2xl flex items-center justify-center border border-white/30 shadow-2xl">
                    <IconComponent className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-white" />
                  </div>
                </div>
              </div>

              {/* Title */}
              <h2 className="text-lg sm:text-2xl md:text-3xl lg:text-5xl font-black text-white leading-tight tracking-tight px-2 sm:px-0">
                <span className="bg-gradient-to-r from-white via-white to-white/80 bg-clip-text text-transparent drop-shadow-2xl">
                  {currentSlideData.title}
                </span>
              </h2>

              {/* Subtitle */}
              <h3 className="text-sm sm:text-base md:text-lg lg:text-2xl font-bold px-2 sm:px-0">
                <span className="bg-gradient-to-r from-yellow-200 via-yellow-300 to-yellow-400 bg-clip-text text-transparent">
                  {currentSlideData.subtitle}
                </span>
              </h3>

              {/* Description */}
              <p className="text-[11px] sm:text-xs md:text-sm lg:text-lg text-white/90 leading-relaxed max-w-xl mx-auto lg:mx-0 px-2 sm:px-0">
                {currentSlideData.description}
              </p>
         
            </div>

            {/* Right Content - Stats Cards */}
            {currentSlideData.stats && (
              <div className="hidden lg:grid grid-cols-2 gap-4">
                {currentSlideData.stats.map((stat, index) => (
                  <div
                    key={index}
                    className={cn(
                      "relative p-6 rounded-2xl backdrop-blur-xl",
                      "bg-white/10 border border-white/20",
                      "shadow-2xl hover:shadow-white/10",
                      "transform hover:scale-105 transition-all duration-300",
                      "group/card"
                    )}
                  >
                    {/* Animated glow */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent rounded-2xl opacity-0 group-hover/card:opacity-100 transition-opacity"></div>
                    
                    <div className="relative z-10 text-center space-y-2">
                      <p className="text-xs font-medium text-white/70 uppercase tracking-wider">
                        {stat.label}
                      </p>
                      <p className="text-3xl font-black text-white">
                        {stat.value}
                      </p>
                    </div>

                    {/* Decorative corner */}
                    <div className="absolute top-2 right-2 w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Premium Navigation Controls */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-1 sm:px-2 md:px-4 pointer-events-none">
        <Button
          variant="ghost"
          size="icon"
          onClick={goToPrevious}
          className={cn(
            "pointer-events-auto h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 lg:h-14 lg:w-14",
            "rounded-full backdrop-blur-xl",
            "bg-white/10 hover:bg-white/20",
            "border border-white/30 sm:border-2 hover:border-white/50",
            "text-white shadow-2xl",
            "transition-all duration-300",
            "hover:scale-110",
            "opacity-60 sm:opacity-0 group-hover:opacity-100"
          )}
        >
          <ChevronLeftIcon className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 lg:h-7 lg:w-7" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={goToNext}
          className={cn(
            "pointer-events-auto h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 lg:h-14 lg:w-14",
            "rounded-full backdrop-blur-xl",
            "bg-white/10 hover:bg-white/20",
            "border border-white/30 sm:border-2 hover:border-white/50",
            "text-white shadow-2xl",
            "transition-all duration-300",
            "hover:scale-110",
            "opacity-60 sm:opacity-0 group-hover:opacity-100"
          )}
        >
          <ChevronRightIcon className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 lg:h-7 lg:w-7" />
        </Button>
      </div>

      {/* Premium Slide Indicators */}
      <div className="absolute bottom-2 sm:bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center space-x-1.5 sm:space-x-2 md:space-x-3">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={cn(
              "transition-all duration-300 cursor-pointer rounded-full",
              currentSlide === index
                ? "w-6 sm:w-8 md:w-10 lg:w-12 h-1.5 sm:h-2 md:h-2.5 bg-white shadow-lg shadow-white/50"
                : "w-1.5 sm:w-2 md:w-2.5 h-1.5 sm:h-2 md:h-2.5 bg-white/40 hover:bg-white/60 hover:scale-125"
            )}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {/* Auto-play Indicator */}
      <div className="absolute top-2 sm:top-3 md:top-4 right-2 sm:right-3 md:right-4 flex items-center space-x-1 sm:space-x-2 px-2 py-1 sm:px-3 sm:py-1.5 md:px-4 md:py-2 rounded-full bg-black/20 backdrop-blur-md border border-white/20">
        <div className={cn(
          "w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-all duration-300",
          isAutoPlaying ? "bg-green-400 animate-pulse shadow-lg shadow-green-400/50" : "bg-gray-400"
        )} />
        <span className="hidden sm:block text-[10px] sm:text-xs font-medium text-white/80">
          {isAutoPlaying ? 'Auto' : 'Paused'}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 bg-white/10">
        <div 
          className="h-full bg-gradient-to-r from-green-400 to-emerald-400 transition-all duration-300 shadow-lg shadow-green-400/30"
          style={{ 
            width: `${((currentSlide + 1) / slides.length) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}