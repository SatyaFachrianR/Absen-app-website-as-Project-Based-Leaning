import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Client buat SERVER: dipakai di Server Component (file TANPA 'use client').
// Bedanya sama client browser: server nggak punya "ingatan" siapa yang login,
// jadi dia baca COOKIE yang dikirim browser (isinya sesi login).
// async karena cookies() di Next 16 harus ditunggu (await).
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        // Supabase minta: "kasih semua cookie yang ada"
        getAll() {
          return cookieStore.getAll()
        },
        // Supabase minta: "tolong simpan cookie baru ini" (misal sesi diperpanjang)
        setAll(daftarCookie) {
          try {
            daftarCookie.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Server Component nggak boleh nulis cookie. Aman diabaikan,
            // karena proxy.js yang tugasnya nyimpen cookie sesi terbaru.
          }
        },
      },
    },
  )
}
