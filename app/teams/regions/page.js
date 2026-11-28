import Link from "next/link";
import {
  getDirectoryRegionGroups,
  getDirectoryTeams,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 21600;

export const metadata = {
  title: "Browse FTC Teams by Country, State, and Province | FTCConnect",
  description:
    "Browse FIRST Tech Challenge teams by country, state, and province. Explore regional directories and team profiles around the world.",
  alternates: { canonical: "/teams/regions" },
  openGraph: {
    title: "Browse FTC Teams by Region | FTCConnect",
    description: "Explore FIRST Tech Challenge teams by country, state, and province.",
    url: SITE_URL + "/teams/regions",
    type: "website",
  },
};

export default async function RegionsDirectoryPage() {
  const teams = await getDirectoryTeams();
  const indexableTeams = teams.filter((team) => team.isIndexable !== false);
  const groups = getDirectoryRegionGroups(indexableTeams, 3);
  const countries = Array.from(
    new Set(groups.map((group) => group.country).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  return (
    <main className="directory-page">
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teams">Global Team Directory</Link>
        <span aria-hidden="true">/</span>
        <span>Regions</span>
      </nav>

      <header className="directory-header">
        <p className="eyebrow">Explore by location</p>
        <h1>FIRST Tech Challenge Teams by Region</h1>
        <p>
          Browse regional directories for countries, states, and provinces with at least three
          public team listings. Regions appear as data becomes available.
        </p>
        <p className="directory-count">
          {groups.length} regional directories · {countries.length} countries represented
        </p>
      </header>

      {countries.length ? countries.map((country) => {
        const countryGroups = groups.filter((group) => group.country === country);
        return (
          <section className="directory-section" key={country}>
            <h2>{country}</h2>
            <div className="location-grid">
              {countryGroups.map((group) => (
                <article className="location-card compact" key={group.slug}>
                  <h3>{group.state || country}</h3>
                  <p>{group.teams.length.toLocaleString()} public FTC team records</p>
                  <Link href={"/teams/regions/" + group.slug}>
                    Explore {group.label} teams
                  </Link>
                </article>
              ))}
            </div>
          </section>
        );
      }) : (
        <section className="global-empty-state">
          <h2>Regional directories are loading</h2>
          <p>Try the global team search while regional coverage is refreshed.</p>
          <Link className="btn primary" href="/teams">Search all teams</Link>
        </section>
      )}
    </main>
  );
}
