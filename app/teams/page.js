import Link from "next/link";
import GlobalDirectoryClient from "@/components/GlobalDirectoryClient";
import {
  getDirectoryRegionGroups,
  getDirectoryTeams,
  getTeamPlace,
  getSafeTeamUrl,
  getVerifiedTeamProfiles,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata = {
  title: "Global FIRST Tech Challenge Team Directory",
  description:
    "Search FIRST Tech Challenge robotics teams around the world. Find teams by number, name, school, country, state, and province, and explore public team profiles on FTCConnect.",
  alternates: { canonical: "/teams" },
  openGraph: {
    title: "Global FTC Team Directory | FTCConnect",
    description:
      "Discover FIRST Tech Challenge teams around the world by team number, school, and location.",
    url: SITE_URL + "/teams",
    type: "website",
  },
};

export default async function TeamsDirectoryPage() {
  const [teams, verifiedProfiles] = await Promise.all([
    getDirectoryTeams(),
    getVerifiedTeamProfiles(),
  ]);
  const profilesByNumber = new Map(
    verifiedProfiles.map((profile) => [String(profile.team_number), profile])
  );
  const officialTeams = teams.filter((team) => team.isOfficialRecord);
  const countries = Array.from(
    new Set(teams.map((team) => getTeamPlace(team).country).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
  const regions = getDirectoryRegionGroups(teams, 1).map((group) => ({
    slug: group.slug,
    country: group.country,
    state: group.state,
    label: group.label,
    count: group.teams.length,
  }));

  const initialTeams = teams
    .slice()
    .sort((a, b) =>
      String(a.team_number).localeCompare(String(b.team_number), undefined, { numeric: true })
    )
    .slice(0, 36)
    .map((team) => {
      const place = getTeamPlace(team);
      return {
      team_number: String(team.team_number),
      name: team.name,
      schoolName: team.schoolName || "",
      sponsors: team.sponsors || [],
      city: place.city || "",
      state: place.state || "",
      country: place.country || "",
      address: team.address || "",
      website: team.website || "",
      rookieYear: team.rookieYear || null,
      source: team.source || "Community listing",
      isOfficialRecord: Boolean(team.isOfficialRecord),
      publicEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profilesByNumber.get(String(team.team_number))?.public_email || "") ? profilesByNumber.get(String(team.team_number)).public_email : "",
      contactFormUrl: getSafeTeamUrl(profilesByNumber.get(String(team.team_number))?.contact_form_url),
      recruitmentStatus: profilesByNumber.get(String(team.team_number))?.recruitment_status || "not_listed",
      recruitmentDetails: profilesByNumber.get(String(team.team_number))?.recruitment_details || "",
      seekingMentors: Boolean(profilesByNumber.get(String(team.team_number))?.seeking_mentors),
      mentorSkills: profilesByNumber.get(String(team.team_number))?.mentor_skills || [],
      mentorDetails: profilesByNumber.get(String(team.team_number))?.mentor_details || "",
      seekingSponsors: Boolean(profilesByNumber.get(String(team.team_number))?.seeking_sponsors),
      sponsorNeeds: profilesByNumber.get(String(team.team_number))?.sponsor_needs || [],
      sponsorDetails: profilesByNumber.get(String(team.team_number))?.sponsor_details || "",
      openToCollaboration: Boolean(profilesByNumber.get(String(team.team_number))?.open_to_collaboration),
      collaborationInterests: profilesByNumber.get(String(team.team_number))?.collaboration_interests || [],
      collaborationDetails: profilesByNumber.get(String(team.team_number))?.collaboration_details || "",
      teamOffers: profilesByNumber.get(String(team.team_number))?.team_offers || [],
    };
    });

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Global FIRST Tech Challenge Team Directory",
    description:
      "Search public FIRST Tech Challenge robotics team records by team number, name, school, and location.",
    url: SITE_URL + "/teams",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: teams.length,
      itemListElement: initialTeams.map((team, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: team.name + " (FTC Team #" + team.team_number + ")",
        item: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
      })),
    },
  };

  return (
    <main className="directory-page global-directory-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <span>Global Team Directory</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">FTCConnect · Global directory</p>
        <h1>Find FIRST Tech Challenge Teams Around the World</h1>
        <p>
          Search public team records by number, name, school, country, state, or province.
          Explore team profiles and connect through contact channels that teams choose to publish.
        </p>
        <p className="directory-count">
          {officialTeams.length.toLocaleString()} FTCScout team records · {(teams.length - officialTeams.length).toLocaleString()} additional community listings · {countries.length} countries · {regions.length} regions
        </p>
      </header>

      <GlobalDirectoryClient
        initialTeams={initialTeams}
        initialTotal={teams.length}
        initialCountries={countries}
        initialRegions={regions}
        sourceAvailable={officialTeams.length > 0}
      />
    </main>
  );
}
