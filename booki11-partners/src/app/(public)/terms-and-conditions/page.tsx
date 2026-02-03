import { Metadata } from 'next';

/**
 * Terms and Conditions Page Component
 * 
 * Comprehensive legal terms and conditions page for the Booki11 Partners program
 * Covers all aspects of partnership, commission structure, responsibilities, and legal requirements
 */

export const metadata: Metadata = {
  title: 'Terms and Conditions - Partner Agreement',
  description: 'Booki11 Partners Terms and Conditions. Complete legal agreement covering partnership terms, commission structure, payment terms, and responsibilities.',
  keywords: [
    'terms and conditions',
    'partner agreement',
    'affiliate terms',
    'commission terms',
    'legal agreement',
  ],
  alternates: {
    canonical: 'https://booki11partners.com/terms-and-conditions',
  },
  openGraph: {
    title: 'Terms and Conditions - Booki11 Partners',
    description: 'Complete terms and conditions for the Booki11 Partners affiliate program.',
    url: 'https://booki11partners.com/terms-and-conditions',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Partners Terms and Conditions',
      },
    ],
  },
};

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900">
      <div className="container mx-auto px-4 py-16 max-w-5xl">
        
        {/* Header Section */}
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 mb-4">
            Terms and Conditions
          </h1>
          <p className="text-gray-300 text-lg">
            <strong className="text-white">Last updated:</strong>{' '}
            {new Date().toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        {/* Content Container */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-8 md:p-12 border border-gray-700 space-y-8">
          
          {/* 1. Introduction */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">1. Introduction and Acceptance</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                Welcome to the Booki11 Partners Affiliate Program (the &quot;Program&quot;). These Terms and Conditions 
                (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;Partner,&quot; &quot;Affiliate,&quot; or &quot;you&quot;) 
                and Booki11 Partners (&quot;we,&quot; &quot;us,&quot; or &quot;Company&quot;) regarding your participation in our affiliate program.
              </p>
              <p>
                By registering for, accessing, or using the Program, you acknowledge that you have read, understood, 
                and agree to be bound by these Terms. If you do not agree to these Terms, you must not participate 
                in the Program.
              </p>
            </div>
          </section>

          {/* 2. Eligibility */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">2. Eligibility Requirements</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>To participate in the Program, you must meet the following requirements:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Be at least 18 years of age or the age of majority in your jurisdiction</li>
                <li>Have the legal capacity to enter into binding contracts</li>
                <li>Own or operate a legitimate website, app, or social media presence</li>
                <li>Comply with all applicable laws and regulations in your jurisdiction</li>
                <li>Not be located in any restricted or prohibited territory</li>
                <li>Provide accurate and complete registration information</li>
              </ul>
              <p>
                We reserve the right to reject any application or terminate any partnership at our sole discretion 
                if we determine that you do not meet these requirements.
              </p>
            </div>
          </section>

          {/* 3. Partner Obligations */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">3. Partner Obligations and Conduct</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>As a Partner in our Program, you agree to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Promote Booki11 services in a professional, ethical, and legal manner</li>
                <li>Use only approved marketing materials and tracking links provided by us</li>
                <li>Accurately represent our services without false or misleading claims</li>
                <li>Comply with all applicable advertising and marketing laws</li>
                <li>Not engage in spam, fraud, or deceptive marketing practices</li>
                <li>Not bid on our trademarked terms in paid search campaigns</li>
                <li>Not engage in cookie stuffing or other fraudulent tracking methods</li>
                <li>Not promote to minors or in jurisdictions where online betting is illegal</li>
                <li>Maintain the confidentiality of your account credentials</li>
                <li>Promptly notify us of any unauthorized use of your account</li>
              </ul>
            </div>
          </section>

          {/* 4. Commission Structure */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">4. Commission Structure and Payments</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.1 Commission Rates</h3>
              <p>
                Partners earn commissions based on the revenue generated by referred customers. Commission rates 
                are tiered and may vary based on performance, volume, and other factors as determined by us.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.2 Payment Terms</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Commissions are calculated monthly and paid within 15 business days of month-end</li>
                <li>Minimum payout threshold is $100 USD or equivalent</li>
                <li>Payment methods include bank transfer, e-wallets, and other approved methods</li>
                <li>All payment processing fees are the responsibility of the Partner</li>
                <li>Commissions from fraudulent or reversed transactions will be deducted</li>
              </ul>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.3 Commission Adjustments</h3>
              <p>
                We reserve the right to adjust, withhold, or reclaim commissions in cases of fraud, policy 
                violations, chargebacks, or if referred customers are found to be in violation of our terms.
              </p>
            </div>
          </section>

          {/* 5. Tracking and Reporting */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">5. Tracking and Reporting</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                We provide Partners with access to a real-time tracking and reporting dashboard. While we strive 
                for accuracy, we do not guarantee the absolute accuracy of tracking data. In case of discrepancies, 
                our internal tracking system will be considered the authoritative source.
              </p>
              <p>
                Partners must use only the tracking links provided by us. Any attempts to manipulate or circumvent 
                our tracking system will result in immediate termination and forfeiture of commissions.
              </p>
            </div>
          </section>

          {/* 6. Intellectual Property */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">6. Intellectual Property Rights</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                All trademarks, logos, brand names, and promotional materials provided by us remain our exclusive 
                property. By participating in the Program, you are granted a limited, non-exclusive, revocable 
                license to use these materials solely for the purpose of promoting Booki11 services.
              </p>
              <p>
                You may not modify, reproduce, or create derivative works from our intellectual property without 
                prior written consent. This license terminates immediately upon termination of your partnership.
              </p>
            </div>
          </section>

          {/* 7. Prohibited Activities */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">7. Prohibited Activities</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>Partners are strictly prohibited from:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Engaging in any form of fraudulent or deceptive practices</li>
                <li>Generating fake leads or incentivizing fraudulent sign-ups</li>
                <li>Using automated systems or bots to generate traffic or conversions</li>
                <li>Promoting to self-excluded or underage individuals</li>
                <li>Making false claims about winning odds, guarantees, or results</li>
                <li>Engaging in negative SEO or defaming competitors</li>
                <li>Violating any applicable gambling, advertising, or marketing laws</li>
                <li>Promoting in jurisdictions where our services are restricted</li>
                <li>Using our brand in domain names without authorization</li>
              </ul>
              <p className="text-yellow-400 font-medium">
                Violation of these prohibitions will result in immediate termination and potential legal action.
              </p>
            </div>
          </section>

          {/* 8. Term and Termination */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">8. Term and Termination</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">8.1 Term</h3>
              <p>
                This agreement begins upon your acceptance and continues until terminated by either party.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">8.2 Termination by Partner</h3>
              <p>
                You may terminate this agreement at any time by providing 30 days written notice. You will be 
                entitled to commissions earned up to the termination date, subject to the minimum payout threshold.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">8.3 Termination by Company</h3>
              <p>
                We may terminate this agreement immediately without notice if you violate these Terms or for any 
                reason at our sole discretion. Upon termination, you must immediately cease all promotional activities 
                and remove all of our marketing materials.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">8.4 Effect of Termination</h3>
              <p>
                Upon termination, you will forfeit any unpaid commissions below the minimum threshold. We reserve 
                the right to withhold final payment for 90 days to account for any potential reversals or adjustments.
              </p>
            </div>
          </section>

          {/* 9. Limitation of Liability */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">9. Limitation of Liability</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                To the maximum extent permitted by law, Booki11 Partners shall not be liable for any indirect, 
                incidental, consequential, or punitive damages arising from your participation in the Program, 
                including but not limited to loss of profits, data, or business opportunities.
              </p>
              <p>
                Our total liability to you for all claims arising from this agreement shall not exceed the total 
                commissions paid to you in the 12 months preceding the claim.
              </p>
            </div>
          </section>

          {/* 10. Indemnification */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">10. Indemnification</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                You agree to indemnify, defend, and hold harmless Booki11 Partners and its officers, directors, 
                employees, and agents from any claims, damages, losses, or expenses (including legal fees) arising 
                from your breach of these Terms, your promotional activities, or your violation of any laws or 
                third-party rights.
              </p>
            </div>
          </section>

          {/* 11. Confidentiality */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">11. Confidentiality</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                You agree to maintain the confidentiality of any proprietary or confidential information disclosed 
                to you in connection with the Program, including but not limited to commission structures, business 
                strategies, and customer data. This obligation survives termination of this agreement.
              </p>
            </div>
          </section>

          {/* 12. Modifications */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">12. Modifications to Terms</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                We reserve the right to modify these Terms at any time. We will notify you of material changes 
                via email or through your Partner dashboard. Your continued participation in the Program after 
                such notification constitutes acceptance of the modified Terms.
              </p>
            </div>
          </section>

          {/* 13. Governing Law */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">13. Governing Law and Dispute Resolution</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                These Terms shall be governed by and construed in accordance with the laws of [Jurisdiction], 
                without regard to its conflict of law provisions. Any disputes arising from these Terms shall 
                be resolved through binding arbitration in accordance with the rules of [Arbitration Body].
              </p>
            </div>
          </section>

          {/* 14. General Provisions */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">14. General Provisions</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">14.1 Entire Agreement</h3>
              <p>
                These Terms constitute the entire agreement between you and Booki11 Partners regarding the Program 
                and supersede all prior agreements and understandings.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">14.2 Severability</h3>
              <p>
                If any provision of these Terms is found to be invalid or unenforceable, the remaining provisions 
                shall remain in full force and effect.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">14.3 No Waiver</h3>
              <p>
                Our failure to enforce any provision of these Terms shall not constitute a waiver of that provision 
                or any other provision.
              </p>
              
              <h3 className="text-xl font-semibold text-white mt-6 mb-3">14.4 Relationship</h3>
              <p>
                You are an independent contractor. Nothing in these Terms creates a partnership, joint venture, 
                employment, or agency relationship between you and Booki11 Partners.
              </p>
            </div>
          </section>

          {/* Contact Information */}
          <section>
            <h2 className="text-2xl font-bold text-yellow-400 mb-4">15. Contact Information</h2>
            <div className="text-gray-300 leading-relaxed space-y-4">
              <p>
                If you have any questions about these Terms, please contact us at:
              </p>
              <div className="bg-gray-900/50 rounded-xl p-6 space-y-2">
                <p><strong className="text-white">Email:</strong> support@booki11partners.com</p>
                <p><strong className="text-white">Telegram:</strong> @booki11partners</p>
              </div>
            </div>
          </section>
        </div>

        {/* Acceptance Notice */}
        <div className="mt-8 bg-gradient-to-br from-yellow-500/10 to-orange-500/10 backdrop-blur-sm rounded-xl p-6 border border-yellow-500/30">
          <p className="text-gray-300 text-center">
            <strong className="text-white">By using the Booki11 Partners Program, you acknowledge that you have read, 
            understood, and agree to be bound by these Terms and Conditions.</strong>
          </p>
        </div>
      </div>
    </div>
  );
}