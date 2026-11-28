"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

const EMPTY_FORM = {
  public_email: "",
  website_url: "",
  contact_form_url: "",
  instagram_url: "",
  facebook_url: "",
  youtube_url: "",
  discord_url: "",
  github_url: "",
  cad_url: "",
  recruitment_status: "not_listed",
  recruitment_details: "",
  seeking_mentors: false,
  mentor_skills: [],
  mentor_details: "",
  seeking_sponsors: false,
  sponsor_needs: [],
  sponsor_details: "",
  open_to_collaboration: false,
  collaboration_interests: [],
  collaboration_details: "",
  team_offers: [],
  public_description: "",
};

const CHOICE_OPTIONS = {
  mentor_skills: [
    "Programming / software",
    "Mechanical design",
    "CAD / 3D printing",
    "Electrical / wiring",
    "Business / fundraising",
    "Outreach / marketing",
    "Project management",
  ],
  sponsor_needs: [
    "Funding",
    "Robot parts / materials",
    "Tools / equipment",
    "Software / cloud services",
    "Workspace / facilities",
    "Travel / event costs",
    "Food / team supplies",
  ],
  collaboration_interests: [
    "Scrimmages / practice matches",
    "Joint build sessions",
    "Technical workshops",
    "Outreach / demonstrations",
    "Resource / parts sharing",
    "Joint events",
    "Cross-team mentoring",
  ],
  team_offers: [
    "Peer mentoring",
    "Host scrimmages",
    "Host technical workshops",
    "Community demos / outreach",
    "Share CAD / code resources",
    "Host team visits",
  ],
};

function optionalUrl(value, label) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : "https://" + raw;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error(label + " must be a valid website URL.");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error(label + " must begin with http:// or https://.");
  }
  return url.toString();
}

