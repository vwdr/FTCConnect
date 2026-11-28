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
  seeking_mentors: false,
  seeking_sponsors: false,
  open_to_collaboration: false,
  public_description: "",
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
        seeking_mentors: form.seeking_mentors,
        seeking_sponsors: form.seeking_sponsors,
        open_to_collaboration: form.open_to_collaboration,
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
          ? "The team profile database table is not installed yet. The site owner must run the latest supabase.sql migration."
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

        <div className="claim-checkbox-grid">
          <label><input type="checkbox" name="seeking_mentors" checked={form.seeking_mentors} onChange={updateField} /> Looking for mentors</label>
          <label><input type="checkbox" name="seeking_sponsors" checked={form.seeking_sponsors} onChange={updateField} /> Looking for sponsors</label>
          <label><input type="checkbox" name="open_to_collaboration" checked={form.open_to_collaboration} onChange={updateField} /> Open to team collaboration</label>
        </div>

        <label className="claim-attestation">
          <input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} />
          I am an authorized adult coach, mentor, or team representative, and the contact details above are approved for public use by this team.
        </label>

        <p className="team-contact-safety">
          Do not submit students' personal email addresses, phone numbers, home addresses, or private social accounts.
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
