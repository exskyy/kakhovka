const menuQuery = `{
  "previewCount": coalesce(*[_id == "menuSettings"][0].previewCount, 6),
  "categories": *[_type == "menuSection" && active != false] | order(sortOrder asc, _id asc) {
    _id, title, "dishes": *[_type == "menuItem" && section._ref == ^._id && available != false
      && defined(title) && price >= 0 && currency == "RUB"] | order(sortOrder asc, _id asc) {"name": title, price, featured, description, weightGrams, volumeMl, pieceCount}
  }
}`;

export async function fetchPublishedMenu({ project = 'yraqwdi0', dataset = 'production', useCdn = true } = {}) {
  const host = useCdn ? 'apicdn.sanity.io' : 'api.sanity.io';
  const url = new URL('https://' + project + '.' + host + '/v2025-02-19/data/query/' + encodeURIComponent(dataset));
  url.search = new URLSearchParams({ query: menuQuery, perspective: 'published' });
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Sanity вернул HTTP ' + response.status);
  const { result } = await response.json();
  if (!Array.isArray(result?.categories)) throw new Error('Sanity вернул меню в неожиданном формате');
  return result;
}
