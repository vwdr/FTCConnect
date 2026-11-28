import Link from "next/link";
import {
  getIndexableTeams,
  getNewJerseyCityGroups,
  getNewJerseyTeams,
  getTeamLocation,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata = {
  title: "New Jersey FIRST Tech Challenge Teams | FTCConnect",
  description:
    "Browse public FIRST Tech Challenge robotics teams across New Jersey. Find team numbers, school affiliations, locations, and city directories with FTCConnect.",
  alternates: {
    canonical: "/teams/new-jersey",
  },
  openGraph: {
    title: "New Jersey FTC Team Directory | FTCConnect",
    description:
      "Find public FIRST Tech Challenge robotics team listings across New Jersey, including Edison, Princeton, Bayonne, and more.",
    url: SITE_URL + "/teams/new-jersey",
    type: "website",
  },
};

export default async function NewJerseyTeamsPage() {
  const allIndexableTeams = await getIndexableTeams();
  const teams = getNewJerseyTeams(allIndexableTeams);
  const cityGroups = getNewJerseyCityGroups(teams);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "New Jersey FIRST Tech Challenge Team Directory",
        description:
          "A directory of public FIRST Tech Challenge robotics team listings across New Jersey.",
        url: SITE_URL + "/teams/new-jersey",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: teams.length,
          itemListElement: teams.map((team, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: team.name + " (FTC Team #" + team.team_number + ")",
            item: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "FTCConnect", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "FTC Team Directory", item: SITE_URL + "/teams" },
          { "@type": "ListItem", position: 3, name: "New Jersey", item: SITE_URL + "/teams/new-jersey" },
        ],
      },
    ],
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
        <Link href="/teams">FTC Team Directory</Link>
        <span aria-hidden="true">/</span>
        <span>New Jersey</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">State directory</p>
        <h1>New Jersey FIRST Tech Challenge Teams</h1>
        <p>
          Browse {teams.length} curated public FIRST Tech Challenge team listings across{" "}
          {new Set(teams.map((team) => getTeamLocation(team.address))).size} New Jersey communities.
          Explore team numbers, school affiliations, program descriptions, and nearby teams.
        </p>
        <p className="directory-count">
          {teams.length} public team listings · {cityGroups.length} city directories
        </p>
      </header>

      {cityGroups.length ? (
        <section className="directory-section" aria-labelledby="city-directory-heading">
          <h2 id="city-directory-heading">Browse FTC teams by city</h2>
          <p>
            These city directories currently have at least three curated public team listings,
            making it easier to compare local programs.
          </p>
          <div className="location-grid">
            {cityGroups.map((group) => (
              <article className="location-card compact" key={group.slug}>
                <h3>{group.city}, New Jersey</h3>
                <p>{group.teams.length} public FTC team listings</p>
                <Link href={"/teams/new-jersey/" + group.slug}>
                  Explore {group.city} FTC teams
                </Link>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="directory-section" aria-labelledby="all-nj-teams-heading">
        <h2 id="all-nj-teams-heading">All New Jersey FTC team listings</h2>
        {teams.length ? (
          <div className="team-grid">
            {teams.map((team) => (
              <article className="team-card" key={team.id}>
                <p className="team-card-kicker">FIRST Tech Challenge</p>
                <h3>
                  <Link href={"/teams/" + encodeURIComponent(team.team_number)}>
                    {team.name}
                  </Link>
                </h3>
                <p className="team-number">Team #{team.team_number}</p>
                <p className="team-location">{getTeamLocation(team.address)}</p>
                <p className="team-description">{team.description}</p>
                <Link
                  className="team-card-link"
                  href={"/teams/" + encodeURIComponent(team.team_number)}
                >
                  View team profile
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="directory-empty">
            New Jersey team listings are temporarily unavailable. Please try again later.
          </p>
        )}
      </section>

      <p className="data-source-note">
        Initial seeded listings were compiled from public FTCScout data on October 17, 2026.
        Coverage is a regional directory, not a complete registry of every New Jersey FTC team.
        Team details and season participation can change; confirm current information directly
        with each team. <a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">FTCScout</a>.
      </p>

      <Link className="directory-back-link" href="/teams">
        Back to the regional FTC team directory
      </Link>
    </main>
  );
}
