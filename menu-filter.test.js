import test from 'node:test';
import assert from 'node:assert/strict';
import { shortcutCategories } from './src/menu-filter.js';

const categories = ['cold-starters', 'salads', 'hot-starters', 'hot-dishes', 'desserts']
  .map(id => ({ _id: 'kahovka-section-' + id }));

test('Быстрые ссылки выбирают нужные категории, включая обе группы закусок', () => {
  assert.deepEqual(shortcutCategories('starters', categories), [categories[0], categories[2]]);
  assert.deepEqual(shortcutCategories('salads', categories), [categories[1]]);
  assert.deepEqual(shortcutCategories('hot-dishes', categories), [categories[3]]);
  assert.deepEqual(shortcutCategories('desserts', categories), [categories[4]]);
});

test('Общая ссылка и отсутствующая категория снимают фильтр', () => {
  assert.deepEqual(shortcutCategories(undefined, categories), []);
  assert.deepEqual(shortcutCategories('salads', []), []);
  assert.deepEqual(shortcutCategories('starters', categories.slice(2)), [categories[2]]);
});
