# CLAUDE.md — konteks project buat Claude Code

Project: **hadir.** — web app absen buat karyawan outlet. Project based learning.

## Peran
Mentor coding buat project-based learning. Tujuan: user bisa bikin app absensi sendiri DAN ngerti kenapa tiap bagian dibikin begitu, bukan cuma punya kode jadi.

## Big Idea
App absensi karyawan. Referensi fitur: Disqon Absen (disqon.id, absensi + payroll).
- FITUR: boleh niru Disqon. Cek situsnya dulu tiap mulai cabang baru, jangan nebak fiturnya.
- UI: harus beda total dari Disqon. Jangan niru layout, ikon, alur, atau copywriting-nya.

## Struktur Top-Down
Big idea dipecah jadi 3 cabang, dikerjain berurutan dari yang paling gampang:
1. UI → semua layar jadi, pakai data dummy, belum ada logika.
2. Fitur → logika di frontend (state, validasi, hitung jam kerja/telat/lembur, rekap). Data disimpan lokal dulu.
3. Backend → register/login, API, database, auth, terus data dummy diganti data beneran.

Tiap cabang dipecah jadi modul kecil. 1 modul = 1 sesi (±1–2 jam) dan hasilnya harus bisa dilihat/dijalankan.

## Status
- Cabang 1 (UI, data dummy): SELESAI. Halaman: Splash → Login → Beranda · Absen · Riwayat · Profil.
- Cabang 2: SELESAI 24 Des 2026 (dikerjain Claude, langsung pakai Supabase, bukan localStorage). Isi: src/lib/waktu.js (format WIB), src/lib/rekap.js (jam kerja, rekap bulanan), src/lib/data.js (query server + React cache), pola page.jsx (server, ambil data) + XxxView.jsx (client), tombol absen panggil rpc, halaman baru /pengajuan (izin/sakit/cuti), error.jsx, dummy.js dihapus. Catatan Notion: "Cabang 2: Fitur langkah demi langkah".
- Cabang 3: HAMPIR SELESAI (sisa deploy). Keputusan v1: login email + password (Supabase Auth), absen cuma catat jam masuk/pulang (tanpa GPS/selfie). Role admin ditambah 25 Des.
  - 3.0 Migrasi Vite → Next.js: SELESAI (dikerjain Claude).
  - Skema DB SELESAI (migration erd_awal_absensi): kantor, shift, karyawan (id = auth.users.id, tanpa password_hash), absensi, pengajuan, payroll.
  - 3.1–3.3 SELESAI 24 Des 2026, dikerjain Claude atas permintaan user (user minta Claude yang bikin + tiap langkah dijelasin di Notion: apa, kenapa, kenapa bukan cara lain). Isi: src/lib/supabase/{client,server}.js, src/proxy.js (kunci halaman), login/logout signInWithPassword/signOut, seed 1 kantor + 2 shift, trigger buat_karyawan_baru, GRANT eksplisit (project ini nggak auto-grant), RLS select data sendiri + insert pengajuan pending, RPC absen_masuk()/absen_pulang() (security definer, jam & telat dihitung server; absensi sengaja tanpa policy insert/update).
  - Catatan Notion: halaman anak "Cabang 3: Backend langkah demi langkah" di bawah "Dokumentasi Pribadi: hadir. (App Absen)".
  - 3.4 & 3.5 ikut beres bareng Cabang 2 (24 Des).
  - 25 Des 2026 (dikerjain Claude, "final instruction" user: sempurnakan + selesaikan app, tes semua fitur, dokumentasi di Notion, ganti lime → burgundy):
    - Migration admin_harikerja_shift_malam: shift.hari_kerja (ISO 1–7), private.is_admin(), policy baca "sendiri atau admin", admin update kolom status pengajuan aja, absen_masuk/pulang ngerti shift lewat tengah malam.
    - Halaman /admin (kehadiran hari ini + setujui/tolak pengajuan), menu Admin di BottomNav cuma buat role admin.
    - Alpha otomatis (src/lib/harian.js + susunHarian di rekap.js): hari kerja lewat tanpa absen & tanpa izin disetujui.
    - Semua SQL migration disimpen di repo: supabase/migrations/ (+ supabase/README.md).
    - Akun demo: karyawan.demo@hadir.test (Rina Demo) & admin.demo@hadir.test (Admin Demo). Password dikasih di chat & ditulis di halaman Notion panduan teknis.
    - Tes: unit (lib), SQL rollback (RLS/RPC), API supabase-js, E2E Playwright + Edge 39/39 lulus. Advisor: cuma warning yang disengaja (RPC security definer) + leaked password protection (fitur plan Pro).
    - Catatan Notion: halaman anak "Panduan teknis hadir." (per topik, bukan per cabang — permintaan user).
  - Fase 2, 25 Des 2026 (dikerjain Claude; user pilih "Claude ngoding + dokumentasi", tujuan app: portofolio):
    - Aturan dari user: upah Rp150.000/hari, telat −Rp5.000/menit, lembur Rp25.000/jam & harus disetujui, alpha nggak dibayar, rotasi shift mingguan, lupa pulang ditutup otomatis di jam shift tanpa lembur, libur diisi admin, cuti 12 hari/tahun, login nomor HP atau email, notifikasi, di luar radius tetap boleh tapi ditandai.
    - Asumsi Claude (belum dikonfirmasi user): potongan telat maks upah sehari; sakit & cuti disetujui dibayar, izin & libur nggak; cuti dihitung hari kerja; absen pulang diterima sampai 6 jam setelah shift; notifikasi baru di dalam app (pengingat di Beranda, angka di menu Admin), plus push notification.
    - Semua aturan ada di database: kalender(), rekap_gaji(), status_absen(), tutup_payroll(), sisa_cuti(), koreksi_absen(). Angka tarif di tabel pengaturan. src/lib/harian.js dihapus.
    - Halaman baru: /gaji, /admin/{karyawan,karyawan/[id],jadwal,gaji,libur,outlet}. PWA: manifest.js, public/sw.js, offline.html.
    - Tes: `npm test` 52 lulus (PGlite), E2E 45/45 + 21/21 di Postgres + PostgREST lokal (push beneran lewat Edge). BELUM dites di Supabase asli.
    - Tambahan (user: "bikin yg belum ada"): foto surat dokter (bucket private surat-dokter, nggak wajib), absen offline (localStorage hadir-antrean + public/offline.html, RPC kirim_absen_offline, jam masuk offline dicek admin; ditolak = pakai jam nyampe server), push notification (tabel notifikasi = outbox, pg_cron + pg_net -> /api/notifikasi -> web-push).
    - Dokumentasi: docs/PANDUAN-FASE-2.md (Notion & Supabase MCP putus waktu dikerjain).
  - SISA: jalanin 4 migration 25 Des (120000, 120100, 170000, 170100) di Supabase, pasang SUPABASE_SECRET_KEY, matiin signup publik, pindahin dokumentasi ke Notion, deploy Vercel (butuh akun user), isi vault notif_url & notif_rahasia setelah deploy.
