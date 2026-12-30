import { createClient } from '@supabase/supabase-js';

console.log('Supabase URL loaded:', !!import.meta.env.VITE_SUPABASE_URL);
console.log('Supabase key loaded:', !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase environment variables are missing.');
}

export const supabase = createClient(supabaseUrl, supabaseKey);