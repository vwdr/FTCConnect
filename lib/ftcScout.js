import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  brotliCompressSync,
  brotliDecompressSync,
  constants as zlibConstants,
} from "node:zlib";

const FTC_SCOUT_API = "https://ftcscout-api.mmathijs.nl/rest/v1";
const CACHE_SECONDS = 60 * 60 * 24;

function safeWebsite(value) {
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

function coordinate(value, minimum, maximum) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= minimum && number <= maximum ? number : null;
}

function normalizeCountry(value) {
  const country = String(value || "").trim();
  if (/^(us|usa|united states of america)$/i.test(country)) return "United States";
  if (/^uk$/i.test(country)) return "United Kingdom";
  return country;
}

export function normalizeFtcScoutTeam(raw) {
  if (!raw) return null;

  const number = raw.number ?? raw.teamNumber ?? raw.team_number;
  if (number == null || !/^\d+$/.test(String(number))) return null;

  const location = raw.location || {};
  const city = String(location.city ?? raw.city ?? "").trim();
  const state = String(location.state ?? raw.state ?? raw.stateProv ?? "").trim();
  const country = normalizeCountry(location.country ?? raw.country ?? "");
  const schoolName = String(raw.schoolName ?? raw.school_name ?? "").trim();
  const sponsors = Array.isArray(raw.sponsors) ? raw.sponsors.filter(Boolean) : [];
  const website = safeWebsite(raw.website ?? raw.websiteUrl ?? "");
  const rookieYear = Number(raw.rookieYear ?? raw.rookie_year) || null;
  const name = String(raw.name ?? raw.nameShort ?? raw.nameFull ?? "").trim();

  const details = [];
  if (schoolName) details.push("School: " + schoolName);
  if (rookieYear) details.push("Rookie year: " + rookieYear);
  if (sponsors.length) details.push("Sponsors: " + sponsors.join(", "));

  return {
    id: "ftcscout-" + number,
    team_number: String(number),
    number: Number(number),
    name: name || "FTC Team " + number,
    schoolName,
    sponsors,
    city,
    state,
    country,
    address: [city, state, country].filter(Boolean).join(", "),
    description: details.join(" · ") || "Public FIRST Tech Challenge team listing.",
    website,
    apply_link: website,
    lat: coordinate(raw.latitude ?? raw.lat ?? location.latitude ?? location.lat, -90, 90),
    lng: coordinate(raw.longitude ?? raw.lng ?? location.longitude ?? location.lng, -180, 180),
    rookieYear,
    activeSeasons: Array.isArray(raw.activeSeasons) ? raw.activeSeasons : [],
    source: "FTCScout",
    isOfficialRecord: true,
    isIndexable: true,
    sourceUpdatedAt: raw.updatedAt ?? raw.updated_at ?? null,
    user_id: null,
  };
}

async function readJson(response) {
  if (!response.ok) {
    throw new Error("FTCScout API returned " + response.status);
  }
  return response.json();
}

const getCompressedFtcScoutTeamPayload = unstable_cache(
  async () => {
    // FTCScout's complete REST response is larger than Next.js's 2 MB per-item
    // Data Cache limit. Fetch it without fetch-level caching, normalize it, then
    // Brotli-compress the compact fields before storing the cached value.
    const response = await fetch(FTC_SCOUT_API + "/teams/search", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const payload = await readJson(response);
    const rows = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.teams)
        ? payload.teams
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
    const normalized = rows.map(normalizeFtcScoutTeam).filter(Boolean);
    const isCountryLabel = (value) =>
      value && !/^(independent|country not listed|unknown|unknown country|n\/a|na)$/i.test(value);
    const countries = new Set(normalized.map((team) => team.country).filter(isCountryLabel));
    const usStates = new Set(
      normalized
        .filter((team) => team.country === "United States")
        .map((team) => team.state)
        .filter(Boolean)
    );
    const internationalCountries = new Set(
      normalized
        .filter((team) => isCountryLabel(team.country) && team.country !== "United States")
        .map((team) => team.country)
    );
    console.info("[FTCScout] Public team coverage", {
      teams: normalized.length,
      countries: countries.size,
      usStatesOrTerritories: usStates.size,
      internationalCountries: internationalCountries.size,
    });
    const serialized = JSON.stringify(normalized);
    const compressed = brotliCompressSync(Buffer.from(serialized), {
      params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 },
    });
    const encoded = compressed.toString("base64");

    if (Buffer.byteLength(encoded, "utf8") > 1_800_000) {
      console.warn(
        "FTCScout compressed team cache is approaching Next.js's 2 MB cache-item limit:",
        Buffer.byteLength(encoded, "utf8")
      );
    }

    return encoded;
  },
  ["ftcscout-team-directory-brotli-v1"],
  { revalidate: CACHE_SECONDS, tags: ["ftcscout-team-directory"] }
);

export const getFtcScoutTeams = cache(async function getFtcScoutTeams() {
  // The compressed payload remains below the platform cache limit while the
  // normalized team records are reconstructed for each request.
  const encoded = await getCompressedFtcScoutTeamPayload();
  const serialized = brotliDecompressSync(Buffer.from(encoded, "base64")).toString("utf8");
  return JSON.parse(serialized);
});

export const getFtcScoutTeamByNumber = cache(async function getFtcScoutTeamByNumber(teamNumber) {
  const number = String(teamNumber || "").trim();
  if (!/^\d+$/.test(number)) return null;

  const response = await fetch(FTC_SCOUT_API + "/teams/" + encodeURIComponent(number), {
    headers: { Accept: "application/json" },
    next: { revalidate: CACHE_SECONDS },
  });

  if (response.status === 404) return null;
  const payload = await readJson(response);
  return normalizeFtcScoutTeam(payload);
});

export { FTC_SCOUT_API };
