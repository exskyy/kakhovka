const shortcuts = {
  starters: ['cold-starters', 'hot-starters'],
  salads: ['salads'],
  'hot-dishes': ['hot-dishes'],
  desserts: ['desserts'],
};

export function shortcutCategories(key, categories) {
  const ids = shortcuts[key] ?? [];
  return categories.filter(category => ids.some(id => category._id === 'kahovka-section-' + id));
}
