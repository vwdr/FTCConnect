import Link from "next/link";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata = {
  title: "About FTCConnect | Global Robotics Community",
  description: "Learn how FTCConnect helps teams, students, mentors, and sponsors discover FIRST Tech Challenge programs and build connections across the global robotics community.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About FTCConnect",
    description: "A global directory and community platform for discovering FIRST Tech Challenge teams and opportunities.",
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link><span aria-hidden="true">/</span><span>About</span>
      </nav>
      <header className="directory-header">
        <p className="eyebrow">About the platform</p>
        <h1>One place to discover and connect with FTC teams</h1>
        <p>FTCConnect is an independent community platform for discovering FIRST Tech Challenge teams, learning about their programs, and finding opportunities to connect with the people who build and support them.</p>
      </header>
      <section className="directory-section">
        <h2>What FTCConnect is designed to do</h2>
        <p>The global directory lets visitors search teams by number, name, school, country, state, and province. Team profiles bring together school affiliation, sponsors, rookie year, public websites, and team-approved contact channels.</p>
        <p>Teams can claim profiles and publish specific recruitment details, mentor skill areas, sponsor needs, collaboration formats, resources they can offer other teams, social channels, code repositories, and CAD or robot portfolios. Contact details remain private until an authorized adult representative has been verified.</p>
      </section>
      <section className="directory-section">
        <h2>How FTCConnect complements existing FIRST tools</h2>
        <p>FIRST already provides official team and event search, location and season filters, public-facing team email options, and mentorship-related team information. FTCScout provides competition statistics and event data. FTCConnect is designed to complement those tools with a richer, shareable team portfolio: recruitment status, sponsor requests, collaboration interests, team-offered resources, social channels, code repositories, CAD and robot portfolios, and team-approved contact links in one profile.</p>
        <ul className="about-link-list">
          <li><a href="https://www.firstinspires.org/team-event-search" target="_blank" rel="noopener noreferrer">FIRST Teams &amp; Events Search</a></li>
          <li><a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">FTCScout team and event statistics</a></li>
          <li><a href="https://ftcscout.mmathijs.nl/api" target="_blank" rel="noopener noreferrer">FTCScout API documentation</a></li>
          <li><a href="https://ftc-events.firstinspires.org/services/API" target="_blank" rel="noopener noreferrer">FIRST Tech Challenge API information</a></li>
        </ul>
      </section>
      <section className="directory-section">
        <h2>Data sources, accuracy, and attribution</h2>
        <p>The homepage map uses exact coordinates only when a team record provides them. Otherwise, it groups records at approximate state, province, or country centers and labels those markers as regional clusters—not team addresses. Public team registration and competition records are sourced from FTCScout&apos;s public API and refreshed periodically. Coverage reflects the teams currently exposed by that source; it is not a guaranteed complete archive of every active or historical FTC team. Team websites and other public details may be incomplete or out of date. Team-managed contact information and opportunity flags are submitted by representatives and displayed only after manual verification.</p>
        <p>FTCConnect is not an official FIRST website and is not affiliated with or endorsed by FIRST or FTCScout. FIRST and FTCScout remain the sources for official program information and competition statistics.</p>
        <p>The FIRST Tech Challenge API requires credentials and its published terms prohibit commercial use. FTCConnect does not currently use that API directly. Any future commercial use or large-scale redistribution of third-party data requires review of the applicable terms and permissions.</p>
      </section>
      <section className="directory-section">
        <h2>Explore FTCConnect</h2>
        <div className="about-actions">
          <Link className="btn primary" href="/teams">Search the global directory</Link>
          <Link className="btn ghost" href="/community">Explore community opportunities</Link>
        </div>
      </section>
    </main>
  );
}
