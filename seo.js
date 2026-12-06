function siteRoot(value) {
  if (!value) return null;
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.href !== url.origin + '/') {
    throw new Error('SITE_URL должен содержать протокол и домен без пути, параметров и данных входа.');
  }
  return url.href;
}

export function restaurantSeo(value) {
  const root = siteRoot(value);
  const image = '/images/kitchen/braised-beef.webp';
  const restaurant = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: 'Каховка',
    telephone: '+74862445363',
    acceptsReservations: true,
    currenciesAccepted: 'RUB',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'ул. Тургенева, 16',
      addressLocality: 'Орёл',
      addressCountry: 'RU',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Sunday'],
        opens: '12:00',
        closes: '00:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Friday', 'Saturday'],
        opens: '12:00',
        closes: '02:00',
      },
    ],
    hasMap: 'https://yandex.ru/maps/org/kakhovka/1297017577/',
    sameAs: ['https://vk.ru/kakhovkabar', 'https://t.me/kakhovka_rest'],
    image: root ? new URL(image, root).href : image,
    hasMenu: root ? root + '#menu' : '#menu',
  };
  if (root) restaurant.url = root;

  return {
    name: 'restaurant-seo',
    transformIndexHtml() {
      const tags = [{
        tag: 'script',
        attrs: { type: 'application/ld+json' },
        children: JSON.stringify(restaurant),
      }];
      if (root) {
        tags.push(
          { tag: 'link', attrs: { rel: 'canonical', href: root } },
          { tag: 'meta', attrs: { property: 'og:url', content: root } },
          { tag: 'meta', attrs: { property: 'og:image', content: restaurant.image } },
          { tag: 'meta', attrs: { property: 'og:image:alt', content: 'Томлёное мясо с пюре и запечённой морковью' } },
          { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        );
      }
      return tags.map(tag => ({ ...tag, injectTo: 'head' }));
    },
    generateBundle() {
      let robots = 'User-agent: *\nAllow: /\n';
      if (root) {
        robots += '\nSitemap: ' + root + 'sitemap.xml\n';
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${root}</loc></url>
</urlset>
`,
        });
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
    },
  };
}
