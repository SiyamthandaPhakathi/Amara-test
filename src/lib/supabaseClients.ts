import { createClient } from '@supabase/supabase-js';

// These grab the secure keys you pasted into your .env.local file earlier
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// This creates the single connection we will use across the whole app
export const supabase = createClient(supabaseUrl, supabaseAnonKey);