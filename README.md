# CREASPARK

Creative Learning Management System for multiple schools.

Tagline: **Empowering Future Learning Through STEM, AI & Innovation**

## What Is Implemented
- Astro + TypeScript app configured for Cloudflare.
- Solid islands for interactive login and portal dashboards.
- Clean responsive public website.
- Role-aware portal UI for super admin, school admin, teacher, student, and parent.
- Functional portal sections for dashboard, school setup, announcements, circulars, modules, projects, users, security, and LMS roadmap.
- Public website sections for notices, circular summaries, approved modules, and STEM project showcase.
- Email/mobile OTP and password-oriented auth foundations.
- RBAC and tenant utility layer.
- Drizzle PostgreSQL schema for schools, users, classes, sections, modules, announcements, projects, files, OTP challenges, and audit logs.
- API routes for health checks, OTP request/verify, login token creation, announcements, circulars, modules, projects, user invites, and file upload signing.
- Cloudflare R2 and Hyperdrive bindings in `wrangler.toml`.
- Security, architecture, and deployment documentation.

## Commands
```bash
npm install
npm run dev
npm run check
npm run build
```

## Local Testing
The app now runs locally without PostgreSQL, SMS, email, R2, or Cloudflare services. API data is persisted in:

```text
.local-data/creaspark.json
```

Delete that file to reset seeded local data. The file is ignored by git.

Seeded local account details are kept in `LOCAL_CREDENTIALS.md`. That file is intentionally ignored by git and should not be deployed.

The login screen supports password login and OTP login. In local mode, OTP codes are displayed in the UI after requesting a code.

## Important Production Gaps
The local MVP is functional for testing, but production launch still requires:
- Real PostgreSQL database and migrations applied.
- Real SMS/email provider adapter replacing the mock notification sender.
- Cloudflare Turnstile widgets added to the rendered auth forms.
- R2 server-mediated upload/download implementation.
- Formal security review before handling real student data.

## Project Structure
```text
src/
  components/       Solid and Astro UI components
  db/               Drizzle schema and database client
  layouts/          Astro layouts
  lib/              Auth, RBAC, tenant, HTTP, notification helpers
  pages/            Public pages and API routes
docs/               Architecture, deployment, and security notes
drizzle/            Initial SQL migration
```
