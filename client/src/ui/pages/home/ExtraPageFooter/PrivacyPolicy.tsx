import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AboutUsContactLink, LegalBulletList, LegalPageShell, LegalSection } from "./LegalPageShell";

const personalInfoItems = [
  "Full name",
  "Email address",
  "Mobile or telephone number",
  "Home or mailing address",
  "Other contact information you choose to provide",
];

const collectWhenItems = [
  "Submit inquiries through contact forms",
  "Register for an account",
  "Request property information",
  "Subscribe to updates or newsletters",
  "Communicate with our team",
];

const logDataItems = [
  "Internet Protocol (IP) address",
  "Browser type and browser version",
  "Device information",
  "Pages visited on our website",
  "Date and time of your visit",
  "Duration spent on pages",
  "Referring websites or links",
  "Other analytical statistics",
];

const useInfoItems = [
  "To operate and maintain our website",
  "To respond to inquiries and requests",
  "To improve website performance and user experience",
  "To provide customer support",
  "To send updates regarding services or website changes",
  "To analyze user activity and website traffic",
  "To identify, prevent, and resolve technical problems",
  "To improve security and prevent unauthorized activity",
  "To manage communication between users and our company",
];

const serviceProviderTasks = [
  "Website hosting",
  "Technical support",
  "Analytics and reporting",
  "Email communication",
  "Customer support systems",
  "Security monitoring",
];

const legalDisclosureReasons = [
  "Comply with legal obligations",
  "Respond to lawful government requests",
  "Protect our rights and property",
  "Prevent fraud or security threats",
  "Investigate violations of our policies",
  "Protect the safety of users or the public",
];

const securityMeasures = [
  "Secure website technologies",
  "Restricted data access",
  "System monitoring",
  "Data protection procedures",
  "Security software and safeguards",
];

const privacyRights = [
  { title: "Right to Access", body: "You may request access to the personal information we hold about you." },
  {
    title: "Right to Correction",
    body: "You may request corrections to inaccurate or incomplete information.",
  },
  {
    title: "Right to Deletion",
    body: "You may request deletion of your personal information, subject to legal and operational obligations.",
  },
  { title: "Right to Object", body: "You may object to certain types of processing involving your personal data." },
  {
    title: "Right to Data Portability",
    body: "You may request a copy of your information in a structured and commonly used format.",
  },
];

const retentionReasons = [
  "To comply with legal obligations",
  "To resolve disputes",
  "To enforce agreements",
  "To improve our services",
  "To maintain business records",
];

const thirdPartyNotResponsible = [
  "Third-party website content",
  "Privacy practices of external websites",
  "Third-party policies",
  "Services or products offered by external providers",
];

