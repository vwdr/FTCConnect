import Link from "next/link";
import {
  getIndexableTeams,
  getPublicTeams,
  getNewJerseyCityGroups,
  getNewJerseyTeams,
  getTeamLocation,
  getTeamState,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata = {
  title: "FTC Team Directory | New Jersey and Nearby Teams",
  description:
    "Find FIRST Tech Challenge robotics teams in New Jersey and nearby communities. Browse team directories by state and city with FTCConnect.",
  alternates: {
    canonical: "/teams",
  },
  openGraph: {
    title: "FTC Team Directory | FTCConnect",
    description:
      "Explore New Jersey FTC teams, compare nearby team listings, and find public team profiles by location.",
    url: SITE_URL + "/teams",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "FTC Team Directory | FTCConnect",
    description:
      "Explore New Jersey FTC teams and nearby public team listings by location.",
  },
};

export default async function TeamsDirectoryPage() {
  const [teams, indexableTeams] = await Promise.all([getPublicTeams(), getIndexableTeams()]);
  const newJerseyTeams = getNewJerseyTeams(indexableTeams);
  const cityGroups = getNewJerseyCityGroups(newJerseyTeams);
  const nearbyTeams = teams.filter((team) => getTeamState(team.address) !== "New Jersey");

  const indexableNearbyTeams = indexableTeams.filter(
    (team) => getTeamState(team.address) !== "New Jersey"
  );
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "FTC Team Directory | New Jersey and Nearby Teams",
        description:
          "A regional directory for discovering FIRST Tech Challenge robotics teams in New Jersey and nearby communities.",
        url: SITE_URL + "/teams",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "New Jersey FTC team directory",
              item: SITE_URL + "/teams/new-jersey",
            },
            ...indexableNearbyTeams.map((team, index) => ({
              "@type": "ListItem",
              position: index + 2,
              name: team.name + " (Team #" + team.team_number + ")",
              item: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
            })),
          ],
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "FTCConnect", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "FTC Team Directory", item: SITE_URL + "/teams" },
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
        <span>FTC Team Directory</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">FTCConnect team directory</p>
        <h1>Find FTC Teams in New Jersey and Nearby Areas</h1>
        <p>
          Browse public FIRST Tech Challenge robotics team listings by location. FTCConnect
          currently has its strongest directory coverage in New Jersey, with a small number
          of nearby regional listings.
        </p>
      </header>

      <section className="location-grid" aria-label="Team directories by location">
        <article className="location-card">
          <p className="eyebrow">Largest directory</p>
          <h2>New Jersey FTC Teams</h2>
          <p>
            Explore {newJerseyTeams.length} curated public team listings across{" "}
            {new Set(newJerseyTeams.map((team) => getTeamLocation(team.address))).size} New Jersey
            communities. Compare team numbers, school affiliations, locations, and program details.
          </p>
          <Link className="btn primary" href="/teams/new-jersey">
            Browse New Jersey teams
          </Link>
          {cityGroups.length ? (
            <div className="location-pill-list" aria-label="New Jersey city directories">
              {cityGroups.map((group) => (
                <Link
                  className="location-pill"
                  href={"/teams/new-jersey/" + group.slug}
                  key={group.slug}
                >
                  {group.city} ({group.teams.length})
                </Link>
              ))}
            </div>
          ) : null}
        </article>

        <article className="location-card">
          <p className="eyebrow">Nearby regional listings</p>
          <h2>Teams Outside New Jersey</h2>
          {nearbyTeams.length ? (
            <>
              <p>
                These additional public listings are currently outside New Jersey. Coverage in
                other states is limited and is not yet a complete statewide directory.
              </p>
              <ul className="location-team-list">
                {nearbyTeams.map((team) => (
                  <li key={team.id}>
                    <Link
                      href={"/teams/" + encodeURIComponent(team.team_number)}
                      rel={team.user_id ? "ugc nofollow" : undefined}
                    >
                      {team.name} (Team #{team.team_number})
                    </Link>
                    <span>{getTeamLocation(team.address)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Additional nearby regional listings will appear here as the directory expands.</p>
          )}
        </article>
      </section>

      <section className="directory-section">
        <h2>How FTCConnect helps you find a team</h2>
        <p>
          Start with the New Jersey directory to browse teams across the state, or choose a city
          directory to compare teams in communities with several public listings. Each team
          profile includes its team number, location, and available program information.
        </p>
        <p>
          FTCConnect is an independent community directory. It is not an official FIRST website
          and is not affiliated with FIRST or FTCScout.
        </p>
        <Link className="directory-all-link" href="/about">
          Learn how team information is sourced
        </Link>
      </section>
    </main>
  );
}
