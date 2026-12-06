import { defineConfig, loadEnv } from 'vite';
import { restaurantSeo } from './seo.js';
import { fetchPublishedMenu } from './src/sanity-menu.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['SITE_URL', 'VITE_SITE_URL', 'VITE_SANITY_']);
  const plugins = [restaurantSeo(env.SITE_URL || env.VITE_SITE_URL)];

  if (mode === 'github-pages') {
    plugins.push({
      name: 'github-pages-menu',
      apply: 'build',
      async generateBundle() {
        try {
          const menu = await fetchPublishedMenu({
            project: env.VITE_SANITY_PROJECT_ID || undefined,
            dataset: env.VITE_SANITY_DATASET || undefined,
            useCdn: false,
          });
          this.emitFile({ type: 'asset', fileName: 'menu.json', source: JSON.stringify(menu) });
        } catch (error) {
          this.error('Не удалось получить опубликованное меню Sanity для GitHub Pages: ' + error.message);
        }
      },
    });
  }

  return {
    plugins,
    build: {
      modulePreload: { polyfill: false },
    },
  };
});