export function PrivacyPolicy() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Privacy Policy | DavaoLand Connect";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  return (
    <LegalPageShell
      eyebrow="Legal"
      title="Privacy Policy"
      effectiveDate="January 15, 2018"
      lastUpdated="January 1, 2026"
      intro={
        <>
          <p>
            DavaoLand Connect values your privacy and is committed to protecting your personal information whenever you
            use our website, services, or communicate with us online. This Privacy Policy explains how we collect, use,
            manage, and safeguard your information when you visit our website at www.DavaoLand.ph.
          </p>
          <p>
            By accessing or using our website, you acknowledge and agree to the practices outlined in this Privacy
            Policy. If you disagree with any part of this policy, we recommend discontinuing your use of the website and
            related services.
          </p>
          <p>
            This Privacy Policy should also be read together with our{" "}
            <Link
              to="/terms-of-service"
              className="font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-600"
            >
              Terms of Service
            </Link>
            . Any terms not specifically defined in this document shall have the same meaning provided in those Terms.
          </p>
        </>
      }
    >
      <LegalSection id="information-we-collect" title="1. Information We Collect">
        <p>
          We collect certain information to provide better services, improve website functionality, and communicate
          effectively with our users.
        </p>
        <h3 className="text-base font-semibold text-brand-900">1.1 Personal Information</h3>
        <p>
          While using our website, you may voluntarily provide personal details that can identify or contact you. This
          information may include:
        </p>
        <LegalBulletList items={personalInfoItems} />
        <p>We may collect this information when you:</p>
        <LegalBulletList items={collectWhenItems} />
        <p>
          The information you provide helps us respond to your requests, improve our services, and maintain
          communication regarding your transactions or inquiries.
        </p>
        <h3 className="text-base font-semibold text-brand-900">1.2 Usage and Log Information</h3>
        <p>
          Whenever you visit our website, certain information is automatically collected through your browser or device.
          This data is commonly referred to as “Log Data.” Log Data may include:
        </p>
        <LegalBulletList items={logDataItems} />
        <p>
          This information helps us understand user behavior, improve website performance, identify technical issues,
          and enhance overall user experience.
        </p>
        <h3 className="text-base font-semibold text-brand-900">1.3 Cookies and Similar Technologies</h3>
        <p>
          Our website uses cookies and related tracking technologies to improve user experience and website
          functionality. Cookies are small data files stored on your device that help websites recognize returning
          visitors and remember certain preferences.
        </p>
        <p>We may use the following types of cookies:</p>
        <p>
          <strong className="text-brand-900">Session Cookies</strong> — These cookies help operate essential parts of
          the website and are automatically removed after you close your browser.
        </p>
        <p>
          <strong className="text-brand-900">Preference Cookies</strong> — Preference cookies remember your settings and
          preferences to provide a more personalized browsing experience.
        </p>
        <p>
          <strong className="text-brand-900">Security Cookies</strong> — Security cookies help protect our website,
          users, and systems against unauthorized access and security threats.
        </p>
        <p>
          You may choose to disable cookies through your browser settings. However, doing so may affect some features
          and functionality of our website.
        </p>
      </LegalSection>

      <LegalSection id="how-we-use" title="2. How We Use Your Information">
        <p>
          The information we collect is used to operate our business effectively and provide users with reliable
          services. We may use your information for the following purposes:
        </p>
        <LegalBulletList items={useInfoItems} />
        <p>
          We only use collected information for legitimate business purposes and in accordance with applicable laws and
          regulations.
        </p>
      </LegalSection>

      <LegalSection id="sharing" title="3. Sharing and Disclosure of Information">
        <p>
          DavaoLand Connect respects your privacy and does not sell or rent your personal information to third parties.
          However, there are limited situations where we may share your information as outlined below.
        </p>
        <h3 className="text-base font-semibold text-brand-900">Service Providers</h3>
        <p>
          We may work with trusted third-party companies and service providers that assist us in operating our website
          and services. These providers may help with:
        </p>
        <LegalBulletList items={serviceProviderTasks} />
        <p>
          These third parties are only granted access to information necessary to perform their assigned tasks and are
          required to keep your information confidential.
        </p>
        <h3 className="text-base font-semibold text-brand-900">Legal Requirements</h3>
        <p>We may disclose personal information when required by law or when we believe disclosure is necessary to:</p>
        <LegalBulletList items={legalDisclosureReasons} />
        <p>Any disclosure will only occur when legally permitted or required.</p>
      </LegalSection>

      <LegalSection id="data-protection" title="4. Data Protection and Security">
        <p>
          Protecting your information is important to us. We implement commercially reasonable security measures
          designed to protect personal data from unauthorized access, misuse, disclosure, or destruction. Our security
          efforts may include:
        </p>
        <LegalBulletList items={securityMeasures} />
        <p>
          Although we strive to use reliable and updated security measures, no online system or method of electronic
          storage is completely secure. Because of this, we cannot guarantee absolute security of information
          transmitted over the internet. Users are encouraged to take precautions when sharing sensitive information
          online.
        </p>
      </LegalSection>

      <LegalSection id="third-party-links" title="5. Third-Party Links">
        <p>
          Our website may include links to third-party websites, services, or external platforms that are not owned or
          controlled by DavaoLand Connect. If you click on a third-party link, you may be redirected to another website.
          We strongly encourage users to review the privacy policies of every external website they visit.
        </p>
        <p>We are not responsible for:</p>
        <LegalBulletList items={thirdPartyNotResponsible} />
        <p>Your interactions with third-party websites are governed by their own policies and terms.</p>
      </LegalSection>

      <LegalSection id="privacy-rights" title="6. Your Privacy Rights">
        <p>
          Depending on your location and applicable laws, you may have certain rights regarding your personal
          information. These rights may include:
        </p>
        <ul className="space-y-3">
          {privacyRights.map((right) => (
            <li key={right.title}>
              <p className="font-semibold text-brand-900">{right.title}</p>
              <p className="mt-1">{right.body}</p>
            </li>
          ))}
        </ul>
        <p>
          To exercise any of these rights, you may contact us through the communication channels on our About Us page.
          We may require verification of identity before processing requests involving personal information.
        </p>
      </LegalSection>

      <LegalSection id="retention" title="7. Retention of Information">
        <p>
          We retain personal information only for as long as necessary to fulfill the purposes described in this Privacy
          Policy. Information may also be retained:
        </p>
        <LegalBulletList items={retentionReasons} />
        <p>
          When personal information is no longer required, we will take reasonable steps to securely delete or anonymize
          it.
        </p>
      </LegalSection>

      <LegalSection id="children" title="8. Children’s Privacy">
        <p>Our website and services are not intended for individuals under the age of 13.</p>
        <p>
          We do not knowingly collect personal information from children. If we become aware that personal information
          from a child has been submitted without parental consent, we will take steps to remove such information
          promptly. Parents or guardians who believe their child may have provided personal information may contact us
          through our About Us page.
        </p>
      </LegalSection>

      <LegalSection id="updates" title="9. Updates to This Privacy Policy">
        <p>We reserve the right to update or modify this Privacy Policy at any time.</p>
        <p>
          Any revisions will be posted on this page along with the updated revision date. Changes become effective
          immediately upon posting unless otherwise stated. We encourage users to review this page periodically to stay
          informed about how we protect and manage personal information.
        </p>
        <p>
          Continued use of our website after updates are posted constitutes acceptance of the revised Privacy Policy.
        </p>
      </LegalSection>

      <LegalSection id="contact" title="10. Contact Information">
        <p>
          If you have questions, concerns, or requests regarding this Privacy Policy or your personal information,
          DavaoLand Connect is available to assist users regarding privacy concerns, information requests, and
          policy-related inquiries.
        </p>
        <AboutUsContactLink />
        <p>
          Thank you for trusting DavaoLand Connect. We are committed to protecting your information while providing a
          safe and reliable online experience for all users.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
