import { expect, it, vi } from 'vitest';
import './page.js';

function setupObserver(allowMotion) {
  const observe = vi.fn();
  const unobserve = vi.fn();
  let notify;
  window.IntersectionObserver = class {
    constructor(callback) {
      notify = callback;
      this.observe = observe;
      this.unobserve = unobserve;
    }
  };
  vi.stubGlobal('IntersectionObserver', window.IntersectionObserver);
  vi.stubGlobal('matchMedia', query => ({
    matches: allowMotion && query === '(prefers-reduced-motion: no-preference)',
  }));
  return { observe, unobserve, intersect: entries => notify(entries) };
}

it('запускает анимацию только для попавшего в область просмотра элемента', async () => {
  const observer = setupObserver(true);
  await import('../src/text-reveal.js');
  const [visible, outside] = document.querySelectorAll('[data-reveal]');
  expect(observer.observe).toHaveBeenCalledWith(visible);
  expect(visible.classList.contains('reveal-pending')).toBe(true);
  observer.intersect([
    { target: visible, isIntersecting: true },
    { target: outside, isIntersecting: false },
  ]);
  expect(visible.classList.contains('reveal-enter')).toBe(true);
  expect(visible.classList.contains('reveal-pending')).toBe(false);
  expect(outside.classList.contains('reveal-pending')).toBe(true);
  expect(observer.unobserve.mock.calls).toEqual([[visible]]);
});

it('оставляет текст видимым при настройке уменьшенного движения', async () => {
  const observer = setupObserver(false);
  await import('../src/text-reveal.js');
  expect(observer.observe).not.toHaveBeenCalled();
  expect(document.querySelector('.reveal-pending')).toBeNull();
});
