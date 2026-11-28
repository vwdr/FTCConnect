import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicTeamByNumber,
  getSafeTeamUrl,
  getTeamAddressParts,
  getTeamCity,
  getTeamLocation,
  getTeamState,
  slugifyLocation,
} from "@/lib/publicTeams";
import { SEO_NEW_JERSEY_CITY_SLUGS } from "@/lib/locationSeo";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

async function getTeam(params) {
  const { teamNumber } = await params;
  return getPublicTeamByNumber(teamNumber);
}

export async function generateMetadata({ params }) {
  const team = await getTeam(params);

  if (!team) {
    return {
      title: "FTC Team Not Found",
      robots: { index: false, follow: false },
    };
  }

  const location = getTeamLocation(team.address);
  const description =
    team.name +
    " is FIRST Tech Challenge robotics team #" +
    team.team_number +
    ", based in " +
    location +
    ". Explore its public team profile, program description, and available links on FTCConnect.";

  return {
    title: "FTC Team #" + team.team_number + ": " + team.name,
    description,
    alternates: {
      canonical: "/teams/" + encodeURIComponent(team.team_number),
    },
    robots: team.user_id
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: team.name + " (#" + team.team_number + ") | FTCConnect",
      description,
      url: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
      type: "profile",
    },
  };
}

export default async function TeamProfilePage({ params }) {
  const team = await getTeam(params);
  if (!team) notFound();

  const location = getTeamLocation(team.address);
  const city = getTeamCity(team.address);
  const state = getTeamState(team.address);
  const addressParts = getTeamAddressParts(team.address);
  const teamUrl = getSafeTeamUrl(team.apply_link);
  const pageUrl = SITE_URL + "/teams/" + encodeURIComponent(team.team_number);
  const citySlug = slugifyLocation(city);
  const hasCityDirectory =
    state === "New Jersey" && SEO_NEW_JERSEY_CITY_SLUGS.includes(citySlug);

  const breadcrumbItems = [
    { "@type": "ListItem", position: 1, name: "FTCConnect", item: SITE_URL },
    {
      "@type": "ListItem",
      position: 2,
      name: "FTC Team Directory",
      item: SITE_URL + "/teams",
    },
  ];

  if (state === "New Jersey") {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: "New Jersey",
      item: SITE_URL + "/teams/new-jersey",
    });
  }

  if (hasCityDirectory) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: city,
      item: SITE_URL + "/teams/new-jersey/" + citySlug,
    });
  }

  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: team.name + " (Team #" + team.team_number + ")",
    item: pageUrl,
  });

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: team.name + " (FIRST Tech Challenge Team #" + team.team_number + ")",
        identifier: team.team_number,
        description: team.description,
        url: pageUrl,
        address: {
          "@type": "PostalAddress",
          ...(addressParts.city ? { addressLocality: addressParts.city } : {}),
          ...(addressParts.state ? { addressRegion: addressParts.state } : {}),
          ...(addressParts.postalCode ? { postalCode: addressParts.postalCode } : {}),
          addressCountry: "US",
        },
        ...(teamUrl ? { sameAs: [teamUrl] } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
      },
    ],
  };

  return (
    <main className="directory-page team-profile-page">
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
        {state === "New Jersey" ? (
          <>
            <Link href="/teams/new-jersey">New Jersey</Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        {hasCityDirectory ? (
          <>
            <Link href={"/teams/new-jersey/" + citySlug}>{city}</Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span>Team #{team.team_number}</span>
      </nav>

      <header className="directory-header team-profile-header">
        <p className="eyebrow">FIRST Tech Challenge team profile</p>
        <h1>{team.name}</h1>
        <p className="team-profile-number">Team #{team.team_number}</p>
        <p className="team-location">{location}</p>
      </header>

      <section className="team-profile-card" aria-labelledby="about-team-heading">
        <h2 id="about-team-heading">About {team.name}</h2>
        <p>{team.description}</p>
        {teamUrl ? (
          <a
            className="btn primary"
            href={teamUrl}
            target="_blank"
            rel={team.user_id ? "ugc nofollow noopener noreferrer" : "noopener noreferrer"}
          >
            Visit team website or public profile
          </a>
        ) : null}
      </section>

      {!team.user_id ? (
        <p className="data-source-note">
          This public listing was initially compiled from FTCScout data on October 17, 2026.
          Team details and season participation can change; confirm current information directly
          with the team. <a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">FTCScout</a>.
        </p>
      ) : null}

      <div className="team-profile-navigation">
        {state === "New Jersey" ? (
          <Link className="directory-back-link" href="/teams/new-jersey">
            Browse all New Jersey FTC teams
          </Link>
        ) : (
          <Link className="directory-back-link" href="/teams">
            Browse all FTC team listings
          </Link>
        )}
        {hasCityDirectory ? (
          <Link className="directory-back-link" href={"/teams/new-jersey/" + citySlug}>
            Explore more FTC teams in {city}
          </Link>
        ) : null}
      </div>
    </main>
  );
}
