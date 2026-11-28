# FTCConnect

FTCConnect is an independent global discovery and community platform for FIRST Tech Challenge (FTC) robotics teams.

## Product direction

FTCConnect complements official FIRST team/event search and FTCScout statistics by focusing on the connection layer:
- Global team search by team number, name, school, country, state, and province.
- Public team profiles with school affiliation, sponsors, rookie year, and official website.
- Team-managed contact channels, shown only after manual verification.
- Detailed recruitment information and structured mentor skill needs.
- Sponsor needs across funding, materials, equipment, software, workspace, and travel.
- Team-to-team collaboration interests such as scrimmages, joint build sessions, workshops, outreach, and resource sharing.
- Team offers such as peer mentoring, workshops, scrimmages, and public CAD/code resources.
- Public code/CAD/robot portfolio links.
- Regional directories generated from available team records.

## Data sources and coverage

The global team directory uses the public FTCScout REST API:
- API: https://ftcscout-api.mmathijs.nl/rest/v1
- Team search: /teams/search
- Team details: /teams/:number
- API documentation: https://ftcscout.mmathijs.nl/api

FTCScout documents the team search endpoint as the route for retrieving all teams. FTCConnect caches this upstream response for 24 hours to reduce load and respect API rate limits. Team location fields are supplied by the source; FTCConnect does not invent missing states, countries, websites, or contact details.

The FIRST Tech Challenge API is not currently integrated directly. FIRST requires API credentials, asks developers to link back to its API information page, and prohibits commercial use of data obtained through that API. Review all applicable terms before any commercial use or large-scale redistribution of third-party data.

FTCConnect is independent and is not affiliated with or endorsed by FIRST or FTCScout.

## Team contact information and profile verification

Team registration data does not reliably contain public email addresses or recruitment contacts. FTCConnect does not scrape or guess personal contact details.

A team representative can claim a profile and submit:
- An adult-managed public team email or contact form.
- Official website and public social channels.
- GitHub, CAD, or robot portfolio links.
- Recruitment status, mentor needs, sponsor needs, and collaboration interests.

Submitted details are private until manually verified. The representative must attest that they are authorized to publish the details and that the channels are approved for public use. Do not publish students' personal phone numbers, email addresses, home addresses, or private social accounts.

To enable these features, run the latest supabase.sql in the Supabase SQL Editor. If the original profile table already exists, the idempotent ALTER TABLE statements add the new opportunity columns without deleting existing profiles. The standalone supabase/migrations/20261128_team_opportunity_details.sql file contains only the detailed-opportunity migration. Claims are stored in public.team_profiles with verification_status='pending'. Review a claim before setting verification_status='verified' and verified_at=now() in Supabase. Only verified profiles are publicly readable. If a representative resubmits an approved profile, it returns to pending review and is hidden until reapproved.

## Local development

    npm install
    npm run dev

Open http://localhost:3000.

## Supabase setup

In the Supabase dashboard, open SQL Editor and run supabase.sql. This creates the teams table, row-level security policies, optional verified team profile submissions, and timestamp triggers.

Then run supabase/seed_teams.sql to load the original curated map listings. The original seed set is a small regional subset used for precise map pins; it is not the global directory. The homepage map also groups global records without coordinates into approximate state, province, or country clusters. U.S. state and Canadian province centers are used where available; country-level fallback centers are derived from the mledoze/countries database and attributed under ODbL in DATA_LICENSES.md. These regional markers are clearly labeled and do not represent exact team addresses.

Configure these environment variables in .env.local and in Vercel:

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

The anon key is intended for browser use and access is constrained by row-level security policies.

## Global data and SEO

- lib/ftcScout.js retrieves and caches public FTCScout team data.
- app/api/directory/teams/route.js supports search and country/state filters.
- app/teams is the global team finder.
- app/teams/regions provides country/state/province directories where there are at least three indexable teams.
- app/sitemap.js includes indexable global team profiles and regional pages.
- app/robots.js publishes the sitemap location.
- User-submitted profiles are not indexed until they correspond to a public team record or have a verified profile.

## Deployment

The project is configured for Next.js deployment on Vercel. Review the Vercel preview and build checks before merging changes to main.
