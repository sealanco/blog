// @ts-check
import { defineConfig } from 'astro/config';

// The blog is deployed as a GitHub Pages project site at
// https://sealanco.github.io/blog/ by default.
// Override SITE_URL / BASE_PATH if you attach a custom domain or move the repo.
const site = process.env.SITE_URL || 'https://sealanco.github.io';
const base = process.env.BASE_PATH || '/blog';

export default defineConfig({
  site: 'https://blog.sealanco.dev',
  // remove base: '/blog'
  trailingSlash: 'always',
  markdown: {
    shikiConfig: {
      theme: 'vesper',
      wrap: true,
    },
  },
  devToolbar: {
    enabled: false,
  },
});
