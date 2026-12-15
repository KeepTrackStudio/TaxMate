import type { Metadata } from "next";
import Link from "next/link";

import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Terms of use for TaxMate: what the tool does, that the result is an estimate and not tax advice, your responsibilities and the limits of our liability.",
  alternates: {
    canonical: "/en/terms",
    languages: { ko: "/terms", en: "/en/terms", "x-default": "/terms" },
  },
  robots: { index: true, follow: true },
};

export default function TermsPageEn() {
  return (
    <div className="shell max-w-3xl py-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-brand-gold-soft">Terms</p>
      <h1 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-paper sm:text-[2rem]">
        Terms of use
      </h1>
      <p className="mt-2 text-[13px] text-muted-soft">Effective {SITE.privacyEffectiveDate}</p>

      <div className="prose-ko mt-8">
        <h2>1. Purpose</h2>
        <p>
          These terms set the conditions for using {SITE.name}, a service provided by {SITE.studio}
          (the operator), and the rights and duties of the operator and the user.
        </p>

        <h2>2. What the service does</h2>
        <p>
          {SITE.name} reads an expense, card or income spreadsheet in your browser, turns it into a
          transaction list, sorts each line into deductible, non-deductible or needs-review, and
          produces totals and an export file.
        </p>
        <ul>
          <li>No installation, account or payment is required.</li>
          <li>Files are processed in your browser and are not stored on a server.</li>
          <li>The operator may change or add features at any time.</li>
        </ul>

        <h2>3. The result is an estimate, not tax advice</h2>
        <p>
          The categories and amounts shown are a <strong>reference</strong> based on the data you
          entered and on general bookkeeping principles. They do not replace tax filing, tax advice
          or an audit.
        </p>
        <ul>
          <li>
            The correct treatment depends on the facts of each transaction, on your entity type and on
            the rules of the country where you file.
          </li>
          <li>Check the result with your accountant or tax authority before filing.</li>
          <li>
            The operator is not liable for any tax disadvantage caused by filing based on this output.
          </li>
        </ul>

        <h2>4. Your responsibilities</h2>
        <ul>
          <li>Upload only files you are entitled to use.</li>
          <li>Do not use the service for unlawful purposes or to infringe the rights of others.</li>
          <li>
            Do not copy or redistribute the service screens, or access the service through excessive
            automated requests.
          </li>
        </ul>

        <h2>5. Intellectual property</h2>
        <p>
          The screens, text, code and logos of the service belong to the operator. The files you
          upload and the results you export belong to you.
        </p>

        <h2>6. Changes and availability</h2>
        <p>
          The operator may change or discontinue all or part of the service. Features offered free of
          charge may be adjusted without prior notice, with notice given on the service screen where
          possible.
        </p>

        <h2>7. Advertising</h2>
        <p>
          The service may show third-party advertising. The content and transactions of sites reached
          through an ad are the responsibility of that provider; the operator does not endorse them.
        </p>

        <h2>8. Limitation of liability</h2>
        <p>
          The operator is not liable for damage caused by events outside its control, such as natural
          disasters, network failures or your own device or browser environment. The service is
          provided &quot;as is&quot;.
        </p>

        <h2>9. Governing law and disputes</h2>
        <p>
          These terms are governed by the laws of the Republic of Korea. Disputes about the service are
          resolved first by discussion between the parties; if that fails, the procedure set by the
          applicable law applies.
        </p>

        <h2>10. Contact</h2>
        <p>
          Questions about the service: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          Operated by {SITE.studio} ({SITE.studioUrl})
        </p>

        <p className="mt-8 text-[12px] text-muted-soft">
          <Link href="/en/privacy">Read the privacy policy</Link>
        </p>
      </div>
    </div>
  );
}
