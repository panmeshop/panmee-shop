import { createServerOnlyFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { resolveSupabasePublicConfig } from './config';
import { readHostingVariable } from './hosting-environment';

// Nitro attaches Cloudflare bindings to the request even when process.env is
// not populated. Never copy bindings to global state or expose private values.
export const getServerSupabaseVariable = createServerOnlyFn((name: string, request?: Request) => {
  let currentRequest = request;
  if (!currentRequest) {
    try { currentRequest = getRequest(); } catch { /* Non-request server execution. */ }
  }
  return readHostingVariable(currentRequest, typeof process === 'undefined' ? {} : process.env, name);
});

export const getServerSupabaseConfig = createServerOnlyFn(() =>
  resolveSupabasePublicConfig({
    SUPABASE_URL: getServerSupabaseVariable('SUPABASE_URL'),
    SUPABASE_PUBLISHABLE_KEY: getServerSupabaseVariable('SUPABASE_PUBLISHABLE_KEY'),
    SUPABASE_ANON_KEY: getServerSupabaseVariable('SUPABASE_ANON_KEY'),
    VITE_SUPABASE_URL: getServerSupabaseVariable('VITE_SUPABASE_URL'),
    VITE_SUPABASE_PUBLISHABLE_KEY: getServerSupabaseVariable('VITE_SUPABASE_PUBLISHABLE_KEY'),
    VITE_SUPABASE_ANON_KEY: getServerSupabaseVariable('VITE_SUPABASE_ANON_KEY'),
  }, {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  }),
);