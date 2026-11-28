# FTCConnect

FTCConnect is an independent community directory and interactive map for discovering FIRST Tech Challenge (FTC) robotics teams.

## Current directory coverage

The initial seeded directory focuses on New Jersey and nearby regional teams. The first dataset contains 112 public team listings compiled from FTCScout on October 17, 2026. It is not a complete national registry, and team details can change.

The public website includes:
- An interactive map of public FTC team listings.
- A regional team directory.
- A New Jersey directory with selected city-level directories where there are at least three curated public listings.
- Individual team profiles.
- A workflow for teams to submit or associate a public listing.

FTCConnect is independent and is not affiliated with or endorsed by FIRST or FTCScout.

## Data source

Initial seeded team records were compiled from public FTCScout data. See supabase/seed_teams.sql for the source date and inclusion notes. The public directory links to FTCScout so visitors can verify team details.

## Local development

Install dependencies and start the development server:

    npm install
    npm run dev

Open http://localhost:3000.

## Supabase setup

In the Supabase dashboard, open SQL Editor and run:

1. supabase.sql — creates the teams table, row-level security policies, and support for unclaimed seeded listings.
2. supabase/seed_teams.sql — loads the initial public team listings. Safe to re-run; it updates existing seeded rows.

Configure these environment variables in .env.local and in the deployment environment:

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY

The anon key is intended for browser use and access is constrained by the table's row-level security policies.

## SEO and indexing

- app/robots.js publishes the sitemap location.
- app/sitemap.js lists the homepage, About page, regional directory, New Jersey directory, and selected city directories.
- Public seeded team profiles are linked from the New Jersey directory. User-submitted individual profile pages remain noindex until an explicit indexing-consent flow is implemented.
- Verify ownership and monitor crawling/indexing through Google Search Console.

## Deployment

The project is configured for Next.js deployment on Vercel. Review the Vercel preview generated for each pull request before merging changes to main.
