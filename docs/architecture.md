# CREASPARK Architecture

CREASPARK is a Cloudflare-first multi-school website and portal.

## Runtime
- Astro renders public pages and portal shells.
- Solid islands power interactive login and dashboard widgets.
- Astro API routes run on Cloudflare Workers.
- PostgreSQL is accessed through Cloudflare Hyperdrive.
- R2 stores private attachments, circulars, project uploads, and module files.

## Tenant Boundary
Every school-owned table stores `school_id`. API routes must authorize the session role and school before reading or writing rows.

## Auth Boundary
Users may authenticate through:
- Email and password
- Mobile OTP
- Email OTP
- MFA for privileged users
- Future OAuth/SSO

## Current Implementation State
This repository includes a working UI, typed schema, auth utilities, mocked OTP delivery, and demo API responses. Production launch requires connecting real PostgreSQL migrations, SMS/email providers, and session-derived tenant context.
