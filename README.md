# Duenudge

**All-in-one workspace for overdue invoice follow-ups, leads, signed quotes, organization operations, and student tools.**

Live application: [duenudge-azure.vercel.app](https://duenudge-azure.vercel.app)

## Overview

- **Lead-to-Invoice Pipeline**: Public enquiry pages, client-signed quotes, one-click quote-to-invoice conversion, and timed payment reminder drafts.
- **Business & School Workspaces**: Track staff, payroll, attendance, students, fees, tasks, stock, and interactive campus/workspace maps.
- **Free Public Tools**: Late-fee calculator, overdue-invoice and quote follow-up email drafters, daily curated news, and free study/place discovery tools.
- **Authentication & Integrations**: Session auth, Google OAuth integration (`app/api/google/`), scheduled cron news refresh (`vercel.json`), and payment webhooks.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Database**: PostgreSQL (`pg`)
- **UI & Graphics**: Three.js (`three`), `@fontsource-variable/bricolage-grotesque`, `@fontsource/ibm-plex-mono`

## Project Structure

```text
duenudge/
├── app/            # Next.js App Router pages, public tools, and API routes
├── lib/            # Auth, database helpers, actions, news, and billing utilities
├── ui/             # Reusable UI components, forms, maps, and print views
├── vercel.json     # Scheduled cron job configuration
└── .env.example    # Required environment variable names (values kept private)
```

## Local Development & Build

1. Copy `.env.example` to `.env.local` and configure your private environment variables (never commit `.env.local`).
2. Install dependencies and build:

```bash
npm install
npm run build
```

## Environment Variables

Store all secrets privately in `.env.local` locally or in Vercel Project Settings → Environment Variables (`DATABASE_URL`, `SITE_URL`, `CRON_SECRET`, `ADMIN_CLAIM_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DODO_*`).
