import Link from "next/link";
import { getDirectoryTeams, getTeamLocation, getVerifiedTeamProfiles } from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 1800;
export const metadata = {
  title: "FTC Robotics Community Opportunities | FTCConnect",
  description: "Find FIRST Tech Challenge teams that are recruiting, seeking mentors or sponsors, open to collaboration, or offering resources to other robotics programs.",
  alternates: { canonical: "/community" },
  openGraph: {
    title: "FTC Robotics Community Opportunities | FTCConnect",
    description: "Connect with FTC teams that have published recruitment, mentorship, sponsorship, collaboration, and peer-support opportunities.",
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
      profile.open_to_collaboration ||
      (profile.team_offers || []).length > 0
    )
    .map((profile) => ({ ...profile, team: teamsByNumber.get(String(profile.team_number)) }));

  const categories = [
    { key: "recruitment", title: "Accepting new members", description: "Teams that have said they are currently recruiting.", matches: opportunities.filter((p) => p.recruitment_status === "accepting") },
    { key: "mentors", title: "Seeking mentors", description: "Teams looking for adult volunteers with technical or organizational experience.", matches: opportunities.filter((p) => p.seeking_mentors) },
    { key: "sponsors", title: "Seeking sponsors", description: "Teams interested in connecting with organizations that can support their program.", matches: opportunities.filter((p) => p.seeking_sponsors) },
    { key: "collaboration", title: "Open to collaboration", description: "Teams open to sharing resources, arranging visits, or connecting with other teams.", matches: opportunities.filter((p) => p.open_to_collaboration) },
    { key: "offers", title: "Offering resources and activities", description: "Teams willing to share skills, host workshops, or help other robotics programs.", matches: opportunities.filter((p) => (p.team_offers || []).length > 0) },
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
              const location = profile.team ? getTeamLocation(profile.team) : "";
              return (
                <article className="global-team-card" key={profile.team_number + category.title}>
                  <div className="global-team-card-top"><span className="global-team-kicker">Verified team profile</span><span className="global-team-number">#{profile.team_number}</span></div>
                  <h3><Link href={"/teams/" + encodeURIComponent(profile.team_number)}>{teamName}</Link></h3>
                  {location ? <p className="global-team-location">{location}</p> : null}
                  {profile.public_description ? <p>{profile.public_description}</p> : null}
                  {category.key === "recruitment" && profile.recruitment_details ? <p><strong>Recruitment:</strong> {profile.recruitment_details}</p> : null}
                  {category.key === "mentors" ? (
                    <>
                      {profile.mentor_skills?.length ? <p><strong>Helpful experience:</strong> {profile.mentor_skills.join(" · ")}</p> : null}
                      {profile.mentor_details ? <p>{profile.mentor_details}</p> : null}
                    </>
                  ) : null}
                  {category.key === "sponsors" ? (
                    <>
                      {profile.sponsor_needs?.length ? <p><strong>Support requested:</strong> {profile.sponsor_needs.join(" · ")}</p> : null}
                      {profile.sponsor_details ? <p>{profile.sponsor_details}</p> : null}
                    </>
                  ) : null}
                  {category.key === "offers" && profile.team_offers?.length ? <p><strong>Available to share:</strong> {profile.team_offers.join(" · ")}</p> : null}
                  {category.key === "collaboration" ? (
                    <>
                      {profile.collaboration_interests?.length ? <p><strong>Interested in:</strong> {profile.collaboration_interests.join(" · ")}</p> : null}
                      {profile.collaboration_details ? <p>{profile.collaboration_details}</p> : null}
                    </>
                  ) : null}
                  {profile.team_offers?.length ? <p><strong>Can offer:</strong> {profile.team_offers.join(" · ")}</p> : null}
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
        <p>Claim your team&apos;s profile, add team-managed contact channels, and choose which opportunities you want to publish. Contact details remain private until verified.</p>
        <Link className="btn primary" href="/teams">Find your team profile</Link>
      </section>
    </main>
  );
}
