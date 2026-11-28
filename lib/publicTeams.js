import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { getFtcScoutTeams } from "@/lib/ftcScout";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const TEAM_COLUMNS =
  "id, name, team_number, description, address, apply_link, lat, lng, user_id, created_at, updated_at";

const TEAM_PROFILE_COLUMNS =
  "team_number, team_name, public_email, contact_form_url, website_url, instagram_url, facebook_url, youtube_url, discord_url, github_url, cad_url, recruitment_status, recruitment_details, seeking_mentors, mentor_skills, mentor_details, seeking_sponsors, sponsor_needs, sponsor_details, open_to_collaboration, collaboration_interests, collaboration_details, team_offers, public_description, updated_at, verified_at";

const US_STATE_NAMES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee",
  TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia",
};

const US_STATE_ABBREVIATIONS = Object.fromEntries(
  Object.entries(US_STATE_NAMES).map(([abbreviation, name]) => [name.toLowerCase(), abbreviation])
);

function normalizeCountry(value = "") {
  const country = String(value || "").trim();
  if (/^(independent|country not listed|unknown|unknown country|n\/a|na)$/i.test(country)) return "";
  if (/^(us|usa|united states of america)$/i.test(country)) return "United States";
  if (/^(uk|great britain|united kingdom of great britain and northern ireland)$/i.test(country)) return "United Kingdom";
  return country;
}

function normalizeLocalTeam(team) {
  return {
    ...team,
    team_number: String(team.team_number),
    lat: team.lat == null || team.lat === "" || !Number.isFinite(Number(team.lat)) ? null : Number(team.lat),
    lng: team.lng == null || team.lng === "" || !Number.isFinite(Number(team.lng)) ? null : Number(team.lng),
    source: team.user_id ? "Community-submitted" : "FTCConnect curated",
    isOfficialRecord: false,
    isIndexable: !team.user_id,
  };
}

export const getPublicTeams = cache(async function getPublicTeams() {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("teams")
    .select(TEAM_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("FTCConnect local team lookup failed:", error.message);
    return [];
  }

  const rows = data || [];
  const claimedNumbers = new Set(
    rows.filter((team) => team.user_id).map((team) => String(team.team_number))
  );

  return rows
    .filter((team) => team.user_id || !claimedNumbers.has(String(team.team_number)))
    .map(normalizeLocalTeam)
    .sort((a, b) =>
      String(a.team_number).localeCompare(String(b.team_number), undefined, { numeric: true })
    );
});

function publicTeamWebsite(value) {
  const url = safeTeamUrl(value);
  if (!url) return "";
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === "ftcscout.org" || host.endsWith(".ftcscout.org")) return "";
    return url;
  } catch {
    return "";
  }
}

function mergeOfficialAndLocal(official, local) {
  if (!local) return official;

  return {
    ...official,
    id: local.id || official.id,
    description: !local.user_id && local.description ? local.description : official.description,
    website: official.website || (!local.user_id ? publicTeamWebsite(local.apply_link) : ""),
    apply_link: official.website || (!local.user_id ? publicTeamWebsite(local.apply_link) : ""),
    lat: Number.isFinite(local.lat) ? local.lat : null,
    lng: Number.isFinite(local.lng) ? local.lng : null,
    localListingId: local.id || null,
    localOwnerId: local.user_id || null,
    hasCommunityListing: true,
  };
}

export const getDirectoryTeams = cache(async function getDirectoryTeams() {
  const [officialResult, local, verifiedProfiles] = await Promise.all([
    getFtcScoutTeams().catch((error) => {
      console.error("FTCScout team directory unavailable:", error.message);
      return [];
    }),
    getPublicTeams(),
    getVerifiedTeamProfiles(),
  ]);

  const verifiedNumbers = new Set(
    verifiedProfiles.map((profile) => String(profile.team_number))
  );
  const localByNumber = new Map(local.map((team) => [String(team.team_number), team]));
  const officialNumbers = new Set(officialResult.map((team) => String(team.team_number)));

  const combined = officialResult.map((team) =>
    mergeOfficialAndLocal(team, localByNumber.get(String(team.team_number)))
  );

  for (const team of local) {
    if (!officialNumbers.has(String(team.team_number))) {
      combined.push({
        ...team,
        isIndexable: verifiedNumbers.has(String(team.team_number)),
      });
    }
  }

  return combined.sort((a, b) => {
    const country = String(a.country || "").localeCompare(String(b.country || ""));
    if (country) return country;
    const state = String(a.state || "").localeCompare(String(b.state || ""));
    if (state) return state;
    return String(a.team_number).localeCompare(String(b.team_number), undefined, {
      numeric: true,
    });
  });
});

