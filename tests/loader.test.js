import { afterEach, expect, it, vi } from 'vitest';
import './page.js';

afterEach(() => { vi.useRealTimers(); });

async function startLoading(result) {
  vi.useFakeTimers();
  const loader = document.querySelector('.page-loader');
  loader.getAnimations = () => [];
  document.querySelector('.hero .lounge img').decode = () => result;
  await import('../src/loader.js');
  return loader;
}

it('skips the overlay when the photo loads quickly', async () => {
  const loader = await startLoading(Promise.resolve());
  await vi.advanceTimersByTimeAsync(200);
  expect(loader.hidden).toBe(true);
  expect(loader.isConnected).toBe(false);
});

it.each(['resolve', 'reject'])('dismisses the overlay on image %s', async outcome => {
  const image = Promise.withResolvers();
  const loader = await startLoading(image.promise);
  await vi.advanceTimersByTimeAsync(200);
  expect(loader.hidden).toBe(false);
  image[outcome]();
  await vi.advanceTimersByTimeAsync(0);
  expect(loader.isConnected).toBe(false);
});

it('stops waiting for a stalled photo', async () => {
  const loader = await startLoading(new Promise(() => {}));
  await vi.advanceTimersByTimeAsync(4000);
  expect(loader.isConnected).toBe(false);
});
