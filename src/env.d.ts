/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

type Runtime = import('@astrojs/cloudflare').Runtime<Env>;

declare namespace App {
  interface Locals {
    runtime?: Runtime['runtime'];
    requestId?: string;
  }
}

interface Env {
  APP_NAME: string;
  ENVIRONMENT: string;
  DATABASE_URL?: string;
  JWT_ISSUER?: string;
  JWT_AUDIENCE?: string;
  JWT_SECRET?: string;
  OTP_PEPPER?: string;
  CREASPARK_FILES?: R2Bucket;
  HYPERDRIVE?: Hyperdrive;
}
