import { createBrowserClient } from '@supabase/ssr'

// Client buat BROWSER: dipakai di file yang ada 'use client'
// (contoh: form login, tombol absen).
// Function ini ngembaliin object "supabase" yang bisa dipanggil:
//   supabase.auth.signInWithPassword(...)  -> login
//   supabase.from('absensi').select()      -> ambil data
//   supabase.rpc('absen_masuk')            -> jalanin function di database
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  )
}
