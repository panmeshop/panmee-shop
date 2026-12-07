import { expect, test } from 'bun:test';
import { readHostingVariable } from './hosting-environment';

test('reads saved Cloudflare bindings even when process.env is empty', () => {
  const request = Object.assign(new Request('https://panme.in'), { runtime: { cloudflare: { env: { SUPABASE_URL: 'https://existing.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'public-key', SUPABASE_SERVICE_ROLE_KEY: 'server-test-key' } } } });
  expect(readHostingVariable(request, {}, 'SUPABASE_URL')).toBe('https://existing.supabase.co');
  expect(readHostingVariable(request, {}, 'SUPABASE_PUBLISHABLE_KEY')).toBe('public-key');
  expect(readHostingVariable(request, {}, 'SUPABASE_SERVICE_ROLE_KEY')).toBe('server-test-key');
});

test('request bindings take priority over a stale process setting', () => {
  const request = Object.assign(new Request('https://panme.in'), { runtime: { cloudflare: { env: { SUPABASE_URL: 'https://current.supabase.co' } } } });
  expect(readHostingVariable(request, { SUPABASE_URL: 'https://stale.supabase.co' }, 'SUPABASE_URL')).toBe('https://current.supabase.co');
});

test('Node and preview use process settings when there is no Cloudflare binding', () => {
  expect(readHostingVariable(new Request('http://localhost'), { SUPABASE_URL: 'https://existing.supabase.co' }, 'SUPABASE_URL')).toBe('https://existing.supabase.co');
});

test('non-string Cloudflare bindings are not treated as credentials', () => {
  const request = Object.assign(new Request('https://panme.in'), { runtime: { cloudflare: { env: { SUPABASE_URL: { fetch() {} } } } } });
  expect(readHostingVariable(request, {}, 'SUPABASE_URL')).toBeUndefined();
});