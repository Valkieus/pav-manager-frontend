import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import { SupMaintenance } from './SupMaintenance';
import { SupDedupe } from './SupDedupe';

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('@/lib/utils', () => ({ cn: (...classes) => classes.filter(Boolean).join(' ') }), { virtual: true });
jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const findButton = (host, text) => [...host.querySelectorAll('button')].find((button) => button.textContent.includes(text));

let host;
let root;

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  root = createRoot(host);
  axios.get.mockReset();
  axios.post.mockReset().mockResolvedValue({ data: {} });
});

afterEach(() => {
  act(() => root.unmount());
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

it('reports unknown protections and prevents applying retention against an older backend', async () => {
  axios.get.mockImplementation((url) => url.endsWith('/protections')
    ? Promise.reject(new Error('Endpoint unavailable')) : Promise.resolve({ data: {} }));
  await act(async () => root.render(<SupMaintenance isSuperAdmin={() => true} />));
  expect(host.textContent).toContain('État des protections LED non confirmé');
  expect(findButton(host, 'Appliquer la rétention').disabled).toBe(true);
});

it('uses the reported runtime state and retains the separate snapshot action', async () => {
  axios.get.mockImplementation((url) => Promise.resolve({ data: url.endsWith('/protections') ? {
    automatic_migration: false, automatic_rebalance: true, cloudinary_release: false,
    dedupe_mode: 'simulation', destructive_led_cleanup: false, snapshot_retention: true,
  } : {} }));
  await act(async () => root.render(<SupMaintenance isSuperAdmin={() => true} />));
  expect(host.textContent).toContain('Migration automatique : désactivée');
  expect(host.textContent).toContain('Équilibrage automatique : activé');
  expect(host.textContent).toContain('Dédoublonnage : simulation seule');
  expect(findButton(host, 'Appliquer la rétention').disabled).toBe(false);
});

it('only sends simulation requests for duplicate analysis', async () => {
  axios.get.mockResolvedValue({ data: { targets: ['B2'], running: false } });
  await act(async () => root.render(<SupDedupe isSuperAdmin={() => true} />));
  expect(findButton(host, 'Supprimer les copies').disabled).toBe(true);
  await act(async () => findButton(host, 'Analyser').click());
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/led/storage/dedupe'), { max_copies: 1, dry_run: true });
});
