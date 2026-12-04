const groups = document.querySelector('#menu-groups');
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
const filters = document.querySelector('#menu-filters');
const expand = document.querySelector('#menu-expand');
const retry = document.querySelector('#menu-retry');
const status = document.querySelector('#menu-status');
let categories = [];
const emptySelection = document.createElement('p');
emptySelection.textContent = 'В выбранной категории пока нет блюд.';
let expanded = location.hash === '#menu';
let selectedIds = [];

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function dishDetails(dish) {
  return [
    dish.weightGrams && dish.weightGrams + ' г',
    dish.volumeMl && dish.volumeMl + ' мл',
    dish.pieceCount && dish.pieceCount + ' шт.',
    dish.description,
  ].filter(Boolean).join(' · ');
}

function buildGroups(previewCount) {
  const dishes = categories.flatMap(category => category.dishes);
  dishes.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const preview = new Set(dishes.slice(0, previewCount));
  groups.replaceChildren();
  for (const category of categories) {
    const group = element('div', undefined, 'menu-group');
    group.dataset.categoryId = category._id;
    const list = element('ul');
    for (const dish of category.dishes) {
      const row = element('li');
      row.toggleAttribute('data-preview', preview.has(dish));
      const label = element('span', dish.name);
      const detail = dishDetails(dish);
      if (detail) label.append(element('small', detail, 'menu-detail'));
      row.append(label, element('span', undefined, 'menu-dots'), element('span', rubles.format(dish.price), 'menu-price'));
      list.append(row);
    }
    group.append(element('h3', category.title), list);
    groups.append(group);
  }
  groups.append(emptySelection);
}

function render() {
  let hasVisibleGroup = false;
  for (const group of groups.querySelectorAll('.menu-group')) {
    const selected = !selectedIds.length || selectedIds.includes(group.dataset.categoryId);
    group.hidden = expanded ? !selected : !group.querySelector('[data-preview]');
    if (!group.hidden) hasVisibleGroup = true;
  }
  emptySelection.hidden = !categories.length || hasVisibleGroup;
  groups.classList.toggle('is-preview', !expanded);
  for (const chip of filters.children) {
    const id = chip.dataset.categoryId;
    chip.setAttribute('aria-pressed', String(id ? selectedIds.includes(id) : !selectedIds.length));
  }
  filters.hidden = !expanded || !categories.length;
  expand.hidden = !categories.length;
  expand.textContent = expanded ? 'Свернуть меню ↑' : 'Развернуть полное меню ↓';
  expand.setAttribute('aria-expanded', String(expanded));
}

function buildFilters() {
  filters.replaceChildren();
  for (const category of [null, ...categories]) {
    const button = element('button', category?.title ?? 'Все');
    button.type = 'button';
    if (category) button.dataset.categoryId = category._id;
    button.addEventListener('click', () => {
      selectedIds = category ? [category._id] : [];
      render();
    });
    filters.append(button);
  }
}

async function fetchPublishedMenu() {
  const project = import.meta.env.VITE_SANITY_PROJECT_ID || 'yraqwdi0';
  const dataset = import.meta.env.VITE_SANITY_DATASET || 'production';
  const query = `{
    "previewCount": coalesce(*[_id == "menuSettings"][0].previewCount, 6),
    "categories": *[_type == "menuSection" && active != false] | order(sortOrder asc, _id asc) {
      _id, title, "dishes": *[_type == "menuItem" && section._ref == ^._id && available != false
        && defined(title) && price >= 0 && currency == "RUB"] | order(sortOrder asc, _id asc) {"name": title, price, featured, description, weightGrams, volumeMl, pieceCount}
    }
  }`;
  const url = new URL('https://' + project + '.apicdn.sanity.io/v2025-02-19/data/query/' + encodeURIComponent(dataset));
  url.search = new URLSearchParams({ query, perspective: 'published' });
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Menu request failed');
  return (await response.json()).result;
}

async function load() {
  retry.hidden = true;
  status.textContent = 'Загружаем меню…';
  try {
    const result = import.meta.env.DEV && import.meta.env.VITE_LOCAL_MENU_PREVIEW === 'true'
      ? (await import('./local-menu.js')).localMenu
      : await fetchPublishedMenu();
    categories = result.categories.filter(category => category.dishes.length);
    const count = result.previewCount;
    buildGroups(Number.isInteger(count) && count > 0 ? count : 6);
    status.textContent = categories.length ? '' : 'Меню пока не опубликовано.';
    buildFilters();
    render();
  } catch {
    status.textContent = 'Не удалось загрузить меню.';
    retry.hidden = false;
  }
}
expand.addEventListener('click', () => {
  expanded = !expanded;
  render();
  if (expanded) {
    filters.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    document.querySelector('#menu').scrollIntoView();
  }
});
for (const link of document.querySelectorAll('a[href="#menu"]')) {
  link.addEventListener('click', () => {
    selectedIds = link.dataset.menuCategories?.split(/\s+/) ?? [];
    expanded = true;
    render();
  });
}
retry.addEventListener('click', load);
load();
