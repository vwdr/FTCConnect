import Link from "next/link";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata = {
  title: "About FTCConnect | Directory Sources and Coverage",
  description:
    "Learn how FTCConnect helps students, families, mentors, and coaches discover FIRST Tech Challenge teams, where directory data comes from, and how coverage is maintained.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About FTCConnect",
    description:
      "Learn about FTCConnect's purpose, public data sources, regional coverage, and listing practices.",
    url: SITE_URL + "/about",
    type: "website",
  },
};

export default function AboutPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About FTCConnect",
    url: SITE_URL + "/about",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <main className="directory-page about-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <span>About</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">About the platform</p>
        <h1>About FTCConnect</h1>
        <p>
          FTCConnect is an independent community directory designed to help students, families,
          mentors, and coaches discover FIRST Tech Challenge robotics teams and connect with
          their local robotics community.
        </p>
      </header>

      <section className="directory-section">
        <h2>What FTCConnect provides</h2>
        <p>
          The platform combines an interactive team map with public team listings and individual
          team profiles. Visitors can explore teams by location, review available program
          information, and follow a team's public website or profile when one is available.
          Teams can also submit a public listing through the Link your team feature.
        </p>
      </section>

      <section className="directory-section">
        <h2>Data sources and coverage</h2>
        <p>
          The initial seeded directory was compiled from public FTCScout team data on October 17,
          2026. The first dataset focuses on New Jersey and nearby regional teams. It is a
          developing regional directory, not a complete registry of every FIRST Tech Challenge
          team in the United States.
        </p>
        <p>
          FTCScout is an independent community resource. FIRST Tech Challenge is a program of
          FIRST. FTCConnect is not affiliated with or endorsed by FIRST or FTCScout.
        </p>
        <ul className="about-link-list">
          <li>
            <a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">
              FTCScout public team listings
            </a>
          </li>
          <li>
            <a
              href="https://www.firstinspires.org/robotics/ftc"
              target="_blank"
              rel="noopener noreferrer"
            >
              FIRST Tech Challenge
            </a>
          </li>
        </ul>
      </section>

      <section className="directory-section">
        <h2>Accuracy and updates</h2>
        <p>
          Team names, locations, websites, contacts, and season participation can change. Public
          listings are provided for discovery and may be incomplete or out of date. Confirm
          current details directly with the team before relying on them.
        </p>
        <p>
          If you represent a team, use the Link your team feature on the homepage to submit or
          associate a public listing with your team. User-submitted individual profile pages are
          not currently included in search-engine indexing while FTCConnect develops an explicit
          indexing-consent process.
        </p>
      </section>

      <section className="directory-section">
        <h2>Explore the directory</h2>
        <p>
          Start with the regional directory or browse the current New Jersey team listings.
        </p>
        <div className="about-actions">
          <Link className="btn primary" href="/teams">
            Explore FTC teams
          </Link>
          <Link className="btn ghost" href="/teams/new-jersey">
            Browse New Jersey teams
          </Link>
        </div>
      </section>
    </main>
  );
}
