import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicTeamByNumber,
  getSafeTeamUrl,
  getTeamLocation,
  getVerifiedTeamProfile,
} from "@/lib/publicTeams";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

async function getProfile(params) {
  const { teamNumber } = await params;
  const team = await getPublicTeamByNumber(teamNumber);
  if (!team) return null;
  const publicProfile = await getVerifiedTeamProfile(teamNumber);
  return { team, publicProfile };
}

export async function generateMetadata({ params }) {
  const result = await getProfile(params);
  if (!result) {
    return {
      title: "FTC Team Not Found",
      robots: { index: false, follow: false },
    };
  }

  const { team, publicProfile } = result;
  const location = getTeamLocation(team);
  const description =
    team.name +
    " is FIRST Tech Challenge team #" +
    team.team_number +
    (location !== "Location not listed" ? " in " + location : "") +
    ". Explore its school, sponsors, rookie year, official website, and team-published contact information on FTCConnect.";

  return {
    title: "FTC Team #" + team.team_number + ": " + team.name,
    description,
    alternates: {
      canonical: "/teams/" + encodeURIComponent(team.team_number),
    },
    robots: team.isOfficialRecord || publicProfile
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: team.name + " (#" + team.team_number + ") | FTCConnect",
      description,
      url: SITE_URL + "/teams/" + encodeURIComponent(team.team_number),
      type: "profile",
    },
  };
}

