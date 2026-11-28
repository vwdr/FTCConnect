import { SITE_URL } from "@/lib/site";
import { getDirectoryRegionGroups, getDirectoryTeams } from "@/lib/publicTeams";

export const revalidate = 21600;

export default async function sitemap() {
  let teams = [];
  try {
    teams = await getDirectoryTeams();
  } catch (error) {
    console.error("FTCConnect sitemap team lookup failed:", error.message);
  }

  const indexableTeams = teams.filter((team) => team.isIndexable !== false);
  const regions = getDirectoryRegionGroups(indexableTeams, 3);
  const staticRoutes = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/teams", changeFrequency: "daily", priority: 1 },
    { path: "/teams/regions", changeFrequency: "weekly", priority: 0.8 },
    { path: "/community", changeFrequency: "daily", priority: 0.7 },
    ...regions.map((region) => ({
      path: "/teams/regions/" + region.slug,
      changeFrequency: "weekly",
      priority: 0.7,
    })),
  ];

  const teamRoutes = indexableTeams.map((team) => ({
    url: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
    changeFrequency: "weekly",
    priority: team.isOfficialRecord ? 0.6 : 0.5,
    ...(team.sourceUpdatedAt ? { lastModified: new Date(team.sourceUpdatedAt) } : {}),
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: SITE_URL + route.path,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...teamRoutes,
  ];
}
