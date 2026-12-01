import { createClient } from '@supabase/supabase-js'

/**
 * Single Supabase client for the whole app.
 *
 * Values come from environment variables only — never hardcode keys here.
 * Copy `.env.example` to `.env` and fill in your own project's values:
 *   VITE_SUPABASE_URL        e.g. https://your-project.supabase.co
 *   VITE_SUPABASE_ANON_KEY   your project's publishable / anon key
 *
 * Only the publishable/anon key belongs in the frontend. It is protected by
 * Row Level Security (Phase 2). The service_role key must NEVER be used here.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  // Surfaced in the console only — the UI still renders so Phase 1 pages can
  // be previewed before a local .env is configured.
  console.warn(
    'ReFind: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set. ' +
      'Copy .env.example to .env and fill in your Supabase project values.',
  )
}

export const supabase = createClient(
  supabaseUrl ?? 'https://placeholder.supabase.co',
  supabaseAnonKey ?? 'placeholder-anon-key',
)
