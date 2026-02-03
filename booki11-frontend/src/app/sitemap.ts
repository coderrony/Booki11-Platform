import { MetadataRoute } from 'next';

/**
 * Dynamic Sitemap Generation for Booki11 Platform
 * Helps search engines discover all pages
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://booki11.com';
  const currentDate = new Date();

  // Static pages with their priorities and update frequencies
  const staticPages = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'hourly' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/matches`,
      lastModified: currentDate,
      changeFrequency: 'hourly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/how-it-works`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
    {
      url: `${baseUrl}/responsible-gaming`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms-conditions`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/security`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
  ];

  // You can fetch dynamic pages (matches) from your API
  // Example:
  // try {
  //   const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/matches/active`);
  //   const matches = await response.json();
  //   
  //   const matchPages = matches.data?.map((match: any) => ({
  //     url: `${baseUrl}/${match.slug}`,
  //     lastModified: new Date(match.updatedAt),
  //     changeFrequency: 'hourly' as const,
  //     priority: 0.8,
  //   })) || [];
  //   
  //   return [...staticPages, ...matchPages];
  // } catch (error) {
  //   console.error('Error fetching matches for sitemap:', error);
  // }

  return staticPages;
}