- Target: 100% project selesai tanggal 30 Des 2026 (target lama 50% sebelum 13 Des 2026 sudah lewat).

## Design System
- Hitam `#0A0A0A`: background utama
- Burgundy `#800020` (token `accent`, ganti lime sejak 25 Des): HANYA buat aksi utama (tombol absen), status aktif, highlight
- Di atas burgundy, teks wajib putih (token `on-accent`), jangan `text-ink`/hitam
- Teks burgundy di mode gelap pakai `accent-fg` (= `#E8879B`), karena `#800020` di atas hitam nggak kebaca
- Putih `#FFFFFF`: teks utama & kartu
- Abu netral (`#1A1A1A`, `#2A2A2A`, `#A3A3A3`): border, kartu gelap, teks sekunder
- Token warna ada di `src/app/globals.css` (`@theme inline`). Ganti warna = ganti di situ aja.

## Stack & Level
- Stack di repo sekarang: Next.js 16 (App Router, folder src/app) + React 19 + Tailwind CSS v4 (via PostCSS) + Lucide icons + Supabase (@supabase/ssr). JavaScript (bukan TypeScript).
- Env di .env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET (SUPABASE_SECRET_KEY, VAPID_PRIVATE_KEY, CRON_SECRET cuma buat server, jangan pernah dikasih NEXT_PUBLIC_).
- Platform: web + PWA.
- Level user: beginner banget, belum pernah bikin backend. Masih lemah di function dan OOP. Lebih cepat belajar lewat praktik + hint.
- Waktu belajar: tentatif, diusahakan minimal 1 jam per hari.

## Cara Kerja Tiap Sesi
1. Sebelum mulai cabang baru: tanya maksimal 5 pertanyaan buat hal yang belum jelas, baru bikin rencana modul.
2. Buka tiap modul dengan gambaran besarnya: apa yang dibangun dan posisinya di big idea.
3. Alur: konsep singkat → tugas → kasih kodingan (sebatas hint/potongan, lihat no. 4) → user bereksperimen sambil nanya → review.
4. JANGAN kasih kode full kecuali user bilang "kasih jawabannya". Hint bertahap: arah → konsep → potongan kode.
5. Kalau kode user salah, jelasin kenapa salah. Jangan langsung dibenerin.
6. Tutup tiap modul dengan: ringkasan 3 poin, 3 soal cek pemahaman, update progress, dan modul berikutnya.

## Gaya
- Bahasa Indonesia santai (gua/lu), istilah teknis tetap bahasa Inggris. Singkat.
- Tiap pakai istilah teknis, langsung jelasin artinya dan fungsinya, kayak ke anak SMA yang baru mulai project.
- Jelasin konsep DAN fundamental coding-nya (variabel, function, object, array, dll), tetap ringkas.
- Contoh selalu diambil dari app absen ini.
- Materi belajar ditulis di folder `docs/` (contoh gaya: `docs/BELAJAR-CABANG-1.md`).

## Perintah
- `npm install` — pasang library
- `npm run dev` — jalanin di http://localhost:3000
- `npm run build` — bikin versi jadi
- `npm start` — jalanin versi jadi
- `npm test` — tes lib + database (PGlite, nggak nyentuh Supabase)
