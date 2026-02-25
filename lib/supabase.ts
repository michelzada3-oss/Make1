import { createClient } from '@supabase/supabase-js';

// Fallbacks explícitos fornecidos para garantir conexão imediata
const FALLBACK_URL = 'https://obqtvczrommnclysunel.supabase.co';
const FALLBACK_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9icXR2Y3pyb21tbmNseXN1bmVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MTk1ODcsImV4cCI6MjA4MTI5NTU4N30.yYyA0VY7sgH5r3TAzHaK3b4djNnD_2bTWxcOcIWTAj8';

// Tenta usar as variáveis injetadas pelo Vite, mas se falhar, usa os fallbacks hardcoded
const supabaseUrl = process.env.SUPABASE_URL || FALLBACK_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || FALLBACK_KEY;

// Validação básica para evitar erros silenciosos (embora com os fallbacks isso não deva ocorrer)
if (!supabaseUrl || !supabaseAnonKey) {
    console.error("❌ Supabase Keys Missing! Check lib/supabase.ts fallback constants.");
}

// Cliente único do Supabase
// A persistência de sessão (localStorage) é tratada automaticamente pelo cliente JS
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});