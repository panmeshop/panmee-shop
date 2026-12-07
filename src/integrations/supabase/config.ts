type SupabaseEnvironment = Readonly<Record<string, string | undefined>>;

// Public connection settings only. Never accept or return service-role keys here.
export function resolveSupabasePublicConfig(
  environment: SupabaseEnvironment,
  buildEnvironment: SupabaseEnvironment = {},
) {
  const url = environment['SUPABASE_URL'] || environment['VITE_SUPABASE_URL'] || buildEnvironment['VITE_SUPABASE_URL'];
  const key = environment['SUPABASE_PUBLISHABLE_KEY'] || environment['SUPABASE_ANON_KEY'] ||
    environment['VITE_SUPABASE_PUBLISHABLE_KEY'] || environment['VITE_SUPABASE_ANON_KEY'] ||
    buildEnvironment['VITE_SUPABASE_PUBLISHABLE_KEY'] || buildEnvironment['VITE_SUPABASE_ANON_KEY'];

  if (!url || !key) {
    const missing = [
      ...(!url ? ['SUPABASE_URL / VITE_SUPABASE_URL'] : []),
      ...(!key ? ['SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_PUBLISHABLE_KEY (or ANON_KEY)'] : []),
    ];
    throw new Error(`Missing Supabase connection settings: ${missing.join(', ')}. Set these in your hosting environment and rebuild/redeploy. Browser settings must be available as VITE_* variables during the build.`);
  }

  return { url, key };
}