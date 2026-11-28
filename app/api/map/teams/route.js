import { NextResponse } from "next/server";
import { getDirectoryTeams } from "@/lib/publicTeams";
import { buildTeamMapPoints } from "@/lib/teamMap";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET() {
  const teams = await getDirectoryTeams();
  const mapData = buildTeamMapPoints(teams);
  return NextResponse.json(
    mapData,
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } }
  );
}
