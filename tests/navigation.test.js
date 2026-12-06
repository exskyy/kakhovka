import { beforeEach, expect, it, vi } from 'vitest';
import './page.js';

let compact;
let toggle;
let navigation;

beforeEach(async () => {
  compact = new window.EventTarget();
  compact.matches = true;
  window.matchMedia = vi.fn(() => compact);
  toggle = document.querySelector('.nav-toggle');
  navigation = document.getElementById(toggle.getAttribute('aria-controls'));
  await import('../src/navigation.js');
});

it('открывает навигацию на мобильном и возвращает фокус по Escape', () => {
  expect(toggle.hidden).toBe(false);
  expect(navigation.hidden).toBe(true);
  toggle.click();
  expect(navigation.hidden).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  const link = navigation.querySelector('a');
  link.focus();
  link.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(navigation.hidden).toBe(true);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(toggle);
});

it('закрывает навигацию при выборе ссылки и клике за пределами шапки', () => {
  toggle.click();
  navigation.querySelector('a').click();
  expect(navigation.hidden).toBe(true);
  toggle.click();
  document.querySelector('main').click();
  expect(navigation.hidden).toBe(true);
});

it('на широком экране показывает ссылки и переносит фокус со скрытой кнопки', () => {
  toggle.focus();
  compact.matches = false;
  compact.dispatchEvent(new window.Event('change'));
  expect(toggle.hidden).toBe(true);
  expect(navigation.hidden).toBe(false);
  expect(document.activeElement).toBe(navigation.querySelector('a'));
});
