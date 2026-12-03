import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, vi } from 'vitest';
import html from '../index.html?raw';

beforeEach(() => {
  vi.resetModules();
  const { window } = new JSDOM(html, { url: 'https://example.test/' });
  vi.stubGlobal('window', window);
  vi.stubGlobal('document', window.document);
  vi.stubGlobal('location', window.location);
});

afterEach(() => {
  window.close();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
