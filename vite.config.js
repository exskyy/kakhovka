import { defineConfig, loadEnv } from 'vite';
import { restaurantSeo } from './seo.js';

export default defineConfig(({ mode }) => ({
  plugins: [restaurantSeo(loadEnv(mode, process.cwd(), 'SITE_URL').SITE_URL)],
  build: {
    modulePreload: { polyfill: false },
  },
}));
