/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that accepts a JSON POST of { rolle, email }. Empty = waitlist form only previews success. */
  readonly VITE_WAITLIST_ENDPOINT?: string;
  /** Umami website id, a UUID (src/lib/analytics.ts). Empty = no statistics (dev, PR previews, tests). */
  readonly VITE_UMAMI_WEBSITE_ID?: string;
}

interface Window {
  __revealFailsafe?: number;
}