function ExternalLink({ href, label }) {
  const safeHref = getSafeTeamUrl(href);
  if (!safeHref) return null;
  return (
    <a href={safeHref} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}

function OpportunityTags({ items = [] }) {
  if (!Array.isArray(items) || !items.length) return null;
  return (
    <div className="team-opportunity-detail-tags">
      {items.map((item) => <span key={item}>{item}</span>)}
    </div>
  );
}


export default async function TeamProfilePage({ params }) {
  const result = await getProfile(params);
  if (!result) notFound();

  const { team, publicProfile } = result;
  const location = getTeamLocation(team);
  const website = publicProfile?.website_url || team.website || (!team.user_id ? team.apply_link : "") || "";
  const publicEmail = publicProfile?.public_email || "";
  const websiteUrl = getSafeTeamUrl(website);
  const contactFormUrl = getSafeTeamUrl(publicProfile?.contact_form_url);
  const socialLinks = [
    ["Instagram", publicProfile?.instagram_url],
    ["Facebook", publicProfile?.facebook_url],
    ["YouTube", publicProfile?.youtube_url],
    ["Discord", publicProfile?.discord_url],
    ["GitHub", publicProfile?.github_url],
    ["CAD / robot portfolio", publicProfile?.cad_url],
  ].filter(([, url]) => getSafeTeamUrl(url));

  const recruitmentLabel = {
    accepting: "Accepting new members",
    not_accepting: "Not currently recruiting",
    ask_first: "Contact the team to ask",
    not_listed: "Recruitment status not listed",
  }[publicProfile?.recruitment_status || "not_listed"];

  const pageUrl = SITE_URL + "/teams/" + encodeURIComponent(team.team_number);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: team.name + " (FIRST Tech Challenge Team #" + team.team_number + ")",
        identifier: team.team_number,
        description: team.description,
        url: pageUrl,
        ...(location !== "Location not listed"
          ? {
              address: {
                "@type": "PostalAddress",
                ...(team.city ? { addressLocality: team.city } : {}),
                ...(team.state ? { addressRegion: team.state } : {}),
                ...(team.country ? { addressCountry: team.country } : {}),
              },
            }
          : {}),
        ...(websiteUrl ? { sameAs: [websiteUrl] } : {}),
        ...(publicEmail
          ? {
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "team inquiries",
                email: publicEmail,
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "FTCConnect", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Global Team Directory", item: SITE_URL + "/teams" },
          { "@type": "ListItem", position: 3, name: team.name + " (#" + team.team_number + ")", item: pageUrl },
        ],
      },
    ],
  };

  return (
    <main className="directory-page team-profile-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teams">Global Team Directory</Link>
        <span aria-hidden="true">/</span>
        <span>Team #{team.team_number}</span>
      </nav>

      <header className="directory-header team-profile-header">
        <p className="eyebrow">FIRST Tech Challenge team profile</p>
        <h1>{team.name}</h1>
        <p className="team-profile-number">Team #{team.team_number}</p>
        <p className="team-location">{location}</p>
        {team.schoolName ? <p className="global-team-school">{team.schoolName}</p> : null}
        <p className="directory-count">
          {team.isOfficialRecord ? "Public FTCScout team record" : team.source === "FTCConnect curated" ? "Curated public listing" : "Community-submitted listing"}
        </p>
      </header>

      <section className="team-profile-card" aria-labelledby="team-details-heading">
        <h2 id="team-details-heading">Team details</h2>
        {team.description ? <p>{team.description}</p> : null}
        <dl className="team-detail-list">
          {team.schoolName ? <div><dt>School / organization</dt><dd>{team.schoolName}</dd></div> : null}
          {team.rookieYear ? <div><dt>Rookie year</dt><dd>{team.rookieYear}</dd></div> : null}
          {team.activeSeasons?.length ? <div><dt>Recorded seasons</dt><dd>{team.activeSeasons.join(", ")}</dd></div> : null}
          {team.sponsors?.length ? <div><dt>Listed sponsors</dt><dd>{team.sponsors.join(", ")}</dd></div> : null}
          {team.sourceUpdatedAt ? <div><dt>Source record updated</dt><dd>{new Date(team.sourceUpdatedAt).toLocaleDateString("en-US")}</dd></div> : null}
        </dl>
        {websiteUrl ? (
          <a className="btn primary" href={websiteUrl} target="_blank" rel="noopener noreferrer">
            Visit team website
          </a>
        ) : null}
        {team.isOfficialRecord ? (
          <p className="team-source-links">
            <a href={"https://ftcscout.org/teams/" + encodeURIComponent(team.team_number)} target="_blank" rel="noopener noreferrer">
              View team statistics and event history on FTCScout ↗
            </a>
          </p>
        ) : null}
      </section>

      <section className="team-profile-card" aria-labelledby="team-contact-heading">
        <div className="team-section-heading">
          <div>
            <p className="eyebrow">Team-published information</p>
            <h2 id="team-contact-heading">Contact and opportunities</h2>
          </div>
          {publicProfile ? <span className="verified-profile-label">Verified team profile</span> : null}
        </div>

        {publicProfile ? (
          <>
            <p className="recruitment-status">{recruitmentLabel}</p>
            {publicProfile.public_description ? <p>{publicProfile.public_description}</p> : null}
            <div className="team-contact-actions">
              {publicEmail ? <a className="btn primary" href={"mailto:" + publicEmail}>Email the team</a> : null}
              {contactFormUrl ? <a className="btn ghost" href={contactFormUrl} target="_blank" rel="noopener noreferrer">Contact form</a> : null}
              {publicEmail && publicProfile.seeking_sponsors ? (
                <a className="btn ghost" href={"mailto:" + publicEmail + "?subject=" + encodeURIComponent("Sponsorship inquiry for FTC Team #" + team.team_number)}>Discuss sponsorship</a>
              ) : null}
              {publicEmail && publicProfile.seeking_mentors ? (
                <a className="btn ghost" href={"mailto:" + publicEmail + "?subject=" + encodeURIComponent("Mentorship inquiry for FTC Team #" + team.team_number)}>Ask about mentoring</a>
              ) : null}
              {publicEmail && publicProfile.open_to_collaboration ? (
                <a className="btn ghost" href={"mailto:" + publicEmail + "?subject=" + encodeURIComponent("Collaboration proposal for FTC Team #" + team.team_number)}>Propose collaboration</a>
              ) : null}
            </div>
            {socialLinks.length ? (
              <ul className="team-social-links">
                {socialLinks.map(([label, url]) => (
                  <li key={label}><ExternalLink href={url} label={label} /></li>
                ))}
              </ul>
            ) : null}
            <div className="team-opportunity-tags">
              {publicProfile.recruitment_status === "accepting" ? <span>Accepting new members</span> : null}
              {publicProfile.seeking_mentors ? <span>Seeking mentors</span> : null}
              {publicProfile.seeking_sponsors ? <span>Seeking sponsors</span> : null}
              {publicProfile.open_to_collaboration ? <span>Open to collaboration</span> : null}
            </div>
            {publicProfile.recruitment_details ? (
              <div className="team-opportunity-detail">
                <h3>Joining the team</h3>
                <p>{publicProfile.recruitment_details}</p>
              </div>
            ) : null}
            {publicProfile.seeking_mentors ? (
              <div className="team-opportunity-detail">
                <h3>Mentorship needs</h3>
                <OpportunityTags items={publicProfile.mentor_skills} />
                {publicProfile.mentor_details ? <p>{publicProfile.mentor_details}</p> : null}
              </div>
            ) : null}
            {publicProfile.seeking_sponsors ? (
              <div className="team-opportunity-detail">
                <h3>Sponsorship needs</h3>
                <OpportunityTags items={publicProfile.sponsor_needs} />
                {publicProfile.sponsor_details ? <p>{publicProfile.sponsor_details}</p> : null}
              </div>
            ) : null}
            {publicProfile.open_to_collaboration ? (
              <div className="team-opportunity-detail">
                <h3>Collaboration interests</h3>
                <OpportunityTags items={publicProfile.collaboration_interests} />
                {publicProfile.collaboration_details ? <p>{publicProfile.collaboration_details}</p> : null}
              </div>
            ) : null}
            {publicProfile.team_offers?.length ? (
              <div className="team-opportunity-detail">
                <h3>What this team can offer</h3>
                <OpportunityTags items={publicProfile.team_offers} />
              </div>
            ) : null}
            <p className="team-verified-date">
              Team-shared information last verified {new Date(publicProfile.verified_at || publicProfile.updated_at).toLocaleDateString("en-US")}.
            </p>
          </>
        ) : (
          <>
            <p>
              No verified team-managed contact channels have been published yet. If you represent
              this team, you can claim the profile and add an official contact email, website,
              social links, recruitment status, and collaboration opportunities.
            </p>
            <Link className="btn primary" href={"/teams/" + encodeURIComponent(team.team_number) + "/claim"}>
              Claim this team profile
            </Link>
          </>
        )}
        <p className="team-contact-safety">
          FTCConnect only displays team contact details that an authorized team representative
          submits for public use. Do not publish students&apos; personal phone numbers or email addresses.
        </p>
      </section>

      <div className="team-profile-navigation">
        <Link className="directory-back-link" href="/teams">Browse the global team directory</Link>
        <Link className="directory-back-link" href="/community">Explore community opportunities</Link>
      </div>

      <p className="global-source-note">
        Public team registration and competition details are sourced from FTCScout.
        Team-submitted contact information is displayed only after manual verification.
        FTCConnect is an independent community platform and is not affiliated with FIRST or FTCScout.
      </p>
    </main>
  );
}