export const getPublicTeamByNumber = cache(async function getPublicTeamByNumber(teamNumber) {
  const number = String(teamNumber || "").trim();
  if (!/^\d+$/.test(number)) return null;

  const [officialTeams, localResult] = await Promise.all([
    getFtcScoutTeams().catch((error) => {
      console.error("FTCScout team profile lookup failed:", error.message);
      return [];
    }),
    supabase
      ? supabase.from("teams").select(TEAM_COLUMNS).eq("team_number", number)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const official =
    officialTeams.find((team) => String(team.team_number) === number) || null;

  if (localResult.error) {
    console.error("FTCConnect local profile lookup failed:", localResult.error.message);
  }

  const localRows = localResult.data || [];
  const localRow = localRows.find((row) => row.user_id) || localRows[0] || null;
  const local = localRow ? normalizeLocalTeam(localRow) : null;

  if (official) return mergeOfficialAndLocal(official, local);
  return local || null;
});

export const getVerifiedTeamProfile = cache(async function getVerifiedTeamProfile(teamNumber) {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("team_profiles")
    .select(TEAM_PROFILE_COLUMNS)
    .eq("team_number", String(teamNumber))
    .eq("verification_status", "verified")
    .maybeSingle();

  if (error) {
    // The optional profile table is added by the accompanying Supabase migration.
    console.warn("FTCConnect verified team profile lookup:", error.message);
    return null;
  }

  return data || null;
});

export const getVerifiedTeamProfiles = cache(async function getVerifiedTeamProfiles() {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("team_profiles")
    .select(TEAM_PROFILE_COLUMNS)
    .eq("verification_status", "verified")
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("FTCConnect community profiles unavailable:", error.message);
    return [];
  }

  return data || [];
});

export function getTeamAddressParts(address = "") {
  const parts = String(address)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const stateIndex = parts.findIndex((part) => {
    const token = part.replace(/\./g, "").trim();
    return (
      Boolean(US_STATE_NAMES[token.toUpperCase()]) ||
      Boolean(US_STATE_ABBREVIATIONS[token.toLowerCase()])
    );
  });

  let state = "";
  let abbreviation = "";
  let city = "";
  let county = "";

  if (stateIndex >= 0) {
    const token = parts[stateIndex].replace(/\./g, "").trim();
    abbreviation = US_STATE_NAMES[token.toUpperCase()]
      ? token.toUpperCase()
      : US_STATE_ABBREVIATIONS[token.toLowerCase()];
    state = US_STATE_NAMES[abbreviation];

    const countyIndex = parts.findIndex(
      (part, index) => index < stateIndex && /county$/i.test(part)
    );

    if (countyIndex > 0) {
      city = parts[countyIndex - 1];
      county = parts[countyIndex].replace(/\s+county$/i, "").trim();
    } else if (stateIndex > 0) {
      city = parts[stateIndex - 1];
    }
  }

  const postalCode = parts.find((part) => /^\d{5}(?:-\d{4})?$/.test(part)) || "";
  const explicitCountry = parts.find((part) =>
    /^(United States|USA|US|Canada|Mexico|United Kingdom|UK)$/i.test(part)
  );
  const lastPart = parts[parts.length - 1] || "";
  const inferredCountry =
    lastPart &&
    !US_STATE_NAMES[lastPart.replace(/\./g, "").toUpperCase()] &&
    !US_STATE_ABBREVIATIONS[lastPart.toLowerCase()] &&
    !/^\d{5}(?:-\d{4})?$/.test(lastPart) &&
    !/county$/i.test(lastPart)
      ? lastPart
      : "";
  const country = normalizeCountry(explicitCountry || inferredCountry);

  if (/^(United States|USA|US)$/i.test(city)) city = "";
  return { city, state, abbreviation, county, postalCode, country };
}

const US_TERRITORIES = new Set([
  "puerto rico", "pr", "guam", "gu", "u.s. virgin islands", "us virgin islands",
  "virgin islands", "vi", "american samoa", "as", "northern mariana islands", "mp",
]);

function isUnitedStatesState(value = "") {
  const token = String(value).replace(/\./g, "").trim();
  return Boolean(
    US_STATE_NAMES[token.toUpperCase()] ||
    US_STATE_ABBREVIATIONS[token.toLowerCase()] ||
    US_TERRITORIES.has(token.toLowerCase())
  );
}

const CANADIAN_PROVINCES = new Set([
  "alberta", "british columbia", "manitoba", "new brunswick",
  "newfoundland and labrador", "nova scotia", "northwest territories",
  "nunavut", "ontario", "prince edward island", "quebec", "saskatchewan",
  "yukon", "ab", "bc", "mb", "nb", "nl", "ns", "nt", "nu", "on", "pe", "qc", "sk", "yt",
]);

function isCanadianProvince(value = "") {
  return CANADIAN_PROVINCES.has(String(value).trim().toLowerCase());
}

export function getTeamPlace(teamOrAddress = "") {
  if (teamOrAddress && typeof teamOrAddress === "object") {
    const location = teamOrAddress.location || {};
    const parsed = getTeamAddressParts(teamOrAddress.address || "");
    const state = String(teamOrAddress.state ?? location.state ?? parsed.state ?? "").trim();
    const country = normalizeCountry(
      teamOrAddress.country ||
      location.country ||
      parsed.country ||
      (isUnitedStatesState(state) ? "United States" : isCanadianProvince(state) ? "Canada" : "")
    );
    return {
      city: String(teamOrAddress.city ?? location.city ?? parsed.city ?? "").trim(),
      state,
      country,
    };
  }

  const parsed = getTeamAddressParts(teamOrAddress);
  if (!parsed.country && parsed.state) parsed.country = "United States";
  return parsed;
}

export function getTeamState(teamOrAddress = "") {
  return getTeamPlace(teamOrAddress).state || "";
}

export function getTeamCountry(teamOrAddress = "") {
  return getTeamPlace(teamOrAddress).country || "";
}

export function getTeamCity(teamOrAddress = "") {
  return getTeamPlace(teamOrAddress).city || "";
}

export function getTeamLocation(teamOrAddress = "") {
  const place = getTeamPlace(teamOrAddress);
  return [place.city, place.state, place.country].filter(Boolean).join(", ") ||
    "Location not listed";
}

export function slugifyLocation(value = "") {
  return String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getDirectoryRegionSlug(teamOrPlace = {}) {
  const place = getTeamPlace(teamOrPlace);
  const countrySlug = slugifyLocation(place.country);
  const stateSlug = slugifyLocation(place.state);

  if (!countrySlug) return "";
  if (stateSlug) return countrySlug + "-" + stateSlug;
  return countrySlug;
}

export function getDirectoryRegionGroups(teams = [], minimumTeams = 3) {
  const groups = new Map();

  for (const team of teams) {
    const place = getTeamPlace(team);
    const slug = getDirectoryRegionSlug(team);
    if (!slug) continue;

    if (!groups.has(slug)) {
      groups.set(slug, {
        slug,
        country: place.country,
        state: place.state,
        label: place.state ? place.state + ", " + place.country : place.country,
        teams: [],
      });
    }
    groups.get(slug).teams.push(team);
  }

  return Array.from(groups.values())
    .filter((group) => group.teams.length >= minimumTeams)
    .map((group) => ({
      ...group,
      teams: group.teams.sort((a, b) =>
        String(a.team_number).localeCompare(String(b.team_number), undefined, {
          numeric: true,
        })
      ),
    }))
    .sort((a, b) => b.teams.length - a.teams.length || a.label.localeCompare(b.label));
}

export function getDirectoryRegionGroupBySlug(teams = [], regionSlug) {
  return (
    getDirectoryRegionGroups(teams).find((group) => group.slug === String(regionSlug)) || null
  );
}

export function safeTeamUrl(value = "") {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const candidate = /^https?:\/\//i.test(raw)
    ? raw
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw)
      ? "https://" + raw
      : "";

  if (!candidate) return "";

  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export const getSafeTeamUrl = safeTeamUrl;