export default function TeamProfileClaimForm({ teamNumber, teamName }) {
  const [session, setSession] = useState(null);
  const [emailForLogin, setEmailForLogin] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [attested, setAttested] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => data?.subscription?.unsubscribe();
  }, []);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const toggleChoice = (field, choice) => {
    setForm((current) => {
      const selected = new Set(current[field] || []);
      if (selected.has(choice)) selected.delete(choice);
      else selected.add(choice);
      return { ...current, [field]: Array.from(selected) };
    });
  };

  const renderChoices = (field) => (
    <div className="claim-choice-grid">
      {CHOICE_OPTIONS[field].map((choice) => (
        <label key={choice}>
          <input
            type="checkbox"
            checked={(form[field] || []).includes(choice)}
            onChange={() => toggleChoice(field, choice)}
          />
          {choice}
        </label>
      ))}
    </div>
  );

  const sendLoginLink = async (event) => {
    event.preventDefault();
    if (!supabase) {
      setStatus("Supabase is not configured. The site owner must configure authentication first.");
      return;
    }
    if (!emailForLogin.trim()) {
      setStatus("Enter your team-managed email address.");
      return;
    }
    setBusy(true);
    setStatus("Sending sign-in link…");
    const { error } = await supabase.auth.signInWithOtp({
      email: emailForLogin.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setStatus(error ? error.message : "Check your inbox for the secure sign-in link.");
    setBusy(false);
  };

  const submitClaim = async (event) => {
    event.preventDefault();
    if (!supabase || !session) {
      setStatus("Sign in before submitting a team profile.");
      return;
    }
    if (!attested) {
      setStatus("Confirm that you are authorized to publish these team details.");
      return;
    }

    setBusy(true);
    setStatus("Submitting profile for review…");
    try {
      const payload = {
        team_number: teamNumber,
        team_name: teamName,
        claimed_by: session.user.id,
        verification_status: "pending",
        representative_attestation: true,
        public_email: form.public_email.trim() || null,
        website_url: optionalUrl(form.website_url, "Website"),
        contact_form_url: optionalUrl(form.contact_form_url, "Contact form"),
        instagram_url: optionalUrl(form.instagram_url, "Instagram"),
        facebook_url: optionalUrl(form.facebook_url, "Facebook"),
        youtube_url: optionalUrl(form.youtube_url, "YouTube"),
        discord_url: optionalUrl(form.discord_url, "Discord"),
        github_url: optionalUrl(form.github_url, "GitHub"),
        cad_url: optionalUrl(form.cad_url, "CAD / portfolio"),
        recruitment_status: form.recruitment_status,
        recruitment_details: form.recruitment_details.trim() || null,
        seeking_mentors: form.seeking_mentors,
        mentor_skills: form.mentor_skills,
        mentor_details: form.mentor_details.trim() || null,
        seeking_sponsors: form.seeking_sponsors,
        sponsor_needs: form.sponsor_needs,
        sponsor_details: form.sponsor_details.trim() || null,
        open_to_collaboration: form.open_to_collaboration,
        collaboration_interests: form.collaboration_interests,
        collaboration_details: form.collaboration_details.trim() || null,
        team_offers: form.team_offers,
        public_description: form.public_description.trim() || null,
      };

      const { error } = await supabase
        .from("team_profiles")
        .upsert(payload, { onConflict: "team_number" });

      if (error) throw new Error(error.message);
      setStatus("Submitted. Your contact information is private until an FTCConnect administrator verifies the team profile.");
    } catch (error) {
      setStatus(
        error.message.includes("team_profiles")
          ? "The team profile database schema is not ready. Run supabase.sql, then supabase/migrations/20261128_team_opportunity_details.sql in the Supabase SQL Editor."
          : error.message
      );
    } finally {
      setBusy(false);
    }
  };

  if (!supabase) {
    return <p className="global-directory-error">Team profile submissions are unavailable until Supabase is configured.</p>;
  }

  if (!session) {
    return (
      <section className="team-profile-card claim-form-card">
        <h2>Sign in as a team representative</h2>
        <p>Use a team-managed email address to receive a secure sign-in link. After signing in, return to this page to submit the profile.</p>
        <form className="claim-login-form" onSubmit={sendLoginLink}>
          <label htmlFor="claim-login-email">Team-managed email</label>
          <input
            id="claim-login-email"
            type="email"
            value={emailForLogin}
            onChange={(event) => setEmailForLogin(event.target.value)}
            placeholder="coach@school.org"
            required
          />
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send sign-in link"}
          </button>
        </form>
        {status ? <p className="form-note">{status}</p> : null}
      </section>
    );
  }

  return (
    <section className="team-profile-card claim-form-card">
      <p className="eyebrow">Signed in as {session.user.email || "team representative"}</p>
      <h2>Public team profile information</h2>
      <form className="claim-profile-form" onSubmit={submitClaim}>
        <div className="claim-form-grid">
          <label>
            Public team email (adult-managed)
            <input name="public_email" type="email" value={form.public_email} onChange={updateField} placeholder="team@school.org" />
          </label>
          <label>
            Official team website
            <input name="website_url" type="url" value={form.website_url} onChange={updateField} placeholder="https://…" />
          </label>
          <label>
            Contact form
            <input name="contact_form_url" type="url" value={form.contact_form_url} onChange={updateField} placeholder="https://…" />
          </label>
          <label>
            Instagram
            <input name="instagram_url" type="url" value={form.instagram_url} onChange={updateField} placeholder="https://instagram.com/…" />
          </label>
          <label>
            Facebook
            <input name="facebook_url" type="url" value={form.facebook_url} onChange={updateField} placeholder="https://facebook.com/…" />
          </label>
          <label>
            YouTube
            <input name="youtube_url" type="url" value={form.youtube_url} onChange={updateField} placeholder="https://youtube.com/…" />
          </label>
          <label>
            Discord invite or team server
            <input name="discord_url" type="url" value={form.discord_url} onChange={updateField} placeholder="https://discord.gg/…" />
          </label>
          <label>
            GitHub / code repository
            <input name="github_url" type="url" value={form.github_url} onChange={updateField} placeholder="https://github.com/…" />
          </label>
          <label>
            CAD / robot portfolio
            <input name="cad_url" type="url" value={form.cad_url} onChange={updateField} placeholder="https://…" />
          </label>
          <label>
            Recruitment status
            <select name="recruitment_status" value={form.recruitment_status} onChange={updateField}>
              <option value="not_listed">Not listed</option>
              <option value="accepting">Accepting new members</option>
              <option value="not_accepting">Not currently recruiting</option>
              <option value="ask_first">Contact us to ask</option>
            </select>
          </label>
        </div>

        <label className="claim-description-label">
          Public team introduction
          <textarea
            name="public_description"
            rows="4"
            maxLength="1200"
            value={form.public_description}
            onChange={updateField}
            placeholder="Share what your team builds, the community it serves, or the best way to get involved."
          />
        </label>

        <section className="claim-opportunity-section">
          <h3>Recruitment</h3>
          <p>Give prospective members practical details about joining your team.</p>
          <label className="claim-description-label">
            Recruitment details
            <textarea
              name="recruitment_details"
              rows="2"
              maxLength="800"
              value={form.recruitment_details}
              onChange={updateField}
              placeholder="Who can apply, which roles are open, and when should interested students reach out?"
            />
          </label>
        </section>

        <section className="claim-opportunity-section">
          <h3>Mentorship needs</h3>
          <label className="claim-checkbox-single">
            <input type="checkbox" name="seeking_mentors" checked={form.seeking_mentors} onChange={updateField} />
            We are looking for mentors
          </label>
          <p>Select the experience areas where your team would welcome help.</p>
          {renderChoices("mentor_skills")}
          <label className="claim-description-label">
            Mentorship details
            <textarea
              name="mentor_details"
              rows="2"
              maxLength="800"
              value={form.mentor_details}
              onChange={updateField}
              placeholder="Describe the type of mentor, time commitment, or support that would help."
            />
          </label>
        </section>

        <section className="claim-opportunity-section">
          <h3>Sponsorship needs</h3>
          <label className="claim-checkbox-single">
            <input type="checkbox" name="seeking_sponsors" checked={form.seeking_sponsors} onChange={updateField} />
            We are looking for sponsors or program support
          </label>
          <p>Choose the types of support that would be useful to your team.</p>
          {renderChoices("sponsor_needs")}
          <label className="claim-description-label">
            Sponsorship details
            <textarea
              name="sponsor_details"
              rows="2"
              maxLength="800"
              value={form.sponsor_details}
              onChange={updateField}
              placeholder="Explain what your team needs and how a sponsor could support the program."
            />
          </label>
        </section>

        <section className="claim-opportunity-section">
          <h3>Team-to-team collaboration</h3>
          <label className="claim-checkbox-single">
            <input type="checkbox" name="open_to_collaboration" checked={form.open_to_collaboration} onChange={updateField} />
            We are open to collaborating with other FTC teams
          </label>
          <p>Select the activities your team would be interested in.</p>
          {renderChoices("collaboration_interests")}
          <label className="claim-description-label">
            Collaboration details
            <textarea
              name="collaboration_details"
              rows="2"
              maxLength="800"
              value={form.collaboration_details}
              onChange={updateField}
              placeholder="Share preferred locations, dates, formats, or ways other teams can collaborate."
            />
          </label>
        </section>

        <section className="claim-opportunity-section">
          <h3>What your team can offer</h3>
          <p>Help other teams find resources or activities your program is willing to share.</p>
          {renderChoices("team_offers")}
        </section>

        <label className="claim-attestation">
          <input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} />
          I am an authorized adult coach, mentor, or team representative, and the contact details above are approved for public use by this team.
        </label>

        <p className="team-contact-safety">
          Do not submit students&apos; personal email addresses, phone numbers, home addresses, or private social accounts.
          Contact details are not displayed until the team profile is manually verified.
        </p>
        {status ? <p className="form-note">{status}</p> : null}
        <button className="btn primary" type="submit" disabled={busy || !attested}>
          {busy ? "Submitting…" : "Submit team profile for verification"}
        </button>
      </form>
    </section>
  );
}
