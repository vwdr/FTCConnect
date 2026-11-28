import Link from "next/link";
import { notFound } from "next/navigation";
import TeamProfileClaimForm from "@/components/TeamProfileClaimForm";
import { getPublicTeamByNumber } from "@/lib/publicTeams";

export const metadata = {
  title: "Claim a Team Profile | FTCConnect",
  robots: { index: false, follow: false },
};

export default async function ClaimTeamPage({ params }) {
  const { teamNumber } = await params;
  const team = await getPublicTeamByNumber(teamNumber);
  if (!team) notFound();

  return (
    <main className="directory-page claim-team-page">
      <nav className="directory-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">FTCConnect</Link>
        <span aria-hidden="true">/</span>
        <Link href="/teams">Global Team Directory</Link>
        <span aria-hidden="true">/</span>
        <Link href={"/teams/" + encodeURIComponent(team.team_number)}>{team.name}</Link>
        <span aria-hidden="true">/</span>
        <span>Claim profile</span>
      </nav>
      <header className="directory-header">
        <p className="eyebrow">Team representative tools</p>
        <h1>Claim Team #{team.team_number}</h1>
        <p>
          Add team-managed contact channels, recruitment information, and collaboration
          opportunities to the public profile for {team.name}.
        </p>
      </header>
      <TeamProfileClaimForm teamNumber={String(team.team_number)} teamName={team.name} />
      <p className="team-contact-safety">
        Submitted details remain private until reviewed and approved. Only public team contact
        information should be submitted; do not enter students&apos; personal contact details.
      </p>
    </main>
  );
}
