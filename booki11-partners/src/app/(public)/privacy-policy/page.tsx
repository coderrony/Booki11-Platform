import { Metadata } from 'next';

/**
 * Privacy Policy Page Component
 * 
 * Renders a comprehensive privacy policy page with professional content
 * covering data collection, usage, protection, and user rights.
 * Styled with proper container classes for responsive layout.
 */

export const metadata: Metadata = {
  title: 'Privacy Policy - Data Protection',
  description: 'Booki11 Partners Privacy Policy. Learn how we collect, use, and protect your personal information. GDPR compliant with secure data handling practices.',
  keywords: [
    'privacy policy',
    'data protection',
    'GDPR compliance',
    'personal information',
    'data security',
  ],
  alternates: {
    canonical: 'https://booki11partners.com/privacy-policy',
  },
  openGraph: {
    title: 'Privacy Policy - Booki11 Partners',
    description: 'Learn how Booki11 Partners protects your personal information and ensures data security.',
    url: 'https://booki11partners.com/privacy-policy',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Partners Privacy Policy',
      },
    ],
  },
};

function PrivacyPolicy() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="max-w-none">
        {/* Header Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-4">Privacy Policy</h1>
          <p className="text-gray-300">
            <strong>Last updated:</strong> {new Date().toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        {/* Introduction */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">1. Introduction</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            This Privacy Policy describes how we collect, use, and protect your personal information 
            when you use our services. We are committed to protecting your privacy and ensuring 
            the security of your personal data in accordance with applicable data protection laws.
          </p>
          <p className="text-gray-300 leading-relaxed">
            By using our services, you agree to the collection and use of information in accordance 
            with this Privacy Policy.
          </p>
        </section>

        {/* Information We Collect */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">2. Information We Collect</h2>
          
          <h3 className="text-xl font-medium text-gray-200 mb-3">2.1 Personal Information</h3>
          <p className="text-gray-300 leading-relaxed mb-4">
            We may collect the following types of personal information:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>Name and contact information (email address, phone number)</li>
            <li>Account credentials and authentication information</li>
            <li>Profile information and preferences</li>
            <li>Communication records and correspondence</li>
            <li>Payment and billing information (processed securely through third-party providers)</li>
          </ul>

          <h3 className="text-xl font-medium text-gray-200 mb-3">2.2 Technical Information</h3>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>IP address and device information</li>
            <li>Browser type and version</li>
            <li>Operating system and platform</li>
            <li>Usage data and analytics</li>
            <li>Cookies and similar tracking technologies</li>
          </ul>
        </section>

        {/* How We Use Information */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">3. How We Use Your Information</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            We use your personal information for the following purposes:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>To provide and maintain our services</li>
            <li>To process transactions and manage your account</li>
            <li>To communicate with you about our services</li>
            <li>To improve our services and user experience</li>
            <li>To comply with legal obligations</li>
            <li>To protect our rights and prevent fraud</li>
            <li>To send you marketing communications (with your consent)</li>
          </ul>
        </section>

        {/* Information Sharing */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">4. Information Sharing and Disclosure</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            We do not sell, trade, or rent your personal information to third parties. We may share 
            your information in the following circumstances:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>With service providers who assist us in operating our business</li>
            <li>When required by law or to respond to legal processes</li>
            <li>To protect our rights, property, or safety, or that of our users</li>
            <li>In connection with a business transaction (merger, acquisition, etc.)</li>
            <li>With your explicit consent</li>
          </ul>
        </section>

        {/* Data Security */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">5. Data Security</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            We implement appropriate technical and organizational measures to protect your personal 
            information against unauthorized access, alteration, disclosure, or destruction. These 
            measures include:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>Encryption of sensitive data in transit and at rest</li>
            <li>Regular security assessments and updates</li>
            <li>Access controls and authentication mechanisms</li>
            <li>Employee training on data protection practices</li>
            <li>Secure data centers and infrastructure</li>
          </ul>
        </section>

        {/* Data Retention */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">6. Data Retention</h2>
          <p className="text-gray-300 leading-relaxed">
            We retain your personal information only for as long as necessary to fulfill the purposes 
            outlined in this Privacy Policy, comply with legal obligations, resolve disputes, and 
            enforce our agreements. When we no longer need your information, we will securely delete 
            or anonymize it.
          </p>
        </section>

        {/* Your Rights */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">7. Your Rights</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            Depending on your location, you may have the following rights regarding your personal information:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li><strong className="text-white">Access:</strong> Request access to your personal information</li>
            <li><strong className="text-white">Rectification:</strong> Request correction of inaccurate information</li>
            <li><strong className="text-white">Erasure:</strong> Request deletion of your personal information</li>
            <li><strong className="text-white">Portability:</strong> Request transfer of your data to another service</li>
            <li><strong className="text-white">Objection:</strong> Object to certain processing of your information</li>
            <li><strong className="text-white">Restriction:</strong> Request limitation of processing</li>
          </ul>
          <p className="text-gray-300 leading-relaxed">
            To exercise these rights, please contact us using the information provided below.
          </p>
        </section>

        {/* Cookies */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">8. Cookies and Tracking Technologies</h2>
          <p className="text-gray-300 leading-relaxed mb-4">
            We use cookies and similar tracking technologies to enhance your experience on our website. 
            Cookies are small data files stored on your device that help us:
          </p>
          <ul className="list-disc pl-6 text-gray-300 mb-4 space-y-2">
            <li>Remember your preferences and settings</li>
            <li>Analyze website traffic and usage patterns</li>
            <li>Provide personalized content and advertisements</li>
            <li>Improve our services and user experience</li>
          </ul>
          <p className="text-gray-300 leading-relaxed">
            You can control cookies through your browser settings, but disabling cookies may affect 
            the functionality of our services.
          </p>
        </section>

        {/* Third-Party Links */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">9. Third-Party Links</h2>
          <p className="text-gray-300 leading-relaxed">
            Our services may contain links to third-party websites or services. We are not responsible 
            for the privacy practices or content of these third parties. We encourage you to review 
            the privacy policies of any third-party sites you visit.
          </p>
        </section>

        {/* Children's Privacy */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">10. Children&apos;s Privacy</h2>
          <p className="text-gray-300 leading-relaxed">
            Our services are not intended for children under the age of 13. We do not knowingly 
            collect personal information from children under 13. If we become aware that we have 
            collected personal information from a child under 13, we will take steps to delete 
            such information promptly.
          </p>
        </section>

        {/* Changes to Policy */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-100 mb-4">11. Changes to This Privacy Policy</h2>
          <p className="text-gray-300 leading-relaxed">
            We may update this Privacy Policy from time to time to reflect changes in our practices 
            or applicable laws. We will notify you of any material changes by posting the updated 
            policy on our website and updating the &quot;Last updated&quot; date. Your continued use of our 
            services after such changes constitutes acceptance of the updated policy.
          </p>
        </section>

   
        {/* Footer */}
        <div className="border-t border-gray-700 pt-6 mt-8">
          <p className="text-sm text-gray-400 text-center">
            This Privacy Policy is effective as of the date last updated above and will remain in effect 
            except with respect to any changes in its provisions in the future.
          </p>
        </div>
      </div>
    </div>
  );
}

export default PrivacyPolicy;