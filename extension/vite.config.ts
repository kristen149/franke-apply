import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { crx, defineManifest } from '@crxjs/vite-plugin'

const manifest = defineManifest({
  manifest_version: 3,
  name: "1ClickApply",
  version: "1.0.0",
  description: "Auto-fill your applications on LinkedIn, StepStone, and more.",
  action: {
    default_popup: "index.html"
  },
  permissions: [
    "activeTab",
    "scripting",
    "storage"
  ],
  host_permissions: [
    "https://*.linkedin.com/*",
    "https://*.stepstone.de/*",
    "https://*.arbeitnow.com/*",
    "https://*.personio.com/*",
    "https://*.workday.com/*",
    "https://*.greenhouse.io/*",
    "https://*.lever.co/*"
  ],
  content_scripts: [
    {
      matches: ["<all_urls>"],
      js: ["src/content.tsx"]
    }
  ]
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    crx({ manifest }),
  ],
})
