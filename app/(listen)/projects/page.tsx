import type { Metadata } from "next";
import Link from "next/link";
import { Projects } from "@/components/support/Projects";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const title = "Projects I'm proud of";
const description = "Apps I build and open-source tools I maintain.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/projects" },
  openGraph: { type: "website", url: `${SITE_URL}/projects`, title, description },
  twitter: { title, description },
};

export default function ProjectsPage() {
  return (
    <main className="support-page" lang="en">
      <div className="support-content">
        <nav className="support-nav" aria-label="Navigation">
          <Link href="/">{SITE_NAME}</Link>
          <Link href="/support">Support my work</Link>
        </nav>
        <header className="support-intro">
          <h1>{title}</h1>
          <p className="support-lede">{description}</p>
        </header>
        <Projects locale="en" standalone />
      </div>
    </main>
  );
}
