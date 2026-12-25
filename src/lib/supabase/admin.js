import 'server-only' // file ini ke-import dari kode browser -> build langsung gagal
import { createClient } from '@supabase/supabase-js'

// Client pakai SECRET KEY: nembus semua RLS. Cuma buat 2 hal yang nggak bisa
// dilakuin user biasa: ngurus akun login, dan nyari email dari nomor HP pas belum login.
// Belum ada kuncinya di env -> null, pemanggilnya yang ngasih pesan.
export function createAdminClient() {
  const kunci = process.env.SUPABASE_SECRET_KEY
  if (!kunci) return null
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, kunci, {
    auth: { persistSession: false, autoRefreshToken: false }, // jangan nyimpen sesi apa pun
  })
}
