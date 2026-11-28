"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Map from "@/components/Map";
import { supabase } from "@/lib/supabaseClient";

const EMPTY_FORM = {
  teamName: "",
  teamNumber: "",
  meetingLocation: "",
  contactInfo: "",
  description: "",
};

const geocodeAddress = async (address) => {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", address);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const response = await fetch(url.toString(), {
    headers: {
      "Accept-Language": "en",
    },
  });

  if (!response.ok) {
    throw new Error("Unable to reach the geocoding service.");
  }

  const data = await response.json();
  if (!data.length) {
    throw new Error("Address not found. Try adding a city or zip code.");
  }

  return {
    lat: Number.parseFloat(data[0].lat),
    lng: Number.parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
};

export default function HomeClient({ initialTeams = [], initialMapPoints = [], initialMapSummary = null }) {
  const [teams, setTeams] = useState(initialTeams);
  const [mapPoints, setMapPoints] = useState(initialMapPoints);
  const [mapStatus, setMapStatus] = useState(
    initialMapSummary?.message || "Loading global team locations…"
  );
  const [userLocation, setUserLocation] = useState(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [formStatus, setFormStatus] = useState("");
  const [authStatus, setAuthStatus] = useState("");
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTeams = useCallback(async () => {
    if (!supabase) {
      setTeams([]);
      return;
    }
    const { data, error } = await supabase
      .from("teams")
      .select(
        "id, name, team_number, description, address, apply_link, lat, lng, user_id, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setTeams([]);
      return;
    }

    // Hide a seeded (unowned) listing once the real team has linked itself.
    const claimedNumbers = new Set(
      (data || []).filter((team) => team.user_id).map((team) => String(team.team_number))
    );
    const normalized = (data || [])
      .filter((team) => team.user_id || !claimedNumbers.has(String(team.team_number)))
      .map((team) => ({
        ...team,
        lat: team.lat == null || team.lat === "" ? null : Number(team.lat),
        lng: team.lng == null || team.lng === "" ? null : Number(team.lng),
      }));
    setTeams(normalized);
  }, []);

  const fetchMapPoints = useCallback(async () => {
    try {
      const response = await fetch("/api/map/teams", { cache: "no-store" });
      if (!response.ok) throw new Error("The global map could not be refreshed.");
      const data = await response.json();
      setMapPoints(data.points || []);
      setMapStatus(data.summary?.message || "Global team locations updated.");
    } catch (error) {
      console.error("FTCConnect map refresh failed:", error);
      setMapStatus("The global map could not be refreshed. Showing the latest available locations.");
    }
  }, []);

  useEffect(() => {
    fetchTeams();
    fetchMapPoints();
  }, [fetchTeams, fetchMapPoints]);

  useEffect(() => {
    if (!supabase) {
      return undefined;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      fetchTeams();
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [fetchTeams]);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setMapStatus("Your browser does not support location services.");
      return;
    }

    setMapStatus("Locating you...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.latitude, position.coords.longitude];
        setUserLocation(coords);
        setMapStatus("Map centered on your location. Team pins and regional clusters remain visible where they fall within the current map view.");
      },
      () => {
        setMapStatus("Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleOpenLink = () => {
    if (!session) {
      setAuthStatus("Sign in to add your team.");
      setShowAuthModal(true);
      return;
    }
    setFormStatus("");
    setFormData(EMPTY_FORM);
    setShowLinkModal(true);
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    if (!supabase) {
      setAuthStatus("Supabase is not configured.");
      return;
    }
    if (!email.trim()) {
      setAuthStatus("Enter a valid email address.");
      return;
    }
    setAuthStatus("Sending magic link...");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      setAuthStatus(error.message);
      return;
    }

    setAuthStatus("Check your inbox for the sign-in link.");
    setEmail("");
  };

  const handleSignOut = async () => {
    if (!supabase) {
      setAuthStatus("Supabase is not configured.");
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthStatus("Unable to sign out right now.");
    } else {
      setAuthStatus("Signed out.");
    }
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!session) {
      setFormStatus("Sign in to add your team.");
      return;
    }
    if (!supabase) {
      setFormStatus("Supabase is not configured.");
      return;
    }

    const { teamName, teamNumber, meetingLocation, contactInfo, description } = formData;
    if (!teamName || !teamNumber || !meetingLocation || !contactInfo || !description) {
      setFormStatus("Please fill in every field.");
      return;
    }

    try {
      setIsSubmitting(true);
      setFormStatus("Looking up the address...");
      const geo = await geocodeAddress(meetingLocation);
      setFormStatus("Saving your team...");

      const { error } = await supabase.from("teams").insert({
        name: teamName,
        team_number: teamNumber,
        description,
        address: geo.displayName || meetingLocation,
        apply_link: contactInfo,
        lat: geo.lat,
        lng: geo.lng,
        user_id: session.user.id,
      });

      if (error) {
        throw new Error(error.message);
      }

      await Promise.all([fetchTeams(), fetchMapPoints()]);
      setFormStatus("Team added!");
      setFormData(EMPTY_FORM);
      setShowLinkModal(false);
    } catch (error) {
      setFormStatus(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTeam = async (teamId) => {
    if (!supabase) {
      setMapStatus("Supabase is not configured.");
      return;
    }
    const confirmed = window.confirm("Delete this team listing?");
    if (!confirmed) {
      return;
    }
    const { error } = await supabase.from("teams").delete().eq("id", teamId);
    if (error) {
      setMapStatus("Unable to delete this team right now.");
      return;
    }
    fetchTeams();
    fetchMapPoints();
    setMapStatus("Team removed.");
  };

  const isSignedIn = Boolean(session);
  const authButtonLabel = isSignedIn ? "Account" : "Sign in";
  const myTeams = isSignedIn
    ? teams.filter((team) => team.user_id === session?.user?.id)
    : [];

  return (
    <>
      <div className="page">
        <header className="hero">
          <button
            className="btn ghost auth-trigger"
            onClick={() => {
              setAuthStatus("");
              setShowAuthModal(true);
            }}
          >
            {authButtonLabel}
          </button>
          <p className="eyebrow">Powered by Ninjabotics</p>
          <h1>FTCConnect</h1>
          <p className="subtitle">Discover FIRST Tech Challenge teams around the world.</p>
          {isSignedIn && session?.user?.email ? (
            <p className="status-line">Signed in as {session.user.email}</p>
          ) : null}
        </header>

        <section className="map-wrap" aria-label="FTC team map">
          <Map teams={mapPoints} userLocation={userLocation} userRadiusMiles={15} />
          <div className="map-legend" aria-label="Map legend">
            <span className="map-legend-item"><i className="map-legend-pin" aria-hidden="true" />Precise team location</span>
            <span className="map-legend-item"><i className="map-legend-cluster" aria-hidden="true">#</i>Approximate regional count</span>
          </div>
          <div className="map-overlay">{mapStatus}</div>
        </section>

        <div className="cta-row">
          <Link className="btn primary" href="/teams">Search global directory</Link>
          <button className="btn ghost" onClick={handleLocate}>
            Use my location
          </button>
          <button className="btn primary" onClick={handleOpenLink}>
            Link your team
          </button>
        </div>

        <section className="directory-intro" aria-labelledby="directory-heading">
          <div className="directory-copy">
            <p className="eyebrow">FIRST Tech Challenge team directory</p>
            <h2 id="directory-heading">Discover FIRST Tech Challenge teams worldwide</h2>
            <p>
              FTCConnect is a community-built directory that helps students, families, mentors,
              and coaches discover FIRST Tech Challenge (FTC) robotics teams and connect with
              the global robotics community.
            </p>
            <p>
              Search teams by number, name, school, country, state, or province. Explore team profiles and find verified recruitment, mentorship, sponsorship, and collaboration opportunities.
            </p>
            <Link className="btn primary" href="/teams">Explore the FTC team directory</Link>
          </div>
          <div className="directory-featured">
            <h3>Explore FTCConnect</h3>
            <ul>
              <li><Link href="/teams">Search teams worldwide <span>By team number, school, and location</span></Link></li>
              <li><Link href="/teams/regions">Browse regions <span>Countries, states, and provinces</span></Link></li>
              <li><Link href="/community">Find community opportunities <span>Recruitment, mentors, sponsors, and collaboration</span></Link></li>
            </ul>
            <Link className="directory-all-link" href="/about">How FTCConnect works</Link>
          </div>
        </section>

        <section className="directory-faq" aria-labelledby="faq-heading">
          <div className="directory-faq-heading">
            <p className="eyebrow">About the platform</p>
            <h2 id="faq-heading">Connect with the FTC robotics community</h2>
          </div>
          <div>
            <h3>What is FIRST Tech Challenge?</h3>
            <p>
              FIRST Tech Challenge is a robotics program in which students design, build, and
              program robots while developing engineering, problem-solving, and teamwork skills.
            </p>
          </div>
          <div>
            <h3>How can I find an FTC team?</h3>
            <p>
              Search the global FTCConnect directory by team number, school, country, state, or province.
            </p>
          </div>
          <div>
            <h3>How can my team be listed?</h3>
            <p>
              Find your team profile in the global directory, then claim it to publish verified contact channels and opportunities.
            </p>
          </div>
        </section>

        <p className="independent-project-note">
          FTCConnect is an independent community directory and is not an official FIRST website
          or affiliated with FIRST.
        </p>
        <p className="site-footer-links">
          <Link href="/about">About FTCConnect and its data sources</Link>
          <Link href="/teams">Search the global team directory</Link>
          <Link href="/community">Community opportunities</Link>
        </p>

        {isSignedIn ? (
          <section className="my-teams" aria-label="Your teams">
            <div className="my-teams-header">
              <h2>Your teams</h2>
              <p>{myTeams.length ? `${myTeams.length} listing(s)` : "No teams yet."}</p>
            </div>
            <div className="my-team-list">
              {myTeams.length ? (
                myTeams.map((team) => (
                  <div className="my-team-card" key={team.id}>
                    <div>
                      <h3>
                        {team.name} {team.team_number ? `#${team.team_number}` : ""}
                      </h3>
                      <span>{team.address}</span>
                      <p><Link href={"/teams/" + encodeURIComponent(team.team_number)}>View profile / add verified contacts</Link></p>
                    </div>
                    <button
                      className="btn ghost"
                      type="button"
                      onClick={() => handleDeleteTeam(team.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))
              ) : (
                <p className="my-team-empty">Link your team to see it here.</p>
              )}
            </div>
          </section>
        ) : null}
      </div>

      <div className={`modal ${showLinkModal ? "show" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-card">
          <div className="modal-header">
            <h2>Link your team</h2>
            <button className="icon-btn" onClick={() => setShowLinkModal(false)} aria-label="Close">
              &times;
            </button>
          </div>
          <form className="link-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="team-name">Team Name</label>
              <input
                id="team-name"
                name="teamName"
                type="text"
                placeholder="e.g. RoboHawks"
                value={formData.teamName}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="team-number">Team Number</label>
              <input
                id="team-number"
                name="teamNumber"
                type="text"
                placeholder="e.g. 1234"
                value={formData.teamNumber}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="team-location">Public team meeting location</label>
              <input
                id="team-location"
                name="meetingLocation"
                type="text"
                placeholder="School or public venue address"
                value={formData.meetingLocation}
                onChange={handleInputChange}
                autoComplete="street-address"
                required
              />
              <p className="field-hint">Use a school or public venue address, never a student&apos;s home address. The location is looked up once when the form is submitted.</p>
            </div>
            <div className="field">
              <label htmlFor="team-contact">Public team website or contact channel</label>
              <input
                id="team-contact"
                name="contactInfo"
                type="text"
                placeholder="Public team website or contact channel"
                value={formData.contactInfo}
                onChange={handleInputChange}
                required
              />
              <p className="field-hint">Use only team-managed public contact channels. Do not enter students&apos; personal email addresses or phone numbers.</p>
            </div>
            <div className="field full">
              <label htmlFor="team-description">Description</label>
              <textarea
                id="team-description"
                name="description"
                rows="3"
                placeholder="What makes your team special?"
                value={formData.description}
                onChange={handleInputChange}
                required
              ></textarea>
            </div>
            {formStatus ? <p className="form-note full">{formStatus}</p> : null}
            <div className="modal-actions full">
              <button className="btn primary" type="submit" disabled={!isSignedIn || isSubmitting}>
                {isSubmitting ? "Saving..." : "Submit"}
              </button>
              <button
                className="btn ghost"
                type="button"
                onClick={() => setShowLinkModal(false)}
              >
                Close
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className={`modal ${showAuthModal ? "show" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-card small auth-card">
          <div className="modal-header">
            <h2>Account</h2>
            <button className="icon-btn" onClick={() => setShowAuthModal(false)} aria-label="Close">
              &times;
            </button>
          </div>
          {isSignedIn ? (
            <div className="auth-row">
              <p className="auth-status">Signed in as {session?.user?.email || "User"}</p>
              <button className="btn ghost" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <button className="btn primary" type="submit">
                Send magic link
              </button>
              {authStatus ? <p className="auth-status">{authStatus}</p> : null}
            </form>
          )}
        </div>
      </div>
    </>
  );
}
