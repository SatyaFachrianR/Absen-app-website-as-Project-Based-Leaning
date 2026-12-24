# Cabang 3: Backend App Absen "hadir." (Next.js + Supabase)

> **Big idea:** App absen buat karyawan outlet.
> **Cabang 1:** UI pakai data dummy. SELESAI.
> **Cabang 2:** logika di frontend. DILEWATI dulu.
> **Cabang 3 (ini):** login beneran, database, terus data dummy diganti data asli.

Keputusan versi pertama:
- Login pakai **email + password**.
- Yang pakai app cuma **karyawan** dulu (admin/PIC nyusul).
- Absen cuma nyatet **jam masuk & jam pulang** (GPS & selfie nyusul).

---

## Roadmap Cabang 3

| Modul | Isi | Hasil yang bisa dilihat | Konsep baru |
|---|---|---|---|
| 3.0 | Migrasi Vite → Next.js | UI lama jalan di Next | App Router, `'use client'`, route group |
| 3.1 | Connect Supabase | Halaman tes bilang "Konek!" | env variable, client, cookie |
| 3.2 | Login email + password | Login/logout beneran, halaman dikunci | Auth, session, proxy |
| 3.3 | Tabel `karyawan` + RLS (tabel udah ada) | Profil diambil dari DB | tabel, kolom, foreign key, RLS |
| 3.4 | Tabel `absensi` | Tombol absen nyimpan ke DB | insert, update, timestamp |
| 3.5 | Riwayat + ringkasan dari DB | Data dummy hilang | select, filter, order |

---

## Modul 3.0: Migrasi Vite → Next.js

🗺️ **Gambaran besar**
Sebelum bisa nyambung ke database, "rumah"-nya dipindah dulu dari Vite ke Next.js. Isi halamannya sama persis, yang berubah cuma cara ngatur file dan pindah halaman.

🧠 **Konsep**
- **Next.js** = framework React. *Framework* = kerangka siap pakai yang udah nentuin aturan main (folder, routing, server). Bedanya sama Vite: Next punya **server** sendiri, jadi kode bisa jalan di server (aman buat rahasia & database), bukan cuma di browser.
- **App Router** = cara Next ngatur halaman lewat **folder**. Nggak perlu nulis `<Route>` lagi.
  - `src/app/page.jsx` → alamat `/`
  - `src/app/login/page.jsx` → alamat `/login`
- **Route group** = folder pakai kurung, misal `(main)`. Cuma buat ngelompokin, **nggak masuk ke alamat**. `src/app/(main)/home/page.jsx` alamatnya tetap `/home`.
- **layout.jsx** = bingkai yang membungkus halaman. `src/app/layout.jsx` bungkus semua halaman (pengganti `index.html` + `main.jsx`). `src/app/(main)/layout.jsx` bungkus Beranda/Absen/Riwayat/Profil (yang ada nav bawahnya).
- **Server Component vs Client Component.** Di Next, komponen defaultnya jalan di **server**. Kalau butuh hal yang cuma ada di browser (`useState`, `useEffect`, `onClick`, `localStorage`), tulis `'use client'` di baris paling atas file.

👀 **Tabel "dulu vs sekarang"**

| Dulu (Vite + React Router) | Sekarang (Next.js) |
|---|---|
| `index.html` + `src/main.jsx` | `src/app/layout.jsx` |
| `src/App.jsx` isi daftar `<Route>` | struktur folder `src/app/...` |
| `src/pages/Home.jsx` | `src/app/(main)/home/page.jsx` |
| `<Outlet />` di Layout | `{children}` |
| `useNavigate()` → `navigate('/home')` | `useRouter()` → `router.push('/home')` |
| `<Link to="/riwayat">` | `<Link href="/riwayat">` |
| `<NavLink>` + `isActive` | `<Link>` + `usePathname()` |
| `<Route path="*">` | `src/app/not-found.jsx` |
| `<link>` Google Fonts | `next/font/google` |
| `vite.config.js` (plugin Tailwind) | `postcss.config.mjs` |
| `npm run dev` → port 5173 | `npm run dev` → port **3000** |

⚠️ **Satu jebakan:** `localStorage` cuma ada di browser. Next ngerender halaman di server dulu, jadi `ThemeContext` sekarang baca `localStorage` di dalam `useEffect` (yang cuma jalan di browser).

