// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // The GitHub Pages workflow sets both values. Local builds use the site root.
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  // Writes about.html instead of about/index.html, so addresses have no trailing slash.
  build: { format: 'file' },
});
