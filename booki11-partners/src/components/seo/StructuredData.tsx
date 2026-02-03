/**
 * Structured Data (JSON-LD) Component for SEO
 * Provides rich snippets for search engines
 */

interface StructuredDataProps {
  type?: 'organization' | 'website' | 'article' | 'breadcrumb' | 'affiliate';
  data?: Record<string, any>;
}

export function StructuredData({ type = 'organization', data }: StructuredDataProps) {
  const getStructuredData = () => {
    const baseUrl = 'https://booki11partners.com';

    switch (type) {
      case 'organization':
        return {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Booki11 Partners',
          url: baseUrl,
          logo: `${baseUrl}/logo.svg`,
          description:
            'Leading cricket betting affiliate program offering up to 50% commission with instant payouts.',
          foundingDate: '2024',
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'Customer Support',
            email: 'support@booki11partners.com',
            availableLanguage: ['English', 'Bengali'],
          },
          sameAs: [
            // Add social media links when available
          ],
        };

      case 'website':
        return {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Booki11 Partners',
          url: baseUrl,
          description:
            'Join Booki11 Partners affiliate program and earn commission from cricket betting.',
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${baseUrl}/search?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        };

      case 'affiliate':
        return {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Booki11 Partners - Cricket Betting Affiliate Program',
          url: baseUrl,
          description:
            'Join our affiliate program and earn up to 50% commission on cricket betting. Instant payouts, dedicated support, and transparent tracking.',
          about: {
            '@type': 'Thing',
            name: 'Affiliate Marketing',
            description: 'Cricket Betting Affiliate Program',
          },
          mainEntity: {
            '@type': 'Product',
            name: 'Booki11 Partners Affiliate Program',
            description:
              'Earn commission by promoting cricket betting platform. Up to 50% revenue share with instant payouts.',
            brand: {
              '@type': 'Brand',
              name: 'Booki11',
            },
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'BDT',
              availability: 'https://schema.org/InStock',
              description: 'Free to join, earn up to 50% commission',
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: '4.8',
              reviewCount: '250',
              bestRating: '5',
              worstRating: '1',
            },
          },
        };

      case 'article':
        return {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: data?.title || 'Booki11 Partners Article',
          description: data?.description || '',
          image: data?.image || `${baseUrl}/og-image.png`,
          datePublished: data?.publishedDate || new Date().toISOString(),
          dateModified: data?.modifiedDate || new Date().toISOString(),
          author: {
            '@type': 'Organization',
            name: 'Booki11 Partners',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Booki11 Partners',
            logo: {
              '@type': 'ImageObject',
              url: `${baseUrl}/logo.svg`,
            },
          },
        };

      case 'breadcrumb':
        return {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: data?.breadcrumbs?.map((item: any, index: number) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: `${baseUrl}${item.url}`,
          })) || [],
        };

      default:
        return null;
    }
  };

  const structuredData = getStructuredData();

  if (!structuredData) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData),
      }}
    />
  );
}

/**
 * Multiple Structured Data Component
 * Renders multiple JSON-LD schemas on a single page
 */
export function MultipleStructuredData({ schemas }: { schemas: StructuredDataProps[] }) {
  return (
    <>
      {schemas.map((schema, index) => (
        <StructuredData key={index} {...schema} />
      ))}
    </>
  );
}

