import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AboutUsContactLink, LegalBulletList, LegalPageShell, LegalSection } from "./LegalPageShell";

const userSubmissionWarranties = [
  "You own or have the right to submit the content",
  "The content does not violate the rights of any third party",
  "The content does not infringe intellectual property or privacy rights",
];

const acceptableUseProhibited = [
  "Post or transmit unlawful, abusive, defamatory, obscene, offensive, or harmful content",
  "Violate any local, national, or international law or regulation",
  "Misrepresent your identity or affiliation with another person or entity",
  "Send spam, unauthorized promotions, junk mail, or unsolicited advertising",
  "Upload viruses, malware, or harmful code that may disrupt Website functionality",
  "Interfere with Website security, operations, or services",
];

const disclaimerWarranties = [
  "Merchantability",
  "Fitness for a particular purpose",
  "Accuracy or completeness of content",
  "Non-infringement",
  "Security or uninterrupted Website operation",
];

const liabilityExclusions = [
  "Your use or inability to use the Website",
  "Errors, inaccuracies, or interruptions on the Website",
  "Reliance on Website content or information",
  "Unauthorized access to Website systems or data",
];

const thirdPartyNotResponsible = [
  "Their content",
  "Their privacy practices",
  "Their availability",
  "Any products, services, or materials offered through them",
];

const indemnificationCauses = [
  "Your use of the Website",
  "Your breach of these Terms",
  "Your violation of any law or third-party rights",
  "Your submitted content or actions on the Website",
];

