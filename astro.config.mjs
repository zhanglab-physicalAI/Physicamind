// @ts-check
import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH come from the GitHub Pages workflow.
// Locally they default to the site root.
//   Project page:  SITE_URL=https://<user>.github.io  BASE_PATH=/<repo>
//   Custom domain: SITE_URL=https://www.example.com  BASE_PATH=/
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  // about.html, careers.html, ... at one folder level.
  // The original scripts load "assets/..." with relative paths, so every
  // page must sit in the same folder. GitHub Pages also serves /about.
  build: { format: 'file' },
  trailingSlash: 'ignore',
});
