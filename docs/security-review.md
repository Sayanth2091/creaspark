# CREASPARK Security Review

Date: 2026-06-23

Baseline: OWASP Top 10 web application risks, with code review focused on access control, auth/session handling, cryptography, security headers, dependency health, logging, and file handling.

## Fixed In This Pass

| Area | Finding | Fix |
| --- | --- | --- |
| Broken access control | Student and parent API calls could receive draft modules, draft announcements, draft circulars, or school-wide attendance/timetable/dashboard data. | Added role-aware filtering in modules, announcements, circulars, attendance, timetable, and dashboard APIs. |
| Identification and authentication failures | Browser sessions were stored in `localStorage`, making token theft easier after any XSS. | Login and OTP verification now set an HttpOnly `creaspark-session` cookie; portal fetches use same-origin credentials. |
| CSRF | Moving to cookies requires CSRF protection on state-changing routes. | Protected authenticated POST/PATCH routes now require `x-creaspark-csrf: 1` unless using an explicit bearer token. |
| Cryptographic failures | Local password hashing used a single SHA-256 digest. | New local seed hashes use PBKDF2-SHA256 with random salt and 210,000 iterations; legacy local hashes still verify for compatibility. |
| Security misconfiguration | Public pages and login screen displayed working local credentials. | Credentials were removed from the website/docs and placed in ignored local-only files. |
| Security misconfiguration | No app-wide browser hardening headers. | Added CSP, frame deny, nosniff, referrer policy, permissions policy, COOP, and no-store for auth/API pages. |
| Vulnerable components | `npm audit` found high-severity advisories in Wrangler/Miniflare/Undici. | Updated packages with `npm audit fix`; audit is clean after the update. |
| Logging and monitoring | Mock notification adapter logged OTP codes without checking environment. | OTP codes are logged only outside production. |
| File handling | Upload-signing route accepted arbitrary MIME types under the size limit. | Added an allowlist for common school document, image, CSV/text, and video MIME types. |
| Insecure design | User invites created accounts with a shared known temporary password. | Invites now create inactive pending-setup users and no longer return a temporary password. |

## Remaining Before Real Student Data

- Add real invite acceptance and password setup flow.
- Enforce actual MFA before portal access for privileged users.
- Replace local JSON persistence with production database access and database-level row policies.
- Add durable rate limiting with Cloudflare WAF/Rules/Turnstile; in-memory limits are only a local safety net.
- Implement private R2 upload/download flow with signed URLs and optional malware scanning for high-risk files.
- Add structured security audit events for failed auth, rate limits, file downloads, and permission changes.
- Add automated security regression tests for learner/parent API boundaries and CSRF rejection.
