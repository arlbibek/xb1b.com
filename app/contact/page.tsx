import type { Metadata } from "next";
import Link from "next/link";
import { EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";

const title = "Contact";
const description = `Get in touch with ${SITE_NAME} by email.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", url: `${SITE_URL}/contact`, title, description },
  twitter: { title, description },
};

export default function ContactPage() {
  return (
    <main className="support-page" lang="en">
      <div className="support-content">
        <nav className="support-nav" aria-label="Navigation">
          <Link href="/">{SITE_NAME}</Link>
          <Link href="/projects">Projects</Link>
        </nav>
        <header className="support-intro">
          <h1>{title}</h1>
          <p className="support-lede">The quickest way to reach me is email.</p>
        </header>
        <section className="support-card" aria-label="Email">
          <h2 className="support-card-title">Email</h2>
          <p className="support-value">{EMAIL}</p>
          <a className="support-button" href={`mailto:${EMAIL}`}>
            Write an email
          </a>
        </section>
      </div>
    </main>
  );
}
