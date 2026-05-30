# Patina MVP

Patina is a private wardrobe app that turns fit pics into wear history. The MVP in this repository is a responsive TypeScript web app with local demo persistence and a Supabase-ready schema.

## What is implemented

- Local sign up / login flow for the demo.
- Responsive calm editorial wardrobe dashboard.
- Fit-pic upload with image type and 10 MB validation.
- AI clothing-slot detection stub that returns editable structured suggestions without brand hallucination.
- Confirmation workflow: match existing item, create new item, skip item, or add manually.
- Wear-event logging with one item / calendar-day duplicate prevention.
- Cost-per-wear, net cost-per-wear if sold, days-owned, and status-label calculations.
- Item detail, manual wear events, edit/archive, and outfit history views.
- Seed data for Auralee, Prada, Lemaire, and Uniqlo example items.
- `supabase/schema.sql` with RLS policies for a production Supabase migration.

## Run locally

```bash
npm run build
npm run dev
```

Open <http://localhost:3000>. Demo data is stored in `localStorage` under `patina-mvp-state-v1`.

## Production integration notes

The static MVP is intentionally dependency-light because package registry access can be restricted in this environment. For a production Next.js + Supabase implementation, reuse:

- `supabase/schema.sql` for private user-scoped tables and duplicate wear prevention.
- The AI prompt and normalized JSON shape represented by the local `analyzeOutfitImage` stub.
- The derived metric and status-label rules in `src/app.ts`.
