import { SITE_URL } from "@/lib/site";
import { SEO_NEW_JERSEY_CITY_SLUGS } from "@/lib/locationSeo";

export const revalidate = 3600;

export default function sitemap() {
  const routes = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/teams", changeFrequency: "weekly", priority: 0.9 },
    { path: "/teams/new-jersey", changeFrequency: "weekly", priority: 0.9 },
    ...SEO_NEW_JERSEY_CITY_SLUGS.map((city) => ({
      path: "/teams/new-jersey/" + city,
      changeFrequency: "weekly",
      priority: 0.7,
    })),
  ];

  return routes.map((route) => ({
    url: SITE_URL + route.path,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
