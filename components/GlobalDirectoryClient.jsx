"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const PAGE_SIZE = 36;

function teamLocation(team) {
  return [team.city, team.state, team.country].filter(Boolean).join(", ") || team.address || "Location not listed";
}

export default function GlobalDirectoryClient({
  initialTeams = [],
  initialTotal = 0,
  initialCountries = [],
  initialRegions = [],
  sourceAvailable = false,
}) {
  const [teams, setTeams] = useState(initialTeams);
  const [total, setTotal] = useState(initialTotal);
  const [countries, setCountries] = useState(initialCountries);
  const [regions, setRegions] = useState(initialRegions);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [opportunity, setOpportunity] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sourceReady, setSourceReady] = useState(sourceAvailable);

  const stateOptions = useMemo(
    () =>
      Array.from(
        new Set(
          regions
            .filter((region) => (!country || region.country === country) && region.state)
            .map((region) => region.state)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [regions, country]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        q: query,
        country,
        state,
        opportunity,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });

      try {
        const response = await fetch("/api/directory/teams?" + params.toString(), {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("The team directory could not be loaded.");
        const payload = await response.json();
        setTeams(payload.results || []);
        setTotal(payload.total || 0);
        setCountries(payload.countries || []);
        setRegions(payload.regions || []);
        setSourceReady(Boolean(payload.sourceAvailable));
      } catch (fetchError) {
        if (fetchError.name !== "AbortError") {
          setError(fetchError.message || "The team directory could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, country, state, opportunity, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(query || country || state || opportunity);

  const clearFilters = () => {
    setQuery("");
    setCountry("");
    setState("");
    setOpportunity("");
    setPage(1);
  };

  return (
    <div className="global-directory">
      <section className="global-directory-search" aria-label="Search the global team directory">
        <label className="global-search-label" htmlFor="global-team-search">
          Search by team, number, school, city, state, or country
        </label>
        <input
          id="global-team-search"
          className="global-search-input"
          type="search"
          placeholder="Try a team name, number, or location"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
        />

        <div className="global-filter-row">
          <label>
            <span>Country</span>
            <select
              value={country}
              onChange={(event) => {
                setCountry(event.target.value);
                setState("");
                setPage(1);
              }}
            >
              <option value="">All countries</option>
              {countries.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            <span>State / province</span>
            <select
              value={state}
              onChange={(event) => {
                setState(event.target.value);
                setPage(1);
              }}
              disabled={!stateOptions.length}
            >
              <option value="">All states / provinces</option>
              {stateOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Team opportunities</span>
            <select value={opportunity} onChange={(event) => { setOpportunity(event.target.value); setPage(1); }}>
              <option value="">All opportunities</option>
              <option value="accepting">Accepting members</option>
              <option value="mentors">Seeking mentors</option>
              <option value="sponsors">Seeking sponsors</option>
              <option value="collaboration">Open to collaboration</option>
              <option value="offers">Offering resources / workshops</option>
            </select>
          </label>
          <button className="btn ghost" type="button" onClick={clearFilters} disabled={!hasFilters}>
            Clear filters
          </button>
        </div>

        <p className="global-filter-hint">Opportunity filters and contact links use only team-submitted information that has been manually verified.</p>
        <div className="global-directory-summary">
          <p>
            <strong>{total.toLocaleString()}</strong> matching teams
            {loading ? <span className="global-loading"> · Updating…</span> : null}
          </p>
          <Link href="/teams/regions">Browse all countries and regions</Link>
        </div>
      </section>

      {error ? <p className="global-directory-error" role="alert">{error}</p> : null}

      {teams.length ? (
        <>
          <section className="global-team-grid" aria-label="Team search results" aria-busy={loading}>
            {teams.map((team) => (
              <article className="global-team-card" key={team.team_number}>
                <div className="global-team-card-top">
                  <span className="global-team-kicker">{team.isOfficialRecord ? "FTCScout team record" : team.source === "FTCConnect curated" ? "Curated public listing" : "Community-submitted listing"}</span>
                  <span className="global-team-number">#{team.team_number}</span>
                </div>
                <h2>
                  <Link href={"/teams/" + encodeURIComponent(team.team_number)}>{team.name}</Link>
                </h2>
                {team.schoolName ? <p className="global-team-school">{team.schoolName}</p> : null}
                <p className="global-team-location">{teamLocation(team)}</p>
                {(team.recruitmentStatus === "accepting" || team.seekingMentors || team.seekingSponsors || team.openToCollaboration) ? (
                  <div className="team-opportunity-tags">
                    {team.recruitmentStatus === "accepting" ? <span>Accepting members</span> : null}
                    {team.seekingMentors ? <span>Seeking mentors</span> : null}
                    {team.seekingSponsors ? <span>Seeking sponsors</span> : null}
                    {team.openToCollaboration ? <span>Open to collaboration</span> : null}
                  </div>
                ) : null}
                {team.recruitmentDetails ? <p className="team-card-opportunity-detail"><strong>Recruitment:</strong> {team.recruitmentDetails}</p> : null}
                {team.mentorSkills?.length ? <p className="team-card-opportunity-detail"><strong>Mentor skills:</strong> {team.mentorSkills.slice(0, 3).join(" · ")}</p> : null}
                {team.sponsorNeeds?.length ? <p className="team-card-opportunity-detail"><strong>Sponsor needs:</strong> {team.sponsorNeeds.slice(0, 3).join(" · ")}</p> : null}
                {team.collaborationInterests?.length ? <p className="team-card-opportunity-detail"><strong>Collaboration:</strong> {team.collaborationInterests.slice(0, 3).join(" · ")}</p> : null}
                {team.teamOffers?.length ? <p className="team-card-opportunity-detail"><strong>Can offer:</strong> {team.teamOffers.slice(0, 3).join(" · ")}</p> : null}
                <div className="global-team-meta">
                  {team.rookieYear ? <span>Rookie year {team.rookieYear}</span> : null}
                  {team.sponsors?.length ? <span>{team.sponsors.slice(0, 2).join(" · ")}</span> : null}
                </div>
                <div className="global-team-actions">
                  <Link className="global-team-profile-link" href={"/teams/" + encodeURIComponent(team.team_number)}>
                    Team profile
                  </Link>
                  {team.website ? (
                    <a href={team.website} target="_blank" rel="noopener noreferrer">Website ↗</a>
                  ) : null}
                  {team.publicEmail ? <a href={"mailto:" + team.publicEmail}>Email team</a> : null}
                  {team.contactFormUrl ? <a href={team.contactFormUrl} target="_blank" rel="noopener noreferrer">Contact form ↗</a> : null}
                </div>
              </article>
            ))}
          </section>

          <nav className="global-pagination" aria-label="Team directory pages">
            <button
              className="btn ghost"
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button
              className="btn ghost"
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || loading}
            >
              Next
            </button>
          </nav>
        </>
      ) : (
        <section className="global-empty-state">
          <h2>{loading ? "Searching teams…" : "No teams match those filters"}</h2>
          <p>
            Try a different spelling, remove a location filter, or search by team number.
          </p>
          {hasFilters ? <button className="btn ghost" type="button" onClick={clearFilters}>Show all teams</button> : null}
        </section>
      )}

      <section className="global-directory-value">
        <p className="eyebrow">More than a team lookup</p>
        <h2>Find a team. Understand what it offers. Make a connection.</h2>
        <div className="global-value-grid">
          <article>
            <h3>Team profiles</h3>
            <p>Explore school affiliation, sponsors, rookie year, official websites, and team-shared contact channels.</p>
          </article>
          <article>
            <h3>Recruitment and mentorship</h3>
            <p>Find teams that have chosen to share whether they are accepting members or looking for mentors.</p>
          </article>
          <article>
            <h3>Collaboration</h3>
            <p>Discover teams open to sharing resources, hosting visits, or connecting with other robotics programs.</p>
          </article>
        </div>
        <Link className="btn primary" href="/community">Explore community opportunities</Link>
      </section>

      <p className="global-source-note">
        Team registration and competition information is sourced from <a href="https://ftcscout.org/" target="_blank" rel="noopener noreferrer">FTCScout</a>.
        Team websites and contact details may change; confirm information with the team.
        FTCConnect is independent and is not affiliated with FIRST or FTCScout.
        {sourceReady ? " Public team records are refreshed periodically." : " The global data source is temporarily unavailable; displayed results may be limited."}
      </p>
    </div>
  );
}
