import { expect, test } from 'bun:test';
import { resolveSupabasePublicConfig } from './config';

const url = 'https://existing-project.supabase.co';
const key = 'sb_publishable_test';

test('Cloudflare build settings work when unprefixed server variables are absent', () => {
  expect(resolveSupabasePublicConfig({}, { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key })).toEqual({ url, key });
});

test('Cloudflare runtime VITE settings work without build settings', () => {
  expect(resolveSupabasePublicConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key })).toEqual({ url, key });
});

test('explicit server settings take priority over build settings', () => {
  expect(resolveSupabasePublicConfig({ SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key }, { VITE_SUPABASE_URL: 'https://other.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'other-key' })).toEqual({ url, key });
});

test('legacy server anon key is accepted', () => {
  expect(resolveSupabasePublicConfig({ SUPABASE_URL: url, SUPABASE_ANON_KEY: 'legacy-anon' })).toEqual({ url, key: 'legacy-anon' });
});

test('legacy browser anon key is accepted', () => {
  expect(resolveSupabasePublicConfig({}, { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: 'legacy-anon' })).toEqual({ url, key: 'legacy-anon' });
});

test('service-role key can never substitute for a public key', () => {
  expect(() => resolveSupabasePublicConfig({ SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: 'private-key', SERVICE_ROLE_KEY: 'private-key' })).toThrow('Missing Supabase connection settings');
});

test('missing URL fails rather than connecting to another project', () => {
  expect(() => resolveSupabasePublicConfig({ SUPABASE_PUBLISHABLE_KEY: key })).toThrow('SUPABASE_URL / VITE_SUPABASE_URL');
});

test('missing configuration points to hosting settings, not Lovable Cloud', () => {
  expect(() => resolveSupabasePublicConfig({})).toThrow('Set these in your hosting environment and rebuild/redeploy');
});