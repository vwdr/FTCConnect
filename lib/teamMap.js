import { getDirectoryRegionSlug, getTeamLocation, getTeamPlace } from "@/lib/publicTeams";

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
};
const US_STATE_LOOKUP = Object.fromEntries(
  Object.entries(US_STATE_NAMES).flatMap(([code, name]) => [
    [code.toLowerCase(), code],
    [name.toLowerCase(), code],
  ])
);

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

const COUNTRY_CENTROIDS = {
  "united states": [39.8283, -98.5795],
  canada: [56.1304, -106.3468],
  mexico: [23.6345, -102.5528],
  "united kingdom": [55.3781, -3.4360],
  "united kingdom of great britain and northern ireland": [55.3781, -3.4360],
  "great britain": [55.3781, -3.4360],
  ireland: [53.1424, -7.6921],
  australia: [-25.2744, 133.7751],
  "new zealand": [-40.9006, 174.8860],
  india: [20.5937, 78.9629],
  china: [35.8617, 104.1954],
  japan: [36.2048, 138.2529],
  "south korea": [35.9078, 127.7669],
  "korea": [35.9078, 127.7669],
  "republic of korea": [35.9078, 127.7669],
  "korea, republic of": [35.9078, 127.7669],
  taiwan: [23.6978, 120.9605],
  germany: [51.1657, 10.4515],
  france: [46.2276, 2.2137],
  netherlands: [52.1326, 5.2913],
  poland: [51.9194, 19.1451],
  romania: [45.9432, 24.9668],
  spain: [40.4637, -3.7492],
  italy: [41.8719, 12.5674],
  brazil: [-14.2350, -51.9253],
  chile: [-35.6751, -71.5430],
  israel: [31.0461, 34.8516],
  turkey: [38.9637, 35.2433],
  "united arab emirates": [23.4241, 53.8478],
  singapore: [1.3521, 103.8198],
  malaysia: [4.2105, 101.9758],
  thailand: [15.8700, 100.9925],
  philippines: [12.8797, 121.7740],
  "south africa": [-30.5595, 22.9375],
  "russian federation": [61.5240, 105.3188],
  "ukraine": [48.3794, 31.1656],
  "switzerland": [46.8182, 8.2275],
  "sweden": [60.1282, 18.6435],
  "norway": [60.4720, 8.4689],
  "denmark": [56.2639, 9.5018],
  "finland": [61.9241, 25.7482],
  "czechia": [49.8175, 15.4730],
  "czech republic": [49.8175, 15.4730],
  "greece": [39.0742, 21.8243],
  "austria": [47.5162, 14.5501],
  "belgium": [50.5039, 4.4699],
  "portugal": [39.3999, -8.2245],
  "argentina": [-38.4161, -63.6167],
  "colombia": [4.5709, -74.2973],
  "peru": [-9.1900, -75.0152],
  "indonesia": [-0.7893, 113.9213],
  "vietnam": [14.0583, 108.2772],
  "pakistan": [30.3753, 69.3451],
  "bangladesh": [23.6850, 90.3563],
  "sri lanka": [7.8731, 80.7718],
  "nepal": [28.3949, 84.1240],
  "saudi arabia": [23.8859, 45.0792],
  "qatar": [25.3548, 51.1839],
  "egypt": [26.8206, 30.8025]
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
  const countryCoords = COUNTRY_CENTROIDS[countryKey];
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
      continue;
    }

    const slug = getDirectoryRegionSlug(team);
    const regionKey = slug || key(place.country);
    if (!regions.has(regionKey)) {
      regions.set(regionKey, {
        id: "region-" + regionKey,
        kind: "region",
        label: place.state ? place.state + ", " + place.country : place.country,
        state: place.state || "",
        country: place.country || "",
        precision: coordinates.precision,
        lat: coordinates.lat,
        lng: coordinates.lng,
        href: slug && (indexableRegionCounts.get(slug) || 0) >= 3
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
      (unmappedCount ? " " + unmappedCount.toLocaleString() + " records have no mappable region." : "")
    : "No public team records are available from the directory source right now.";

  return {
    points,
    summary: {
      totalTeams,
      exactTeamCount: exactPoints.length,
      regionalClusterCount: regionPoints.length,
      unmappedCount,
      message,
    },
  };
}
