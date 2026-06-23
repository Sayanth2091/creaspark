# CREASPARK Security Checklist

## Authentication
- Enforce verified email or verified mobile before login.
- Require MFA for `super_admin`, `school_admin`, and optionally teachers.
- Store OTP hashes only; OTPs must be single-use, expire within 5 minutes, and have resend cooldowns.
- Rate-limit OTP requests, login attempts, password reset, and file-signing routes.
- Add Cloudflare Turnstile to login, OTP request, password reset, and invite acceptance.

## Tenancy
- Every tenant-owned row must include `school_id`.
- Every API route must derive tenant context from a verified session, not from client input alone.
- Super admin access must be audited and narrowly permissioned.
- Add PostgreSQL row-level security policies before production data import.

## Files
- Keep R2 buckets private.
- Validate file type, extension, and size before upload.
- Serve files through short-lived signed URLs or server-mediated download.
- Scan high-risk file types before making them visible.

## Audit And Compliance
- Log admin actions, failed login attempts, OTP requests, MFA changes, file downloads, and permission changes.
- Avoid storing unnecessary student personal data.
- Add data export and deletion workflows before claiming GDPR or FERPA readiness.

## Deployment
- Keep secrets in Cloudflare environment variables, not source files.
- Enable Cloudflare WAF and bot protections.
- Set security headers at the edge.
- Send runtime errors to an observability provider before launch.
