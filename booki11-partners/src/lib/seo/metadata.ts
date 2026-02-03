import { Metadata } from 'next';

/**
 * SEO Utility Functions for Booki11 Partners
 * Provides reusable functions for generating metadata
 */

const baseUrl = 'https://booki11partners.com';
const siteName = 'Booki11 Partners';
const defaultImage = '/og-image.png';

interface PageMetadataOptions {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  path?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
}

/**
 * Generate complete metadata for a page
 */
export function generatePageMetadata(options: PageMetadataOptions): Metadata {
  const {
    title,
    description,
    keywords = [],
    image = defaultImage,
    path = '',
    type = 'website',
    publishedTime,
    modifiedTime,
    noIndex = false,
  } = options;

  const fullUrl = `${baseUrl}${path}`;
  const fullImageUrl = image.startsWith('http') ? image : `${baseUrl}${image}`;

  return {
    title,
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    openGraph: {
      type,
      locale: 'en_US',
      alternateLocale: ['bn_BD'],
      url: fullUrl,
      title,
      description,
      siteName,
      images: [
        {
          url: fullImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [fullImageUrl],
      creator: '@booki11',
    },
    alternates: {
      canonical: fullUrl,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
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
}

/**
 * Generate metadata for public/marketing pages
 */
export function generatePublicPageMetadata(
  title: string,
  description: string,
  path: string,
  additionalKeywords: string[] = []
): Metadata {
  const baseKeywords = [
    'betting affiliate',
    'cricket betting',
    'affiliate program',
    'commission',
    'booki11 partners',
  ];

  return generatePageMetadata({
    title: `${title} | ${siteName}`,
    description,
    keywords: [...baseKeywords, ...additionalKeywords],
    path,
  });
}

/**
 * Generate metadata for authenticated pages (no index)
 */
export function generatePrivatePageMetadata(title: string, description: string): Metadata {
  return generatePageMetadata({
    title: `${title} | ${siteName}`,
    description,
    noIndex: true,
  });
}

/**
 * Common SEO keywords for betting affiliate
 */
export const SEO_KEYWORDS = {
  primary: [
    'betting affiliate program',
    'cricket betting affiliate',
    'sports betting commission',
    'P2P betting partner',
    'affiliate earnings',
    'betting referral program',
    'cricket betting partner',
    'online betting affiliate',
    'booki11 partners',
  ],
  bengali: [
    'বেটিং অ্যাফিলিয়েট',
    'ক্রিকেট বেটিং পার্টনার',
    'বুকি১১ পার্টনার',
    'কমিশন আয়',
    'অনলাইন আয়',
  ],
  cricket: [
    'cricket betting',
    'IPL betting',
    'T20 betting',
    'live cricket betting',
    'cricket match betting',
  ],
  financial: [
    'instant payout',
    'commission payment',
    'revenue share',
    'passive income',
    'affiliate income',
  ],
  geographic: [
    'Bangladesh betting',
    'India betting',
    'South Asia betting',
    'Bengali betting platform',
  ],
};

/**
 * Generate FAQ structured data
 */
export function generateFAQSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Generate HowTo structured data
 */
export function generateHowToSchema(
  name: string,
  description: string,
  steps: { name: string; text: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

