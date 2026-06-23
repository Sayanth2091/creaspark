# CREASPARK Cloudflare Deployment

## Local Setup
1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set local values.
3. Run `npm run dev`.

## Cloudflare Setup
1. Create a Cloudflare Pages project named `creaspark`.
2. Create an R2 bucket named `creaspark-files`.
3. Create a managed PostgreSQL database through Neon, Supabase, or another provider.
4. Configure Cloudflare Hyperdrive and update `wrangler.toml`.
5. Add production secrets in Cloudflare Pages settings:
   - `JWT_SECRET`
   - `JWT_ISSUER`
   - `JWT_AUDIENCE`
   - `OTP_PEPPER`
   - SMS/email provider credentials
6. Run `npm run build` for local verification.
7. Run `npm run build:cf` for Cloudflare output.
8. Deploy with `npm run deploy`.

If `build:cf` fails locally on Windows inside Cloudflare's workerd runner, verify the same command in CI or a Linux shell before changing application code. The default project build uses the Node adapter so UI, routes, and TypeScript remain verifiable during development.

## Production Notes
- Replace the mock notification adapter with Twilio, MSG91, or another regional provider.
- Replace demo tenant context with session-derived context.
- Apply generated Drizzle migrations to PostgreSQL before enabling production traffic.
- Enable Cloudflare WAF, Turnstile, rate limiting, and access logs.
