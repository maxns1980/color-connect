
import { createClient } from '@supabase/supabase-js'; // Przywrócono "goły" specyfikator

// IMPORTANT: Replace with your actual Supabase Project URL and Anon Key.
// You can find these in your Supabase project settings under "API".
// The anon key is safe to expose in a browser environment for public data access.
const supabaseUrl = 'https://zodjwlkhhnpwwvquxjay.supabase.co'; 
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvZGp3bGtoaG5wd3d2cXV4amF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDkwODAyNTAsImV4cCI6MjA2NDY1NjI1MH0.JaOt4Sh_DgZEgLwJmuxHIsKwNUHA0_6fO0m-Vp22uw0';

// The previous check for placeholder credentials has been removed.
// It's assumed that actual valid credentials are now in place.
// If these were placeholders, the application would fail at runtime
// when trying to initialize or use the Supabase client.

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
