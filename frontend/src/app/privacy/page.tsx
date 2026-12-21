import type { Metadata } from 'next';
import Link from 'next/link';
import { PRIVACY_CONTACT_EMAIL } from '@/lib/consent';

// DRAFT — pending Northwestern Mutual compliance review.
export const metadata: Metadata = {
  title: 'Privacy Policy | Unlock The Next Step',
  description: 'How Unlock The Next Step collects, uses, and protects your information.',
};

const EFFECTIVE_DATE = 'December 21, 2026';

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 mb-3 text-xl font-semibold text-[#0c2b22]">{children}</h2>;
}

export default function PrivacyPage() {
  const mail = (
    <a className="font-medium text-[#0b7f60] underline" href={`mailto:${PRIVACY_CONTACT_EMAIL}`}>
      {PRIVACY_CONTACT_EMAIL}
    </a>
  );

  return (
    <main className="min-h-screen bg-[#f3f5f4] py-12">
      <article className="mx-auto max-w-3xl px-5 text-[15px] leading-relaxed text-[#33433e] [&_li]:mb-1.5 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6">
        <Link href="/" className="text-sm font-medium text-[#0b7f60] hover:underline">
          ← Back to Unlock The Next Step
        </Link>

        <h1 className="mt-6 mb-2 text-3xl font-bold tracking-tight text-[#0c2b22] md:text-4xl">Privacy Policy</h1>
        <p className="text-sm text-[#5b6b66]">Effective {EFFECTIVE_DATE}</p>

        <p>
          This Privacy Policy explains how information is collected, used, and shared when you visit
          unlockthenextstep.com (the &ldquo;Site&rdquo;). The Site is operated by Starlight Creative Studios on behalf of
          the Northwestern Mutual district office in Decatur, Illinois (the &ldquo;Office,&rdquo; &ldquo;we,&rdquo; or &ldquo;us&rdquo;).
          It helps people explore a career with the Office or ask for financial guidance.
        </p>
        <p>
          If you become a Northwestern Mutual client, or apply to work with Northwestern Mutual, Northwestern
          Mutual&rsquo;s own privacy notices also apply. You can read them at{' '}
          <a className="font-medium text-[#0b7f60] underline" href="https://www.northwesternmutual.com/privacy-notices/" target="_blank" rel="noopener noreferrer">
            northwesternmutual.com/privacy-notices
          </a>.
        </p>

        <H2>Information we collect</H2>
        <p><strong>Information you give us.</strong> When you complete an assessment or request a conversation, we collect:</p>
        <ul>
          <li>Your first and last name, email address, and phone number (if you provide one)</li>
          <li>Your answers to the assessment questions</li>
          <li>The path you chose (for example, career changer, intern, experienced advisor, or financial guidance)</li>
          <li>Your agreement to be contacted, along with the date, time, and wording you agreed to</li>
          <li>If you book a meeting, the details you enter into the scheduling tool</li>
        </ul>
        <p><strong>Information collected automatically.</strong> When you visit the Site, we and our service providers collect:</p>
        <ul>
          <li>The pages you view and the actions you take, such as starting or finishing an assessment</li>
          <li>Your browser and device type, and your approximate location based on your IP address</li>
          <li>The website or ad that sent you here, including campaign tags (such as &ldquo;utm&rdquo; parameters) and ad click identifiers</li>
        </ul>
        <p>
          We use privacy-focused website analytics that don&rsquo;t rely on advertising cookies. While your visit is
          in progress, the Site stores a small amount of information in your browser (session storage) so it
          remembers how you arrived. This information is cleared when you close the tab. We don&rsquo;t currently
          use advertising cookies or third-party tracking pixels. If that changes, we will update this policy first.
        </p>

        <H2>How we use your information</H2>
        <ul>
          <li>To respond to your request and follow up about the opportunity or guidance you asked about</li>
          <li>To match you with the right person at the Office based on your answers</li>
          <li>To schedule and confirm conversations</li>
          <li>To understand which outreach and advertising is working, so we can improve it</li>
          <li>To keep the Site secure and prevent spam or abuse</li>
          <li>To meet our legal, regulatory, and record-keeping obligations</li>
        </ul>

        <H2>How we contact you</H2>
        <p>
          If you agree when you submit the form, the Office and its representatives may contact you by phone call,
          text message, or email about your request, including by automated means. Your consent is not a condition
          of any purchase or of applying for any position.
        </p>
        <ul>
          <li><strong>Text messages:</strong> Message frequency varies, and message and data rates may apply. Reply <strong>STOP</strong> to stop receiving texts, or <strong>HELP</strong> for help.</li>
          <li><strong>Email:</strong> Use the unsubscribe link in any email, or reply and ask us to stop.</li>
          <li><strong>Phone:</strong> Tell the person who calls you, or email us at {mail}, and we will stop calling.</li>
        </ul>

        <H2>How we share your information</H2>
        <p><strong>We do not sell your personal information.</strong> We don&rsquo;t share it for cross-context behavioral advertising. We share it only:</p>
        <ul>
          <li>With the Office and Northwestern Mutual personnel who need it to respond to you</li>
          <li>With service providers who run the Site for us, such as website and database hosting, email delivery, and scheduling. They may use your information only to provide those services to us</li>
          <li>When the law requires it, or to protect the rights, safety, or property of you, the Office, or others</li>
          <li>As part of a business transfer, such as a change in who runs the Office</li>
        </ul>
        <p>
          <strong>Mobile information is not shared with third parties or affiliates for their marketing or
          promotional purposes.</strong> Your text-messaging opt-in and consent are never shared with any third party.
        </p>

        <H2>How long we keep it</H2>
        <p>
          We keep your information only as long as we need it to respond to you, follow up, and meet legal and
          regulatory record-keeping requirements. If you become a client or join the Office, Northwestern
          Mutual&rsquo;s record-retention policies apply.
        </p>

        <H2>Your choices and rights</H2>
        <p>
          You can ask us to show you, correct, or delete the information you submitted through the Site. You can also
          withdraw your consent to be contacted at any time. Email {mail} and we will respond within a reasonable
          time. Depending on where you live, your state&rsquo;s privacy laws may give you additional rights, and we
          will honor them as required.
        </p>

        <H2>Security</H2>
        <p>
          We protect your information with reasonable safeguards, including encrypted connections (HTTPS) and limited
          access. However, no website or system is completely secure.
        </p>

        <H2>Children and minors</H2>
        <p>
          The Site is intended for people 18 and older. We don&rsquo;t knowingly collect personal information from
          anyone under 18. If you believe a minor has submitted information, email {mail} and we will delete it.
        </p>

        <H2>Changes to this policy</H2>
        <p>
          We may update this policy from time to time. When we do, we will post the new version here and change the
          effective date at the top.
        </p>

        <H2>Contact us</H2>
        <p>Questions or requests about your privacy: {mail}</p>

        <p className="mt-12 text-xs text-[#5b6b66]">Site operated by Starlight Creative Studios, Decatur, Illinois.</p>
      </article>
    </main>
  );
}
