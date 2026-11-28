import { NextResponse } from "next/server";
import {
  getDirectoryRegionGroups,
  getDirectoryTeams,
  getTeamPlace,
  getSafeTeamUrl,
  getVerifiedTeamProfiles,
} from "@/lib/publicTeams";

export const runtime = "nodejs";

function publicTeam(team, profile) {
  const place = getTeamPlace(team);
  return {
    team_number: String(team.team_number),
    name: team.name,
    schoolName: team.schoolName || "",
    sponsors: Array.isArray(team.sponsors) ? team.sponsors : [],
    city: place.city || "",
    state: place.state || "",
    country: place.country || "",
    address: team.address || "",
    website: team.website || "",
    rookieYear: team.rookieYear || null,
    source: team.source || "Community listing",
    isOfficialRecord: Boolean(team.isOfficialRecord),
    publicEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile?.public_email || "") ? profile.public_email : "",
    contactFormUrl: getSafeTeamUrl(profile?.contact_form_url),
    recruitmentStatus: profile?.recruitment_status || "not_listed",
    recruitmentDetails: profile?.recruitment_details || "",
    seekingMentors: Boolean(profile?.seeking_mentors),
    mentorSkills: Array.isArray(profile?.mentor_skills) ? profile.mentor_skills : [],
    mentorDetails: profile?.mentor_details || "",
    seekingSponsors: Boolean(profile?.seeking_sponsors),
    sponsorNeeds: Array.isArray(profile?.sponsor_needs) ? profile.sponsor_needs : [],
    sponsorDetails: profile?.sponsor_details || "",
    openToCollaboration: Boolean(profile?.open_to_collaboration),
    collaborationInterests: Array.isArray(profile?.collaboration_interests) ? profile.collaboration_interests : [],
    collaborationDetails: profile?.collaboration_details || "",
    teamOffers: Array.isArray(profile?.team_offers) ? profile.team_offers : [],
  };
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") || "").trim().toLowerCase();
  const country = (params.get("country") || "").trim().toLowerCase();
  const state = (params.get("state") || "").trim().toLowerCase();
  const opportunity = (params.get("opportunity") || "").trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    60,
    Math.max(1, Number.parseInt(params.get("pageSize") || "36", 10) || 36)
  );

  const [teams, verifiedProfiles] = await Promise.all([
    getDirectoryTeams(),
    getVerifiedTeamProfiles(),
  ]);
  const officialCount = teams.filter((team) => team.isOfficialRecord).length;
  const profilesByNumber = new Map(
    verifiedProfiles.map((profile) => [String(profile.team_number), profile])
  );

  let filtered = teams.filter((team) => {
    const place = getTeamPlace(team);
    const teamCountry = String(place.country || "").toLowerCase();
    const teamState = String(place.state || "").toLowerCase();

    if (country && teamCountry !== country) return false;
    if (state && teamState !== state) return false;

    const profile = profilesByNumber.get(String(team.team_number));
    if (opportunity === "accepting" && profile?.recruitment_status !== "accepting") return false;
    if (opportunity === "mentors" && !profile?.seeking_mentors) return false;
    if (opportunity === "sponsors" && !profile?.seeking_sponsors) return false;
    if (opportunity === "collaboration" && !profile?.open_to_collaboration) return false;
    if (opportunity === "offers" && !(profile?.team_offers || []).length) return false;
    if (!query) return true;

    const searchable = [
      team.team_number,
      team.name,
      team.schoolName,
      place.city,
      place.state,
      place.country,
      team.address,
      ...(team.sponsors || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(query);
  });

  if (query) {
    filtered = filtered.sort((a, b) => {
      const aNumber = String(a.team_number) === query;
      const bNumber = String(b.team_number) === query;
      if (aNumber !== bNumber) return aNumber ? -1 : 1;
      const aPrefix = String(a.name || "").toLowerCase().startsWith(query);
      const bPrefix = String(b.name || "").toLowerCase().startsWith(query);
      if (aPrefix !== bPrefix) return aPrefix ? -1 : 1;
      return String(a.name).localeCompare(String(b.name));
    });
  }
 else {
    filtered = filtered.sort((a, b) =>
      String(a.team_number).localeCompare(String(b.team_number), undefined, {
        numeric: true,
      })
    );
  }

  const regions = getDirectoryRegionGroups(teams, 1).map((group) => ({
    slug: group.slug,
    country: group.country,
    state: group.state,
    label: group.label,
    count: group.teams.length,
  }));
  const countries = Array.from(
    new Set(teams.map((team) => getTeamPlace(team).country).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const start = (page - 1) * pageSize;
  const results = filtered
    .slice(start, start + pageSize)
    .map((team) => publicTeam(team, profilesByNumber.get(String(team.team_number))));

  return NextResponse.json(
    {
      results,
      total: filtered.length,
      page,
      pageSize,
      totalOfficialTeams: officialCount,
      countries,
      regions,
      sourceAvailable: officialCount > 0,
      source: "FTCScout",
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    }
  );
}
