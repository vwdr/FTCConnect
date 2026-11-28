import { getDirectoryRegionSlug, getTeamLocation, getTeamPlace, slugifyLocation } from "@/lib/publicTeams";
import { COUNTRY_CENTROID_RECORDS } from "@/lib/countryCentroids";

// Approximate geographic centers used only for regional count markers.
// They are not team addresses and must never be presented as precise team locations.
const US_STATE_CENTROIDS = {
  AL: [32.8067, -86.7911], AK: [61.3707, -152.4044], AZ: [33.7298, -111.4312],
  AR: [34.9697, -92.3731], CA: [36.1162, -119.6816], CO: [39.0598, -105.3111],
  CT: [41.5978, -72.7554], DE: [39.3185, -75.5071], FL: [27.7663, -81.6868],
  GA: [33.0406, -83.6431], HI: [21.0943, -157.4983], ID: [44.2405, -114.4788],
  IL: [40.3495, -88.9861], IN: [39.8494, -86.2583], IA: [42.0115, -93.2105],
  KS: [38.5266, -96.7265], KY: [37.6681, -84.6701], LA: [31.1695, -91.8678],
  ME: [44.6939, -69.3819], MD: [39.0639, -76.8021], MA: [42.2302, -71.5301],
  MI: [43.3266, -84.5361], MN: [45.6945, -93.9002], MS: [32.7416, -89.6787],
  MO: [38.4561, -92.2884], MT: [46.9219, -110.4544], NE: [41.1254, -98.2681],
  NV: [38.3135, -117.0554], NH: [43.4525, -71.5639], NJ: [40.2989, -74.5210],
  NM: [34.8405, -106.2485], NY: [42.1657, -74.9481], NC: [35.6301, -79.8064],
  ND: [47.5289, -99.7840], OH: [40.3888, -82.7649], OK: [35.5653, -96.9289],
  OR: [44.5720, -122.0709], PA: [40.5908, -77.2098], RI: [41.6809, -71.5118],
  SC: [33.8569, -80.9450], SD: [44.2998, -99.4388], TN: [35.7478, -86.6923],
  TX: [31.0545, -97.5635], UT: [40.1500, -111.8624], VT: [44.0459, -72.7107],
  VA: [37.7693, -78.1700], WA: [47.4009, -121.4905], WV: [38.4912, -80.9545],
  WI: [44.2685, -89.6165], WY: [42.7560, -107.3025], DC: [38.8974, -77.0268],
  PR: [18.2208, -66.5901], GU: [13.4443, 144.7937], VI: [18.3358, -64.8963],
  AS: [-14.2710, -170.1322], MP: [15.0979, 145.6739],
};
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
  PR: "Puerto Rico", GU: "Guam", VI: "U.S. Virgin Islands",
  AS: "American Samoa", MP: "Northern Mariana Islands",
};
const US_STATE_LOOKUP = Object.fromEntries(
  Object.entries(US_STATE_NAMES).flatMap(([code, name]) => [
    [code.toLowerCase(), code],
    [name.toLowerCase(), code],
  ])
);
US_STATE_LOOKUP["us virgin islands"] = "VI";
US_STATE_LOOKUP["virgin islands"] = "VI";

const CANADA_PROVINCE_CENTROIDS = {
  AB: [53.9333, -116.5765], BC: [53.7267, -127.6476], MB: [53.7609, -98.8139],
  NB: [46.5653, -66.4619], NL: [53.1355, -57.6604], NS: [44.6820, -63.7443],
  NT: [64.8255, -124.8457], NU: [70.2998, -83.1076], ON: [50.0000, -85.0000],
  PE: [46.5107, -63.4168], QC: [52.9399, -73.5491], SK: [52.9399, -106.4509],
  YT: [64.2823, -135.0000],
};
const CANADA_PROVINCE_NAMES = {
  AB: "Alberta", BC: "British Columbia", MB: "Manitoba", NB: "New Brunswick",
  NL: "Newfoundland and Labrador", NS: "Nova Scotia", NT: "Northwest Territories",
  NU: "Nunavut", ON: "Ontario", PE: "Prince Edward Island", QC: "Quebec",
  SK: "Saskatchewan", YT: "Yukon",
};
const CANADA_PROVINCE_LOOKUP = Object.fromEntries(
  Object.entries(CANADA_PROVINCE_NAMES).flatMap(([code, name]) => [
    [code.toLowerCase(), code],
    [name.toLowerCase(), code],
  ])
);

const COUNTRY_CENTROIDS = new Map();
for (const country of COUNTRY_CENTROID_RECORDS) {
  const coordinates = [country.lat, country.lng];
  for (const label of [
    country.common,
    country.official,
    country.alpha2,
    country.alpha3,
    ...(country.aliases || []),
  ]) {
    if (label) COUNTRY_CENTROIDS.set(key(label), coordinates);
  }
}