export function TermsOfService() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Terms of Service | DavaoLand Connect";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <LegalPageShell
      eyebrow="Legal"
      title="Terms of Service"
      effectiveDate="January 15, 2018"
      lastUpdated="January 1, 2026"
      intro={
        <>
          <p>
            Welcome to www.davaoland.ph (the “Website”), owned and operated by DavaoLand Connect (“Company,” “we,” “our,”
            or “us”). These Terms of Service (“Terms”) set out the rules and conditions for using our Website and
            services.
          </p>
          <p>
            By visiting, browsing, or using this Website, you acknowledge that you have read, understood, and agreed to
            these Terms. If you do not agree, please discontinue use of the Website. Please also review our{" "}
            <Link
              to="/privacy-policy"
              className="font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-600"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </>
      }
    >
      <LegalSection id="agreement" title="1. Agreement to Terms">
        <p>
          By accessing or using Davaoland.ph, you confirm that you accept and agree to be legally bound by these Terms.
          If you do not agree with any part of these Terms, you must not use the Website.
        </p>
        <p>
          We may update or revise these Terms from time to time at our sole discretion. Any changes will be posted on
          this page along with the revised effective date. Continued use of the Website after updates are published means
          you accept the modified Terms.
        </p>
      </LegalSection>

      <LegalSection id="intellectual-property" title="2. Ownership and Intellectual Property">
        <h3 className="text-base font-semibold text-brand-900">2.1 Copyright Protection</h3>
        <p>
          All materials available on this Website, including but not limited to text, graphics, logos, designs, images,
          layout, software, and other content, are the exclusive property of DavaoLand Connect or its licensors and are
          protected by copyright and applicable intellectual property laws.
        </p>
        <p>
          You may view, download, or print portions of the Website solely for personal, informational, or legitimate
          business use related to DavaoLand Connect. Any unauthorized copying, reproduction, distribution, modification,
          republication, or commercial use of Website materials without prior written permission is strictly
          prohibited.
        </p>
        <h3 className="text-base font-semibold text-brand-900">2.2 Trademarks</h3>
        <p>
          All trademarks, service marks, logos, trade names, and branding elements displayed on the Website are owned by
          DavaoLand Connect or used with proper authorization. You may not use, reproduce, display, or distribute any of
          these marks without our prior written consent.
        </p>
      </LegalSection>

      <LegalSection id="user-content" title="3. User Content and Submissions">
        <p>
          If you submit or upload content to the Website, including but not limited to reviews, comments, suggestions,
          feedback, photos, videos, or other materials (“User Submissions”), you grant DavaoLand Connect a
          non-exclusive, perpetual, irrevocable, worldwide, royalty-free license to use, reproduce, publish, adapt,
          modify, distribute, display, and create derivative works from such content in any media format now existing or
          developed in the future.
        </p>
        <p>By providing User Submissions, you represent and warrant that:</p>
        <LegalBulletList items={userSubmissionWarranties} />
      </LegalSection>

      <LegalSection id="acceptable-use" title="4. Acceptable Use of the Website">
        <p>When using this Website, you agree not to:</p>
        <LegalBulletList items={acceptableUseProhibited} />
        <p>
          We reserve the right to suspend or terminate access to users who violate these rules without prior notice.
        </p>
      </LegalSection>

      <LegalSection id="disclaimer" title="5. Disclaimer of Warranties">
        <p>
          This Website and all content, services, and information provided through it are offered on an “as is” and “as
          available” basis without any warranties of any kind, whether express or implied.
        </p>
        <p>To the fullest extent permitted by law, DavaoLand Connect disclaims all warranties, including but not limited to:</p>
        <LegalBulletList items={disclaimerWarranties} />
        <p>
          We do not guarantee that the Website will always be available, error-free, secure, or free from harmful
          components such as viruses.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="6. Limitation of Liability">
        <p>
          To the maximum extent permitted by applicable law, DavaoLand Connect, its affiliates, officers, employees,
          agents, and partners shall not be liable for any direct, indirect, incidental, consequential, punitive, or
          special damages arising from:
        </p>
        <LegalBulletList items={liabilityExclusions} />
        <p>This limitation applies regardless of the legal theory under which a claim is made.</p>
      </LegalSection>

      <LegalSection id="third-party-links" title="7. Third-Party Links">
        <p>
          The Website may include links to third-party websites or services for convenience or informational purposes.
          DavaoLand Connect does not control, monitor, or endorse these external websites and is not responsible for:
        </p>
        <LegalBulletList items={thirdPartyNotResponsible} />
        <p>
          Your use of third-party websites is at your own risk, and you should review their applicable policies before
          engaging with them.
        </p>
      </LegalSection>

      <LegalSection id="indemnification" title="8. Indemnification">
        <p>
          You agree to defend, indemnify, and hold harmless DavaoLand Connect, its owners, officers, employees,
          affiliates, and agents from any claims, losses, liabilities, damages, costs, or expenses, including legal fees,
          resulting from:
        </p>
        <LegalBulletList items={indemnificationCauses} />
      </LegalSection>

      <LegalSection id="termination" title="9. Suspension or Termination">
        <p>
          We reserve the right, at our sole discretion, to suspend, restrict, or permanently terminate your access to
          the Website at any time without prior notice if we believe you have violated these Terms or engaged in conduct
          harmful to the Website or other users. Upon termination, your right to use the Website ends immediately.
        </p>
      </LegalSection>

      <LegalSection id="governing-law" title="10. Governing Law and Jurisdiction">
        <p>
          These Terms shall be governed by and interpreted in accordance with the laws of the Republic of the
          Philippines, without regard to conflict of law principles.
        </p>
        <p>
          Any dispute, legal action, or proceeding arising from these Terms or your use of the Website shall be filed
          exclusively in the courts located in Davao City, Philippines, and you consent to the jurisdiction of such
          courts.
        </p>
      </LegalSection>

      <LegalSection id="severability" title="11. Severability">
        <p>
          If any provision of these Terms is found by a court of competent jurisdiction to be invalid, illegal, or
          unenforceable, the remaining provisions shall continue in full force and effect.
        </p>
      </LegalSection>

      <LegalSection id="entire-agreement" title="12. Entire Agreement">
        <p>
          These Terms constitute the complete agreement between you and DavaoLand Connect regarding your use of the
          Website and supersede any prior agreements, communications, or understandings, whether written or oral,
          relating to the same subject matter.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="13. Contact Information">
        <AboutUsContactLink />
      </LegalSection>
    </LegalPageShell>
  );
}