✍️ **Tugas kecil**
1. Jalanin `npm run dev`, buka http://localhost:3000, cek semua halaman masih sama.
2. Buka `src/components/BottomNav.jsx`. Cari baris yang nentuin menu mana yang lagi aktif.
3. Coba hapus `'use client'` di `src/app/(main)/riwayat/page.jsx`, terus lihat error-nya. Abis itu balikin lagi.

---

## Modul 3.1: Connect Supabase

🗺️ **Gambaran besar**
Supabase = "backend siap pakai": isinya database (PostgreSQL), sistem login (Auth), sama API. Di modul ini app kita cuma **kenalan dan salaman** dulu sama Supabase. Belum ada login, belum ada tabel absen.

🧠 **Konsep**
- **Environment variable (env)** = pengaturan yang disimpan di file `.env`, bukan ditulis langsung di kode. Tujuannya biar alamat/kunci gampang diganti dan nggak ikut ke-upload ke GitHub (`.env` udah ada di `.gitignore`).
- **`NEXT_PUBLIC_`** = awalan nama env yang artinya "boleh dibaca browser". Env tanpa awalan ini cuma bisa dibaca server.
- **Publishable key** = kunci yang **memang boleh** ada di browser. Yang ngejaga data nanti adalah **RLS** (aturan akses di database, Modul 3.3). Kunci rahasia (`secret` / `service_role`) **jangan pernah** dikasih awalan `NEXT_PUBLIC_`.
- **Client** = object yang jadi "jembatan" buat ngobrol sama Supabase. Lewat object ini kita manggil `supabase.from('tabel').select()`, `supabase.auth.signInWithPassword()`, dll.
- **Kenapa butuh 2 client?**
  - **Browser client** → dipakai di komponen `'use client'` (misal form login).
  - **Server client** → dipakai di Server Component. Dia baca **cookie** (catatan kecil yang disimpan browser, isinya sesi login) biar server tahu "ini siapa".
- **`async` / `await`** = cara nunggu sesuatu yang butuh waktu (misal minta data ke internet) tanpa bikin app nge-freeze.

✍️ **Tugas**
1. Bikin `src/lib/supabase/client.js`. Isinya function `createClient()` yang ngembaliin browser client.
2. Bikin `src/lib/supabase/server.js`. Isinya function `async createClient()` yang ngembaliin server client.
3. Di dashboard Supabase → **Table Editor**, bikin tabel `tes_koneksi` dengan kolom `pesan` (text). Isi 1 baris.
4. Bikin halaman `src/app/tes-koneksi/page.jsx` (Server Component, **tanpa** `'use client'`). Ambil data dari `tes_koneksi`, terus tampilkan "Konek!" kalau `error` kosong.

🎯 **Berhasil kalau:** buka http://localhost:3000/tes-koneksi muncul "Konek!".
Catatan: kalau datanya `[]` (kosong) tapi `error` tetap `null`, itu **udah konek**. Datanya kosong karena RLS, dan itu dibahas di Modul 3.3.

💡 **Hint bertahap** (buka satu-satu, jangan langsung semua)

<details><summary>Hint 1: arah</summary>

Library `@supabase/ssr` punya 2 function: `createBrowserClient` dan `createServerClient`. Dua-duanya butuh 2 bahan: URL project sama publishable key, ambil dari `process.env.NAMA_ENV`.
</details>

<details><summary>Hint 2: konsep</summary>

- Browser client cukup dikasih URL + key.
- Server client butuh bahan ke-3: cara **baca** dan **tulis** cookie. Cookie diambil dari `cookies()` punya `next/headers`. Di Next 16, `cookies()` harus di-`await`.
- Buat ngambil data: `supabase.from('nama_tabel').select()` hasilnya object `{ data, error }`.
</details>

<details><summary>Hint 3: potongan kode</summary>

```js
// client.js
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(/* URL */, /* KEY */)
}
```

```js
// server.js (rangkanya aja, isi bagian ???)
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(/* URL */, /* KEY */, {
    cookies: {
      getAll() { return ??? },
      setAll(daftarCookie) {
        try {
          daftarCookie.forEach(({ name, value, options }) => ???)
        } catch {
          // dipanggil dari Server Component = nggak boleh nulis cookie, aman diabaikan
        }
      },
    },
  })
}
```
</details>
