import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app is a client-only single-page app: Cloudflare serves index.html for every unknown path
// (wrangler.jsonc, not_found_handling "single-page-application"), the router in src/lib/router.ts takes over.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174 },
  preview: { port: 4174 },
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
