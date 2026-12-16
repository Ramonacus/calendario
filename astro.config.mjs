import { defineConfig } from 'astro/config';

// Override SITE/BASE for GitHub Pages, e.g. SITE=https://user.github.io BASE=/calendario-ramoniano
export default defineConfig({
  site: process.env.SITE,
  base: process.env.BASE ?? '/',
});
