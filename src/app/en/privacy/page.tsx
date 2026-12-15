import type { Metadata } from "next";
import Link from "next/link";

import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "TaxMate reads your spreadsheet inside the browser and never uploads it. This page explains what is processed, what is collected and how cookies and ads work.",
  alternates: {
    canonical: "/en/privacy",
    languages: { ko: "/privacy", en: "/en/privacy", "x-default": "/privacy" },
  },
  robots: { index: true, follow: true },
};

export default function PrivacyPageEn() {
  return (
    <div className="shell max-w-3xl py-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-brand-gold-soft">Privacy</p>
      <h1 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-paper sm:text-[2rem]">
        Privacy policy
      </h1>
      <p className="mt-2 text-[13px] text-muted-soft">Effective {SITE.privacyEffectiveDate}</p>

      <div className="prose-ko mt-8">
        <p>
          {SITE.name} is a free tool made by {SITE.studio} (the operator). This page explains what
          information the service handles, how long it is kept and what you can ask us to do with it.
        </p>

        <h2>1. Your spreadsheet never leaves your browser</h2>
        <p>
          {SITE.name} reads Excel (.xlsx, .xls) and CSV files directly in your browser and does the
          sorting and arithmetic there. The file and everything in it — vendor names, tax IDs,
          amounts — is <strong>not sent to or stored on a server</strong>. Reloading the page or
          closing the tab removes it from browser memory, and the operator cannot see it.
        </p>
        <p>
          Files you generate with the export buttons are saved on your own device. Where you keep
          them and who you share them with is up to you.
        </p>

        <h2>2. What we collect</h2>
        <ul>
          <li>
            <strong>Nothing that identifies you, unless you write to us.</strong> There is no
            sign-up, no login and no payment, and we never ask for your name, phone number or a
            national ID.
          </li>
          <li>
            <strong>Usage statistics</strong> — to improve the service we may collect aggregated
            information such as the page you visited, how you arrived, browser and device type and an
            approximate region. It is not used to identify individual visitors.
          </li>
          <li>
            <strong>What you send in an email</strong> — if you contact us, we receive your email
            address and whatever you write, and we keep it only to answer you.
          </li>
        </ul>

        <h2>3. Cookies and advertising</h2>
        <p>
          The service may use browser storage and cookies to remember display preferences and to
          measure traffic. The service may also show third-party advertising such as Google AdSense,
          and advertising partners may use cookies to show ads based on your interests.
        </p>
        <ul>
          <li>
            Google may use visits to this and other websites to serve ads. See{" "}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
              Google&apos;s advertising policies
            </a>{" "}
            for details and opt-out options.
          </li>
          <li>
            You can turn off personalised advertising in{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
              Google ad settings
            </a>{" "}
            and block cookies in your browser. Blocking cookies may limit some features.
          </li>
        </ul>

        <h2>4. Third-party services</h2>
        <p>
          The service loads a web-font and an analytics script from third-party providers, and ad
          slots may load scripts from advertising providers. Those providers process technical data
          (such as your IP address and browser type) under their own policies. Nothing you upload is
          included in those requests.
        </p>

        <h2>5. Retention and your choices</h2>
        <p>
          Uploaded files are not retained at all. Aggregated statistics are kept for a limited period
          and then discarded. You can ask us at any time to delete an email you sent and the reply,
          and you can ask what we hold about you by writing to the address below.
        </p>

        <h2>6. Children</h2>
        <p>
          The service is a business tool and is not directed at children. We do not knowingly collect
          personal information from them.
        </p>

        <h2>7. Changes to this policy</h2>
        <p>
          If the policy changes, the new version is published on this page with a new effective date.
          Changes that matter will be described on the service screen as well.
        </p>

        <h2>8. Contact</h2>
        <p>
          Questions about privacy: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          Operated by {SITE.studio} ({SITE.studioUrl})
        </p>

        <p className="mt-8 text-[12px] text-muted-soft">
          <Link href="/en/terms">Read the terms</Link>
        </p>
      </div>
    </div>
  );
}
