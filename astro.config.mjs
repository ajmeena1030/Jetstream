// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";

const productionHost = (process.env.PRODUCTION_HOST || "jetstreamtech.io").toLowerCase();
const deployUrl = process.env.URL || "";
const deployHost = deployUrl ? new URL(deployUrl).hostname.toLowerCase() : "";
const isProductionHost = deployHost === productionHost;

export default defineConfig({
  site: isProductionHost ? `https://${productionHost}` : undefined,
  integrations: isProductionHost ? [sitemap()] : [],
  vite: {
    plugins: [tailwindcss()],
    define: {
      "import.meta.env.NETLIFY_URL": JSON.stringify(deployUrl),
      "import.meta.env.PRODUCTION_HOST": JSON.stringify(productionHost),
      "import.meta.env.PUBLIC_HS_PORTAL_ID": JSON.stringify(process.env.PUBLIC_HS_PORTAL_ID || ""),
      "import.meta.env.PUBLIC_HS_FORM_ID": JSON.stringify(process.env.PUBLIC_HS_FORM_ID || ""),
    },
  },
});
