import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const site = new URL(env.VITE_SITE_URL || 'https://kahovka.clients.site/');
  if (site.protocol !== 'https:' || site.href !== site.origin + '/') {
    throw new Error('VITE_SITE_URL должен содержать HTTPS-адрес корня сайта');
  }

  return {
    build: { modulePreload: { polyfill: false } },
    plugins: [{
      name: 'site-metadata',
      transformIndexHtml: {
        order: 'pre',
        handler: html => html.replaceAll('__SITE_URL__', site.href),
      },
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: 'User-agent: *\nAllow: /\nSitemap: ' + site.href + 'sitemap.xml\n',
        });
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
            '  <url><loc>' + site.href + '</loc></url>\n</urlset>\n',
        });
      },
    }],
  };
});
