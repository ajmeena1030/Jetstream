/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly NETLIFY_URL: string;
  readonly PRODUCTION_HOST: string;
  readonly PUBLIC_HS_PORTAL_ID: string;
  readonly PUBLIC_HS_FORM_ID: string;
}
