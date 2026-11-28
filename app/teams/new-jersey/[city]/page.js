import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getIndexableTeams,
  getNewJerseyCityGroupBySlug,
  getSafeTeamUrl,
  getTeamLocation,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

async function getCityGroup(params) {
  const { city } = await params;
  const teams = await getIndexableTeams();
  return getNewJerseyCityGroupBySlug(teams, city);
}

export async function generateMetadata({ params }) {
  const group = await getCityGroup(params);

  if (!group) {
    return {
      title: "New Jersey FTC Team Directory",
      robots: { index: false, follow: false },
    };
  }

  const description =
    "Find " +
    group.teams.length +
    " public FIRST Tech Challenge robotics teams in " +
    group.city +
    ", New Jersey. Compare team numbers, school affiliations, and program details on FTCConnect.";

  return {
    title: "FTC Teams in " + group.city + ", NJ | FTCConnect",
    description,
    alternates: {
      canonical: "/teams/new-jersey/" + group.slug,
    },
    openGraph: {
      title: "FTC Teams in " + group.city + ", New Jersey | FTCConnect",
      description,
      url: SITE_URL + "/teams/new-jersey/" + group.slug,
      type: "website",
    },
  };
}

export default async function NewJerseyCityPage({ params }) {
  const group = await getCityGroup(params);
  if (!group) notFound();

  const pageUrl = SITE_URL + "/teams/new-jersey/" + group.slug;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "FTC Teams in " + group.city + ", New Jersey",
        description:
          "Public FIRST Tech Challenge robotics team listings in " +
          group.city +
          ", New Jersey.",
        url: pageUrl,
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
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "FTCConnect", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "FTC Team Directory",
            item: SITE_URL + "/teams",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "New Jersey",
            item: SITE_URL + "/teams/new-jersey",
          },
          { "@type": "ListItem", position: 4, name: group.city },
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
        <Link href="/teams/new-jersey">New Jersey</Link>
        <span aria-hidden="true">/</span>
        <span>{group.city}</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">Local FTC team directory</p>
        <h1>FIRST Tech Challenge Teams in {group.city}, New Jersey</h1>
        <p>
          Compare {group.teams.length} public FTC robotics team listings in {group.city}.
          Each listing includes a team number, location, and available program information.
        </p>
        <p className="directory-count">{group.teams.length} public team listings</p>
      </header>

      <section className="team-grid" aria-label={"FTC teams in " + group.city}>
        {group.teams.map((team) => {
          const teamUrl = getSafeTeamUrl(team.apply_link);
          return (
            <article className="team-card" key={team.id}>
              <p className="team-card-kicker">FIRST Tech Challenge</p>
              <h2>
                <Link href={"/teams/" + encodeURIComponent(team.team_number)}>
                  {team.name}
                </Link>
              </h2>
              <p className="team-number">Team #{team.team_number}</p>
              <p className="team-location">{getTeamLocation(team.address)}</p>
              <p className="team-description">{team.description}</p>
              <Link
                className="team-card-link"
                href={"/teams/" + encodeURIComponent(team.team_number)}
              >
                View team profile
              </Link>
              {teamUrl ? (
                <p className="team-external-link">
                  <a href={teamUrl} target="_blank" rel="noopener noreferrer">
                    Visit public team website or profile
                  </a>
                </p>
              ) : null}
            </article>
          );
        })}
      </section>

      <p className="data-source-note">
        Initial seeded listings were compiled from public FTCScout data on October 17, 2026.
        Team details and season participation can change; confirm current information directly
        with each team. <a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">FTCScout</a>.
      </p>

      <Link className="directory-back-link" href="/teams/new-jersey">
        Browse all New Jersey FTC teams
      </Link>
    </main>
  );
}
