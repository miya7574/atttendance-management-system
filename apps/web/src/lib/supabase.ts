import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { appEnv } from './app-env';

const url = appEnv.VITE_SUPABASE_URL;
const publishableKey = appEnv.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && publishableKey ? createClient(url, publishableKey) : null;
