import { beforeEach, expect, it, vi } from 'vitest';
import './page.js';

const result = {
  previewCount: 1,
  categories: [
    { _id: 'kahovka-section-soups', title: 'Супы', dishes: [{ name: 'Борщ', price: 390 }] },
    { _id: 'kahovka-section-salads', title: 'Салаты', dishes: [{ name: 'Цезарь', price: 480, featured: true, weightGrams: 200 }] },
    { _id: 'kahovka-section-drinks', title: 'Напитки', dishes: [] },
  ],
};

const byId = id => document.getElementById(id);
const labels = () => {
  const groups = byId('menu-groups');
  const rows = groups.classList.contains('is-preview') ? 'li[data-preview]' : 'li';
  return Array.from(groups.querySelectorAll('.menu-group:not([hidden]) ' + rows), row => row.firstChild.firstChild.textContent);
};
const response = data => ({ ok: true, json: async () => ({ result: data }) });

beforeEach(() => {
  vi.stubEnv('VITE_LOCAL_MENU_PREVIEW', 'false');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(result)));
  byId('menu').scrollIntoView = vi.fn();
});

it('показывает рекомендуемое блюдо, разворачивает меню и фильтрует категории', async () => {
  await import('../src/menu.js');
  expect(labels()).toEqual(['Цезарь']);
  expect(byId('menu-groups').textContent).toMatch(/480\s*₽/);
  expect(byId('menu-expand').hidden).toBe(false);
  byId('menu-expand').click();
  expect(labels()).toEqual(['Борщ', 'Цезарь']);
  expect(byId('menu-filters').hidden).toBe(false);
  expect(byId('menu-groups').querySelector('small').textContent).toBe('200 г');
  const chips = Array.from(byId('menu-filters').children);
  expect(chips.map(button => button.textContent)).toEqual(['Все', 'Супы', 'Салаты']);
  chips[1].click();
  expect(labels()).toEqual(['Борщ']);
  expect(chips.map(button => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  chips[0].click();
  expect(labels()).toEqual(['Борщ', 'Цезарь']);
  byId('menu-expand').click();
  expect(labels()).toEqual(['Цезарь']);
  expect(byId('menu-filters').hidden).toBe(true);
});

it('открывает полное меню при переходе по прямой ссылке', async () => {
  location.hash = '#menu';
  await import('../src/menu.js');
  expect(labels()).toEqual(['Борщ', 'Цезарь']);
  expect(byId('menu-expand').getAttribute('aria-expanded')).toBe('true');
});

it('применяет последний выбор до загрузки даже для короткого меню', async () => {
  let finishRequest;
  fetch.mockReturnValueOnce(new Promise(resolve => { finishRequest = resolve; }));
  await import('../src/menu.js');
  document.querySelector('[data-menu-categories$="hot-dishes"]').click();
  document.querySelector('[data-menu-categories$="salads"]').click();
  finishRequest(response({ ...result, previewCount: 6 }));
  await vi.waitFor(() => expect(labels()).toEqual(['Цезарь']));
  expect(byId('menu-filters').querySelector('[aria-pressed="true"]').textContent).toBe('Салаты');
  document.querySelector('a[href="#menu"]:not([data-menu-categories])').click();
  expect(labels()).toEqual(['Борщ', 'Цезарь']);
  expect(byId('menu-filters').querySelector('[aria-pressed="true"]').textContent).toBe('Все');
});

it('открывает нужные разделы локального каталога по ссылкам кухни', async () => {
  vi.stubEnv('VITE_LOCAL_MENU_PREVIEW', 'true');
  await import('../src/menu.js');
  await vi.waitFor(() => expect(byId('menu-filters').childElementCount).toBeGreaterThan(1));
  const sections = {
    'Закуски': ['Горячие закуски', 'Холодные закуски'],
    'Салаты': ['Салаты'],
    'Горячее': ['Горячие блюда'],
    'Десерты': ['Десерты'],
  };
  for (const [label, expected] of Object.entries(sections)) {
    Array.from(document.querySelectorAll('[data-menu-categories]')).find(link => link.textContent === label).click();
    const titles = selector => Array.from(document.querySelectorAll(selector), node => node.textContent).sort();
    expect(titles('#menu-groups .menu-group:not([hidden]) h3')).toEqual(expected);
    expect(titles('#menu-filters [aria-pressed="true"]')).toEqual(expected);
  }
});

it('показывает сообщение для пустого меню', async () => {
  fetch.mockResolvedValue(response({ previewCount: 6, categories: [] }));
  await import('../src/menu.js');
  expect(byId('menu-status').textContent).toBe('Меню пока не опубликовано.');
  expect(byId('menu-expand').hidden).toBe(true);
  expect(byId('menu-retry').hidden).toBe(true);
});

it('после ошибки сервера повторяет запрос по кнопке и показывает блюда', async () => {
  fetch.mockResolvedValueOnce({ ok: false });
  await import('../src/menu.js');
  expect(byId('menu-status').textContent).toBe('Не удалось загрузить меню.');
  expect(byId('menu-retry').hidden).toBe(false);
  byId('menu-retry').click();
  await vi.waitFor(() => expect(labels()).toEqual(['Цезарь']));
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(byId('menu-retry').hidden).toBe(true);
  expect(byId('menu-status').textContent).toBe('');
});

it('в демо запрашивает меню из сборки по адресу GitHub Pages', async () => {
  vi.stubEnv('MODE', 'github-pages');
  vi.stubEnv('BASE_URL', '/kakhovka/');
  fetch.mockResolvedValue({ ok: true, json: async () => result });
  await import('../src/menu.js');
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith('/kakhovka/menu.json', { signal: expect.any(AbortSignal) });
  expect(labels()).toEqual(['Цезарь']);
});

it('сохраняет все блюда в документе и открывает подробности короткого меню', async () => {
  fetch.mockResolvedValue(response({ ...result, previewCount: 6 }));
  await import('../src/menu.js');
  const detail = byId('menu-groups').querySelector('small');
  expect(detail.textContent).toBe('200 г');
  expect(byId('menu-expand').hidden).toBe(false);
  byId('menu-expand').click();
  expect(byId('menu-groups').classList.contains('is-preview')).toBe(false);
  expect(byId('menu-groups').querySelector('small')).toBe(detail);
});