const COUNTRY_ALIASES = {
  "chinese taipei": "taiwan",
  "korea": "south korea",
  "south korea": "south korea",
  "korea, republic of": "south korea",
  "republic of korea": "south korea",
  "united states of america": "united states",
  "usa": "united states",
  "us": "united states",
  "uk": "united kingdom",
  "great britain": "united kingdom",
  "czech republic": "czechia",
  "russia": "russian federation",
  "turkey": "türkiye",
  "vietnam": "viet nam",
  "ivory coast": "côte d'ivoire",
  "cabo verde": "cape verde",
  "east timor": "timor-leste",
  "burma": "myanmar",
  "swaziland": "eswatini",
  "macedonia": "north macedonia",
  "palestine": "state of palestine",
};

function key(value = "") {
  return String(value).trim().toLowerCase().replace(/[.]/g, "").replace(/\s+/g, " ");
}

function getRegionCoordinates(place) {
  const countryKey = key(place.country);
  if (countryKey === "united states" || countryKey === "usa" || countryKey === "us") {
    const stateCode = US_STATE_LOOKUP[key(place.state)];
    if (stateCode) {
      return { lat: US_STATE_CENTROIDS[stateCode][0], lng: US_STATE_CENTROIDS[stateCode][1], precision: "state" };
    }
  }
  if (countryKey === "canada") {
    const provinceCode = CANADA_PROVINCE_LOOKUP[key(place.state)];
    if (provinceCode) {
      return { lat: CANADA_PROVINCE_CENTROIDS[provinceCode][0], lng: CANADA_PROVINCE_CENTROIDS[provinceCode][1], precision: "province" };
    }
  }
  const canonicalCountry = COUNTRY_ALIASES[countryKey] || countryKey;
  const countryCoords = COUNTRY_CENTROIDS.get(canonicalCountry);
  if (!countryCoords) return null;
  return { lat: countryCoords[0], lng: countryCoords[1], precision: "country" };
}

function validCoordinates(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0);
}

export function buildTeamMapPoints(teams = []) {
  const exactPoints = [];
  const regions = new Map();
  const indexableRegionCounts = new Map();
  const unmappedRegions = new Set();
  let unmappedCount = 0;

  for (const team of teams) {
    const teamRegionSlug = getDirectoryRegionSlug(team);
    if (teamRegionSlug && team.isIndexable !== false) {
      indexableRegionCounts.set(
        teamRegionSlug,
        (indexableRegionCounts.get(teamRegionSlug) || 0) + 1
      );
    }
  }

  for (const team of teams) {
    const lat = team.lat == null || team.lat === "" ? null : Number(team.lat);
    const lng = team.lng == null || team.lng === "" ? null : Number(team.lng);

    if (lat != null && lng != null && validCoordinates(lat, lng)) {
      exactPoints.push({
        id: "team-" + String(team.team_number),
        kind: "team",
        teamNumber: String(team.team_number),
        name: team.name,
        location: getTeamLocation(team),
        website: team.website || "",
        href: "/teams/" + encodeURIComponent(String(team.team_number)),
        lat,
        lng,
      });
      continue;
    }

    const place = getTeamPlace(team);
    const coordinates = getRegionCoordinates(place);
    if (!coordinates) {
      unmappedCount += 1;
      unmappedRegions.add(place.country || "Country not listed");
      continue;
    }

    const slug = getDirectoryRegionSlug(team);
    const hasPreciseSubdivisionCenter =
      coordinates.precision === "state" || coordinates.precision === "province";
    const regionKey = hasPreciseSubdivisionCenter
      ? slug || key(place.country)
      : "country-" + slugifyLocation(place.country);
    if (!regions.has(regionKey)) {
      regions.set(regionKey, {
        id: "region-" + regionKey,
        kind: "region",
        label: hasPreciseSubdivisionCenter && place.state
          ? place.state + ", " + place.country
          : place.country,
        state: hasPreciseSubdivisionCenter ? place.state || "" : "",
        country: place.country || "",
        precision: coordinates.precision,
        lat: coordinates.lat,
        lng: coordinates.lng,
        href: hasPreciseSubdivisionCenter && slug && (indexableRegionCounts.get(slug) || 0) >= 3
          ? "/teams/regions/" + slug
          : "/teams",
        count: 0,
      });
    }
    regions.get(regionKey).count += 1;
  }

  const regionPoints = Array.from(regions.values()).sort((a, b) =>
    a.label.localeCompare(b.label)
  );
  const points = [...exactPoints, ...regionPoints];
  const totalTeams = teams.length;
  const message = totalTeams
    ? "Showing " + totalTeams.toLocaleString() + " public team records: " +
      exactPoints.length.toLocaleString() + " precise team locations and " +
      regionPoints.length.toLocaleString() + " approximate regional clusters. " +
      "Regional markers show state, province, or country centers—not exact team addresses." +
      (unmappedCount ? " " + unmappedCount.toLocaleString() + " records have no mappable region across " + unmappedRegions.size + " unrecognized location labels." : "")
    : "No public team records are available from the directory source right now.";

  return {
    points,
    summary: {
      totalTeams,
      exactTeamCount: exactPoints.length,
      regionalClusterCount: regionPoints.length,
      unmappedCount,
      unmappedRegions: Array.from(unmappedRegions).sort(),
      message,
    },
  };
}
