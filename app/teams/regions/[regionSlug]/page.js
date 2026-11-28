import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getDirectoryRegionGroupBySlug,
  getDirectoryRegionGroups,
  getDirectoryTeams,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 21600;

async function getGroup(params) {
  const { regionSlug } = await params;
  const teams = await getDirectoryTeams();
  const indexableTeams = teams.filter((team) => team.isIndexable !== false);
  return getDirectoryRegionGroupBySlug(indexableTeams, regionSlug);
}

export async function generateStaticParams() {
  const teams = await getDirectoryTeams();
  const indexableTeams = teams.filter((team) => team.isIndexable !== false);
  return getDirectoryRegionGroups(indexableTeams, 3).map((group) => ({
    regionSlug: group.slug,
  }));
}

export async function generateMetadata({ params }) {
  const group = await getGroup(params);
  if (!group) return { title: "FTC Team Region", robots: { index: false, follow: false } };

  const title = "FTC Teams in " + group.label + " | FTCConnect";
  const description =
    "Find " + group.teams.length + " public FIRST Tech Challenge teams in " + group.label +
    ". Browse team numbers, school affiliations, rookie years, sponsors, and public team websites.";

  return {
    title,
    description,
    alternates: { canonical: "/teams/regions/" + group.slug },
    openGraph: {
      title,
      description,
      url: SITE_URL + "/teams/regions/" + group.slug,
      type: "website",
    },
  };
}

export default async function RegionPage({ params }) {
  const group = await getGroup(params);
  if (!group) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "FIRST Tech Challenge Teams in " + group.label,
    description:
      "Public FIRST Tech Challenge team records for " + group.label + ".",
    url: SITE_URL + "/teams/regions/" + group.slug,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: group.teams.length,
      itemListElement: group.teams.map((team, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: team.name + " (FTC Team #" + team.team_number + ")",
        item: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
      })),
    },
  };

  return (
    <main className="directory-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teams">Global Team Directory</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teams/regions">Regions</Link>
        <span aria-hidden="true">/</span>
        <span>{group.label}</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">Regional directory</p>
        <h1>FIRST Tech Challenge Teams in {group.label}</h1>
        <p>
          Browse {group.teams.length.toLocaleString()} public team records in this region.
          Compare team numbers, school affiliations, rookie years, sponsors, and public websites.
        </p>
      </header>

      <section className="global-team-grid" aria-label={"FTC teams in " + group.label}>
        {group.teams.map((team) => (
          <article className="global-team-card" key={team.team_number}>
            <div className="global-team-card-top">
              <span className="global-team-kicker">FIRST Tech Challenge</span>
              <span className="global-team-number">#{team.team_number}</span>
            </div>
            <h2>
              <Link href={"/teams/" + encodeURIComponent(team.team_number)}>{team.name}</Link>
            </h2>
            {team.schoolName ? <p className="global-team-school">{team.schoolName}</p> : null}
            <p className="global-team-location">
              {[team.city, team.state, team.country].filter(Boolean).join(", ")}
            </p>
            <div className="global-team-meta">
              {team.rookieYear ? <span>Rookie year {team.rookieYear}</span> : null}
              {team.sponsors?.length ? <span>{team.sponsors.slice(0, 2).join(" · ")}</span> : null}
            </div>
            <div className="global-team-actions">
              <Link className="global-team-profile-link" href={"/teams/" + encodeURIComponent(team.team_number)}>
                Team profile
              </Link>
              {team.website ? <a href={team.website} target="_blank" rel="noopener noreferrer">Website ↗</a> : null}
            </div>
          </article>
        ))}
      </section>

      <p className="global-source-note">
        Team data is sourced from FTCScout's public API. Confirm current details directly with each team.
        FTCConnect is independent and is not affiliated with FIRST or FTCScout.
      </p>
      <Link className="directory-back-link" href="/teams/regions">Browse all regions</Link>
    </main>
  );
}
