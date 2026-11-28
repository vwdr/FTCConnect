import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { MIN_CITY_DIRECTORY_TEAMS } from "@/lib/locationSeo";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const TEAM_COLUMNS =
  "id, name, team_number, description, address, apply_link, lat, lng, user_id, created_at, updated_at";

const STATE_NAMES_BY_ABBREVIATION = {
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

const STATE_ABBREVIATION_BY_NAME = Object.fromEntries(
  Object.entries(STATE_NAMES_BY_ABBREVIATION).map(([abbreviation, name]) => [
    name.toLowerCase(),
    abbreviation,
  ])
);

function normalizeTeam(team) {
  return {
    ...team,
    lat: Number(team.lat),
    lng: Number(team.lng),
  };
}

export const getPublicTeams = cache(async function getPublicTeams() {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("teams")
    .select(TEAM_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("FTCConnect public team lookup failed:", error.message);
    return [];
  }

  const rows = data || [];
  const claimedNumbers = new Set(
    rows.filter((team) => team.user_id).map((team) => String(team.team_number))
  );

  return rows
    .filter((team) => team.user_id || !claimedNumbers.has(String(team.team_number)))
    .map(normalizeTeam)
    .sort((a, b) =>
      String(a.team_number).localeCompare(String(b.team_number), undefined, { numeric: true })
    );
});

export const getIndexableTeams = cache(async function getIndexableTeams() {
  const teams = await getPublicTeams();
  // User-submitted listings remain visible in the main directory, but their
  // individual profiles are not indexed until an explicit indexing-consent flow exists.
  return teams.filter((team) => !team.user_id);
});

export const getPublicTeamByNumber = cache(async function getPublicTeamByNumber(teamNumber) {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("teams")
    .select(TEAM_COLUMNS)
    .eq("team_number", String(teamNumber));

  if (error) {
    console.error("FTCConnect team profile lookup failed:", error.message);
    return null;
  }

  const rows = data || [];
  const team = rows.find((row) => row.user_id) || rows[0];
  return team ? normalizeTeam(team) : null;
});

export function getTeamAddressParts(address = "") {
  const parts = String(address)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const stateIndex = parts.findIndex((part) => {
    const token = part.replace(/\./g, "").trim();
    return (
      Boolean(STATE_NAMES_BY_ABBREVIATION[token.toUpperCase()]) ||
      Boolean(STATE_ABBREVIATION_BY_NAME[token.toLowerCase()])
    );
  });

  let state = "";
  let abbreviation = "";
  let city = "";
  let county = "";

  if (stateIndex >= 0) {
    const token = parts[stateIndex].replace(/\./g, "").trim();
    abbreviation =
      STATE_NAMES_BY_ABBREVIATION[token.toUpperCase()]
        ? token.toUpperCase()
        : STATE_ABBREVIATION_BY_NAME[token.toLowerCase()];
    state = STATE_NAMES_BY_ABBREVIATION[abbreviation];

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

  if (/^(United States|USA|US)$/i.test(city)) city = "";

  const postalCode = parts.find((part) => /^\d{5}(?:-\d{4})?$/.test(part)) || "";

  return { city, state, abbreviation, county, postalCode };
}

export function getTeamState(address = "") {
  return getTeamAddressParts(address).state || "";
}

export function getTeamCity(address = "") {
  return getTeamAddressParts(address).city || "";
}

export function getTeamLocation(address = "") {
  const parsed = getTeamAddressParts(address);
  if (parsed.city && parsed.state) return parsed.city + ", " + parsed.state;
  if (parsed.city) return parsed.city;
  if (parsed.state) return parsed.state;

  const parts = String(address)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length > 1 ? parts.slice(-2).join(", ") : parts[0] || "Location not listed";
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

export function getNewJerseyTeams(teams = []) {
  return teams.filter((team) => getTeamState(team.address) === "New Jersey");
}

export function getNewJerseyCityGroups(teams = [], minimumTeams = MIN_CITY_DIRECTORY_TEAMS) {
  const groups = new Map();

  for (const team of getNewJerseyTeams(teams)) {
    const city = getTeamCity(team.address);
    const slug = slugifyLocation(city);
    if (!city || !slug) continue;

    if (!groups.has(slug)) groups.set(slug, { city, slug, teams: [] });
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
    .sort((a, b) => b.teams.length - a.teams.length || a.city.localeCompare(b.city));
}

export function getNewJerseyCityGroupBySlug(teams = [], citySlug) {
  return (
    getNewJerseyCityGroups(teams).find((group) => group.slug === String(citySlug)) || null
  );
}

export function getSafeTeamUrl(value = "") {
  const raw = String(value || "").trim();
  if (!raw) return null;

  const candidate = /^https?:\/\//i.test(raw)
    ? raw
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw)
      ? "https://" + raw
      : null;

  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
