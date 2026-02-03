/**
 * SEO Configuration for Booki11 Platform
 * Cricket Betting P2P Marketplace
 */

export const seoConfig = {
  // Base Configuration
  title: 'Booki11 - P2P Cricket Betting Platform | Live Cricket Betting Exchange',
  titleTemplate: '%s | Booki11',
  defaultTitle: 'Booki11 - Global P2P Cricket Betting Platform',
  description: 'Booki11 is the premier global P2P cricket betting platform. Bet on live cricket matches, IPL, T20, ODI, Test cricket with real-time odds. Safe, secure, and instant withdrawals.',
  
  // Site Information
  siteName: 'Booki11',
  siteUrl: 'https://booki11.com',
  domain: 'booki11.com',
  
  // Social Media & Open Graph
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocales: ['bn_BD', 'hi_IN'],
    siteName: 'Booki11',
    url: 'https://booki11.com',
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Global P2P cricket betting exchange. Bet on IPL, BPL, T20 World Cup, and all international cricket matches with the best odds.',
    images: [
      {
        url: 'https://booki11.com/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Cricket Betting Platform',
        type: 'image/png',
      },
    ],
  },
  
  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    site: '@booki11',
    creator: '@booki11',
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Bet on cricket matches with the best global P2P betting exchange',
    images: ['https://booki11.com/images/twitter-card.png'],
  },
  
  // Keywords for Cricket Betting
  keywords: [
    // Bengali Keywords
    'ক্রিকেট বেটিং',
    'অনলাইন বেটিং',
    'লাইভ ক্রিকেট বেটিং',
    'আইপিএল বেটিং',
    'বাংলাদেশ ক্রিকেট বেটিং',
    
    // English Keywords - Cricket Betting
    'cricket betting',
    'online cricket betting',
    'live cricket betting',
    'cricket betting exchange',
    'P2P cricket betting',
    'peer to peer betting',
    
    // Match Types
    'IPL betting',
    'BPL betting',
    'T20 World Cup betting',
    'T20 betting',
    'ODI betting',
    'Test cricket betting',
    
    // Bangladesh Specific
    'Bangladesh cricket betting',
    'cricket betting Bangladesh',
    'betting platform Bangladesh',
    'online betting BD',
    
    // Features
    'live betting odds',
    'cricket betting tips',
    'cricket match prediction',
    'instant withdrawal betting',
    'secure cricket betting',
    'mobile cricket betting',
    
    // Popular Terms
    'bet on cricket',
    'cricket odds',
    'cricket betting app',
    'cricket sportsbook',
    'cricket gambling',
  ],
  
  // Author & Publisher
  author: {
    name: 'Booki11 Team',
    url: 'https://booki11.com/about',
  },
  
  // Geographic Target (Kept for Bangladeshi audience SEO)
  geo: {
    region: 'BD',
    placename: 'Bangladesh',
    position: '23.685;90.3563', // Dhaka coordinates
  },
  
  // Language
  language: 'en',
  alternateLanguages: ['bn-BD', 'hi'],
  
  // Verification (Add when available)
  verification: {
    google: '', // Add Google Search Console verification code
    bing: '', // Add Bing Webmaster verification code
    yandex: '', // Add Yandex verification code
  },
  
  // Additional Meta
  additionalMetaTags: [
    {
      name: 'application-name',
      content: 'Booki11',
    },
    {
      name: 'apple-mobile-web-app-capable',
      content: 'yes',
    },
    {
      name: 'apple-mobile-web-app-status-bar-style',
      content: 'black-translucent',
    },
    {
      name: 'apple-mobile-web-app-title',
      content: 'Booki11',
    },
    {
      name: 'format-detection',
      content: 'telephone=no',
    },
    {
      name: 'mobile-web-app-capable',
      content: 'yes',
    },
    {
      name: 'theme-color',
      content: '#1e293b',
    },
  ],
  
  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

/**
 * Generate page-specific SEO metadata
 */
export function generatePageMetadata(params: {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  path?: string;
  noIndex?: boolean;
}) {
  const {
    title,
    description,
    keywords = [],
    image,
    path = '',
    noIndex = false,
  } = params;

  const pageTitle = title ? `${title} | Booki11` : seoConfig.defaultTitle;
  const pageDescription = description || seoConfig.description;
  const pageUrl = `${seoConfig.siteUrl}${path}`;
  const pageImage = image || seoConfig.openGraph.images[0].url;
  const allKeywords = [...seoConfig.keywords, ...keywords].join(', ');

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: allKeywords,
    
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url: pageUrl,
      siteName: seoConfig.siteName,
      images: [
        {
          url: pageImage,
          width: 1200,
          height: 630,
          alt: title || seoConfig.siteName,
        },
      ],
      locale: seoConfig.openGraph.locale,
      type: 'website',
    },
    
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDescription,
      images: [pageImage],
      site: seoConfig.twitter.site,
      creator: seoConfig.twitter.creator,
    },
    
    alternates: {
      canonical: pageUrl,
    },
    
    robots: noIndex ? {
      index: false,
      follow: false,
    } : seoConfig.robots,
  };
}

/**
 * Cricket Match SEO Keywords
 */
export const cricketMatchKeywords = [
  'live cricket match',
  'cricket betting odds',
  'match betting',
  'live match betting',
  'cricket betting tips',
  'cricket match prediction',
  'today match betting',
  'cricket live score betting',
];

/**
 * P2P Trading SEO Keywords
 */
export const p2pTradingKeywords = [
  'P2P trading',
  'peer to peer trading',
  'crypto trading Bangladesh',
  'USDT trading',
  'Bitcoin trading',
  'safe P2P trading',
  'instant trading',
];

