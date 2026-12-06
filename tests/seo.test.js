import { expect, it, vi } from 'vitest';
import { build } from 'vite';
import { JSDOM } from 'jsdom';
import { restaurantSeo } from '../seo.js';

async function buildPage(siteUrl) {
  const { output } = await build({
    configFile: false,
    plugins: [restaurantSeo(siteUrl)],
    build: { write: false },
    logLevel: 'silent',
  });
  const files = Object.fromEntries(output.map(file => [file.fileName, file.source]));
  const { document } = new JSDOM(files['index.html']).window;
  const restaurant = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
  return { files, document, restaurant };
}

it('без домена сохраняет разметку ресторана и пропускает абсолютные ссылки', async () => {
  const { files, document, restaurant } = await buildPage();
  expect(restaurant['@type']).toBe('Restaurant');
  expect(document.querySelector('a[href="tel:' + restaurant.telephone + '"]')).toBeTruthy();
  expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  expect(files['robots.txt']).not.toContain('Sitemap:');
  expect(files['sitemap.xml']).toBeUndefined();
});

it('использует единый адрес для карты сайта, разметки и соцсетей', async () => {
  const root = 'https://example.test/';
  const { files, document, restaurant } = await buildPage('https://example.test');
  expect(document.querySelector('link[rel="canonical"]').href).toBe(root);
  expect(document.querySelector('[property="og:url"]').content).toBe(root);
  expect(document.querySelector('[property="og:image"]').content).toBe(restaurant.image);
  expect(restaurant.image.startsWith(root)).toBe(true);
  expect(restaurant.hasMenu).toBe(root + '#menu');
  expect(files['robots.txt']).toContain('Sitemap: ' + root + 'sitemap.xml');
  const sitemap = new JSDOM(files['sitemap.xml'], { contentType: 'text/xml' });
  expect(sitemap.window.document.querySelector('loc').textContent).toBe(root);
});

it('отклоняет адрес отдельной страницы вместо корня сайта', () => {
  expect(() => restaurantSeo('https://example.test/menu')).toThrow(/SITE_URL/);
});

it('собирает меню и ресурсы для публикации в подпапке GitHub Pages', async () => {
  const menu = { previewCount: 6, categories: [] };
  const fetchMenu = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ result: menu }),
  );
  try {
    const { output } = await build({
      mode: 'github-pages',
      base: '/kakhovka/',
      build: { write: false },
      logLevel: 'silent',
    });
    const files = Object.fromEntries(output.map(file => [file.fileName, file.source]));
    const { document } = new JSDOM(files['index.html']).window;
    expect(document.querySelector('link[rel="stylesheet"]').getAttribute('href')).toMatch(/^\/kakhovka\/assets\/.+\.css$/);
    expect(document.querySelector('script[type="module"][src]').getAttribute('src')).toMatch(/^\/kakhovka\/assets\/.+\.js$/);
    expect(JSON.parse(files['menu.json'])).toEqual(menu);
    expect(fetchMenu).toHaveBeenCalledOnce();
    expect(fetchMenu.mock.calls[0][0].searchParams.get('perspective')).toBe('published');
  } finally {
    fetchMenu.mockRestore();
  }
});
