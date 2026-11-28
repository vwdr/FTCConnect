import HomeClient from "@/components/HomeClient";
import { getDirectoryTeams, getPublicTeams } from "@/lib/publicTeams";
import { buildTeamMapPoints } from "@/lib/teamMap";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata = {
  title: "FTCConnect | FIRST Tech Challenge Team Directory & Community",
  description:
    "Search FIRST Tech Challenge teams around the world, explore public team profiles, and connect through team-published recruitment, mentorship, sponsorship, and collaboration opportunities.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "FTCConnect | Discover FTC Teams Worldwide",
    description:
      "A global team directory and community platform for FIRST Tech Challenge robotics.",
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
  },
};

export default async function Home() {
  const [teams, directoryTeams] = await Promise.all([getPublicTeams(), getDirectoryTeams()]);
  const mapData = buildTeamMapPoints(directoryTeams);
  console.info("[FTCConnect] Homepage map coverage", mapData.summary);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": SITE_URL + "/#organization",
        name: SITE_NAME,
        url: SITE_URL,
        description:
          "An independent global community platform for discovering and connecting with FIRST Tech Challenge robotics teams.",
      },
      {
        "@type": "WebSite",
        "@id": SITE_URL + "/#website",
        name: SITE_NAME,
        url: SITE_URL,
        publisher: { "@id": SITE_URL + "/#organization" },
        inLanguage: "en",
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <HomeClient
        initialTeams={teams}
        initialMapPoints={mapData.points}
        initialMapSummary={mapData.summary}
      />
    </>
  );
}
