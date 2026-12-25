import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// proxy.js = "satpam" yang jalan di server SEBELUM halaman apa pun dibuka.
// (Di Next 16 namanya proxy, dulu namanya middleware.)
// Tugasnya 2:
// 1. Perpanjang sesi login (token Supabase ada masa berlakunya).
// 2. Kunci halaman: belum login -> lempar ke /login.

// Halaman yang boleh dibuka TANPA login
const halamanBebas = ['/', '/login']

export async function proxy(request) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(daftarCookie) {
          // Simpan cookie baru ke request (buat halaman yang lagi diproses)
          // DAN ke response (biar browser ikut nyimpen)
          daftarCookie.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          daftarCookie.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // getClaims() = cek token login. Kalau valid, kita dapet data user.
  // JANGAN taruh kode lain di antara createServerClient dan baris ini.
  const { data } = await supabase.auth.getClaims()
  const user = data?.claims

  const path = request.nextUrl.pathname
  const bebas = halamanBebas.includes(path)

  // Belum login tapi buka halaman terkunci -> ke /login
  if (!user && !bebas) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Udah login tapi buka /login -> langsung ke /home
  if (user && path === '/login') {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  return response
}

// matcher = proxy cuma jalan di alamat yang cocok.
// Di sini: semua alamat KECUALI file statis (gambar, favicon, file _next) & file PWA.
// File PWA harus kebuka tanpa login: browser ngambilnya sendiri, tanpa cookie.
// api/notifikasi dipanggil database, bukan user. Penjaganya CRON_SECRET.
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|api/notifikasi|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
