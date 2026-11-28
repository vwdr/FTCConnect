import Link from "next/link";
import { getDirectoryTeams, getVerifiedTeamProfiles } from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 1800;
export const metadata = {
  title: "FTC Robotics Community Opportunities | FTCConnect",
  description: "Find FIRST Tech Challenge teams that are accepting members, seeking mentors or sponsors, or open to collaboration with other robotics programs.",
  alternates: { canonical: "/community" },
  openGraph: {
    title: "FTC Robotics Community Opportunities | FTCConnect",
    description: "Connect with FTC teams that have published recruitment, mentorship, sponsorship, and collaboration opportunities.",
    url: SITE_URL + "/community",
    type: "website",
  },
};

export default async function CommunityPage() {
  const [profiles, teams] = await Promise.all([getVerifiedTeamProfiles(), getDirectoryTeams()]);
  const teamsByNumber = new Map(teams.map((team) => [String(team.team_number), team]));
  const opportunities = profiles
    .filter((profile) =>
      profile.recruitment_status === "accepting" ||
      profile.seeking_mentors ||
      profile.seeking_sponsors ||
      profile.open_to_collaboration
    )
    .map((profile) => ({ ...profile, team: teamsByNumber.get(String(profile.team_number)) }));

  const categories = [
    { title: "Accepting new members", description: "Teams that have said they are currently recruiting.", matches: opportunities.filter((p) => p.recruitment_status === "accepting") },
    { title: "Seeking mentors", description: "Teams looking for adult volunteers with technical or organizational experience.", matches: opportunities.filter((p) => p.seeking_mentors) },
    { title: "Seeking sponsors", description: "Teams interested in connecting with organizations that can support their program.", matches: opportunities.filter((p) => p.seeking_sponsors) },
    { title: "Open to collaboration", description: "Teams open to sharing resources, arranging visits, or connecting with other teams.", matches: opportunities.filter((p) => p.open_to_collaboration) },
  ];

  return (
    <main className="directory-page community-page">
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link><span aria-hidden="true">/</span>
        <Link href="/teams">Global Team Directory</Link><span aria-hidden="true">/</span>
        <span>Community opportunities</span>
      </nav>
      <header className="directory-header">
        <p className="eyebrow">The FTC community, connected</p>
        <h1>Find More Than a Team Number</h1>
        <p>Discover teams that have chosen to share what they need and what they can offer. Opportunities are published by team representatives and shown only after profile verification.</p>
      </header>
      {opportunities.length ? categories.map((category) => category.matches.length ? (
        <section className="directory-section" key={category.title}>
          <h2>{category.title}</h2><p>{category.description}</p>
          <div className="global-team-grid">
            {category.matches.map((profile) => {
              const teamName = profile.team?.name || profile.team_name;
              const location = profile.team ? [profile.team.city, profile.team.state, profile.team.country].filter(Boolean).join(", ") : "";
              return (
                <article className="global-team-card" key={profile.team_number + category.title}>
                  <div className="global-team-card-top"><span className="global-team-kicker">Verified team profile</span><span className="global-team-number">#{profile.team_number}</span></div>
                  <h3><Link href={"/teams/" + encodeURIComponent(profile.team_number)}>{teamName}</Link></h3>
                  {location ? <p className="global-team-location">{location}</p> : null}
                  {profile.public_description ? <p>{profile.public_description}</p> : null}
                  <Link className="global-team-profile-link" href={"/teams/" + encodeURIComponent(profile.team_number)}>View team profile and contact details</Link>
                </article>
              );
            })}
          </div>
        </section>
      ) : null) : (
        <section className="global-empty-state">
          <h2>Community opportunities are just getting started</h2>
          <p>Team representatives can claim a profile and publish whether they are recruiting, seeking mentors or sponsors, or open to collaboration. Details appear here after review.</p>
          <Link className="btn primary" href="/teams">Find a team to connect with</Link>
        </section>
      )}
      <section className="directory-section">
        <h2>Want your team to appear here?</h2>
        <p>Claim your team's profile, add team-managed contact channels, and choose which opportunities you want to publish. Contact details remain private until verified.</p>
        <Link className="btn primary" href="/teams">Find your team profile</Link>
      </section>
    </main>
  );
}
