# Panduan teknis fase 2: dari aturan bisnis sampai siap online

Lanjutan "Panduan teknis hadir.". Tiap bagian isinya: **apa** yang dibikin, **kenapa**, dan **kenapa bukan cara lain**.

Urutan di sini sama dengan urutan ngerjainnya:

> aturan bisnis → database → tes → server → tampilan → tes di browser → deploy

Urutan ini kebalikan dari cara pemula biasanya mulai (tampilan dulu). Alasannya: tampilan gampang diganti, aturan & struktur data susah.

---

## 1. Ubah jawaban jadi aturan yang bisa dihitung

**Apa.** Jawaban lu masih bahasa manusia. Komputer butuh aturan yang nggak punya celah.

| Jawaban lu | Aturan yang dikodein |
| --- | --- |
| 150 rb per hari | Dibayar per hari hadir. Sakit & cuti yang disetujui ikut dibayar. |
| Telat 5 rb per menit | Menit telat × 5.000, **maksimal upah hari itu** |
| Lembur 25 per jam, harus disetujui | Menit lembur × 25.000 / 60, cuma yang statusnya `ok` |
| Alpha dipotong | Hari itu nggak dibayar |
| Lupa pulang ditutup otomatis | Jam pulang = jam shift selesai, lembur 0 |
| Cuti 12 hari | 12 **hari kerja** per tahun, Minggu & libur nggak kehitung |

**Kenapa.** Yang ditebalin itu celah yang nggak lu sebut. Contoh: telat 5 jam = 300 menit = Rp1.500.000, padahal upah sehari cuma Rp150.000. Tanpa batas, karyawan yang masuk malah punya utang.

**Pelajaran.** Nyari kasus aneh sebelum ngoding namanya nyari *edge case*. Lebih murah ketemu di tahap ini daripada pas gajian.

---

## 2. Semua aturan ditaruh di database

**Apa.** Dibikin beberapa *function* di Postgres:

- `kalender()`: 1 baris per hari, isinya hadir / telat / izin / libur / alpha.
- `rekap_gaji()`: ngitung gaji dari hasil `kalender()`.
- `status_absen()`: nentuin tombolnya Masuk, Pulang, atau udah beres.

**Kenapa.** Dulu alpha dihitung di JavaScript (`harian.js`). Begitu ada rotasi shift dan libur, hitungannya butuh 5 tabel. Kalau JavaScript dan database punya hitungan sendiri-sendiri, suatu saat angkanya beda: Beranda bilang alpha 1, slip gaji bilang alpha 2. Prinsipnya ***single source of truth***: satu aturan, satu tempat.

**Kenapa bukan di browser?** Kode di browser bisa diubah siapa pun lewat DevTools. Kalau gaji dihitung di situ, karyawan bisa ngarang angkanya.

---

## 3. Struktur tabel baru

| Tabel | Isi | Hal yang menarik |
| --- | --- | --- |
| `jadwal_shift` | Siapa, minggu mana, shift apa | `unique (karyawan_id, minggu_mulai)`: 1 orang 1 shift per minggu |
| `libur` | Tanggal & nama libur | Tanggalnya jadi *primary key*, jadi nggak bisa dobel |
| `pengaturan` | Tarif & batas | Dikunci cuma boleh 1 baris |
| `koreksi_absen_log` | Siapa ngubah absen apa | Nyimpen data sebelum & sesudah |

**Constraint** = aturan yang dijaga database, contohnya `check (extract(isodow from minggu_mulai) = 1)`, artinya wajib hari Senin. Bug di kode web pun nggak bisa masukin data ngaco.

**Kenapa tarif disimpen di tabel, bukan ditulis langsung di function?** Angka yang ditulis mati namanya *magic number*. Kalau tarif naik, tinggal `update` 1 baris, nggak perlu ngubah kode.

**Kenapa `absensi` nyimpen `shift_id` sendiri?** Karena shift orang berubah tiap minggu. Absen tanggal 1 harus tetap inget shift tanggal 1, biarpun sekarang orangnya udah pindah shift. Ini namanya nyimpen *snapshot*.

**Rotasi.** Tiap minggu punya baris jadwal sendiri. Minggu yang belum diisi pakai shift dasar karyawan. Tombol rotasi muter urutan shift (1 → 2 → 3 → 1) pakai operator `%` (sisa bagi).

---

## 4. Migration di atas data lama

**Apa.** *Migration* = file SQL berisi perubahan struktur database, disimpen di repo kayak kode.

**Yang bikin susah.** Databasenya udah ada isinya. Aturan baru "ada menit lembur berarti harus ada status lembur" bakal ditolak kalau baris lama belum punya status. Jadi urutannya:

1. Tambah kolom baru, masih boleh kosong.
2. Isi kolom itu buat data lama. Namanya *backfill*.
3. Baru pasang constraint-nya.

**Kenapa nggak edit migration lama aja?** Migration lama udah jalan di database asli. Kalau diedit, isi file dan isi database jadi beda. Aturannya: migration yang udah jalan nggak boleh diubah, bikin file baru.

---

## 5. Keamanan: siapa boleh apa

Ada 3 lapis, semuanya harus lolos:

1. **GRANT**: role ini boleh nyentuh tabel/kolom ini nggak?
2. **RLS** (*Row Level Security*): baris mana aja yang boleh?
3. **Cek di dalam function**: contohnya `tutup_payroll()` nolak kalau bukan admin.

**Contoh penting.** Admin boleh ngubah `nama`, `telepon`, `shift_id` karyawan, tapi kolom `role` sengaja nggak di-GRANT. Jadi nggak ada jalan lewat API buat naikin diri jadi admin.

**`security definer` vs `security invoker`:**

- *Definer*: function jalan pakai izin **pembuatnya**, jadi nembus RLS. Dipakai `absen_masuk()`, soalnya karyawan emang nggak boleh nulis tabel absensi langsung.
- *Invoker*: jalan pakai izin **pemanggilnya**, RLS tetap berlaku. Dipakai `kalender()` dan `rekap_gaji()`. Karyawan yang minta gaji orang lain dapet hasil kosong, tanpa perlu nulis `if` sama sekali.

Pegangannya: pakai *invoker* kalau bisa, *definer* cuma kalau kepaksa.

---

## 6. Lokasi GPS

**Apa.** Pas tombol absen ditekan, browser minta izin lokasi (*Geolocation API*), koordinatnya dikirim ke `absen_masuk()`. Database ngitung jaraknya ke outlet pakai rumus *haversine* (jarak 2 titik di permukaan bola).

**Kenapa ditandai, bukan ditolak?** GPS di dalam gedung bisa meleset puluhan sampai ratusan meter. Kalau ditolak, karyawan jujur yang rugi.

**Batasannya.** Koordinat dikirim dari HP, jadi bisa dipalsuin pakai aplikasi *fake GPS*. Web nggak punya cara pasti buat nangkep itu. Anggap ini tanda buat admin, bukan bukti.

---

## 7. Lupa absen pulang ditutup otomatis

**Apa.** `pg_cron` (penjadwal di dalam Postgres) jalan tiap 15 menit. Absen yang belum pulang 6 jam setelah shift selesai ditutup di jam shift selesai.

**Kenapa 6 jam?** Kalau ditutup pas shift selesai, orang yang beneran lembur nggak bisa absen pulang.

**Kenapa function-nya dipanggil juga di `absen_masuk()`?** Buat jaga-jaga kalau cron telat atau mati. Besok paginya karyawan tetap bisa absen masuk.

---

## 8. Jatah cuti & *race condition*

**Apa.** *Trigger* (function yang jalan otomatis pas data berubah) ngecek sisa cuti tiap ada pengajuan baru dan tiap ada persetujuan.

**Race condition** = dua proses jalan barengan dan saling nggak tau. Contoh: sisa cuti 3 hari, dua admin nyetujuin dua cuti @3 hari di detik yang sama. Dua-duanya ngecek "sisa 3, aman", hasilnya kepakai 6. Solusinya `pg_advisory_xact_lock`: proses kedua disuruh antre sampai yang pertama selesai.

---

## 9. Koreksi absen & *audit log*

**Apa.** Admin bisa benerin jam absen, wajib isi alasan. Telat & lembur dihitung ulang database, terus data lama dan barunya dicatat.

**Kenapa.** Absen nyambung ke uang. Kalau ada yang protes gajinya beda, harus bisa dijawab siapa yang ngubah, kapan, dan kenapa. Karyawannya juga bisa lihat alasannya di Riwayat.

---

## 10. Payroll: perkiraan vs slip resmi

- **Perkiraan** dihitung langsung dari absen tiap halaman dibuka, selalu terbaru.
- **Slip resmi** disimpen ke tabel `payroll` waktu admin nekan "Tutup slip gaji".

**Kenapa disimpen, padahal bisa dihitung?** Slip yang udah dikasih nggak boleh berubah sendiri gara-gara tarif naik bulan depan. Kalau ada koreksi setelah ditutup, halaman admin ngasih tau slipnya beda sama hitungan terbaru dan bisa ditutup ulang.

---

## 11. Secret key & Server Action

**Apa.** Bikin akun dan login pakai nomor HP butuh `SUPABASE_SECRET_KEY`, kunci yang nembus semua RLS. Kunci ini cuma dipakai di **Server Action**: function yang dipanggil dari browser, tapi jalannya di server.

**Aturan mainnya:**

- Awalan `NEXT_PUBLIC_` artinya nilainya ikut dikirim ke browser. Secret key **nggak boleh** pakai awalan itu.
- `import 'server-only'` bikin build gagal kalau file itu nggak sengaja dipakai kode browser.
- Server Action itu sebenernya alamat API. Siapa pun yang login bisa manggil, jadi role admin dicek ulang **di dalam** function.

**Login nomor HP.** Supabase login-nya pakai email, jadi server nyari email dari nomor HP dulu. Kalau browser yang nyari, orang bisa masukin nomor siapa aja dan dapet emailnya. Pesan salahnya juga disamain, biar orang nggak bisa nebak nomor mana yang terdaftar.

**Dua langkah, satu hasil.** Bikin karyawan itu 2 langkah: bikin akun, terus isi datanya. Kalau langkah 2 gagal, akun dari langkah 1 dihapus lagi, jadi nggak ada data setengah jadi.

---

## 12. Tampilan: komponen & hook yang dipakai ulang

- `KartuHari`: kartu 1 hari, dipakai Riwayat dan halaman detail di admin.
- `useSimpan`: *custom hook*, yaitu function yang ngebungkus state + logika. Semua form admin polanya sama (kirim, tampilin hasil, ambil ulang data), jadi ditulis sekali.
- Bulan disimpen di alamat (`?bulan=2026-12`), bukan di `useState`. Halaman bisa di-refresh atau di-bookmark tanpa balik ke bulan ini.

**Jebakan RLS.** Update yang ditolak RLS **nggak ngasih error**, cuma 0 baris yang berubah. Makanya tiap update diakhiri `.select('id')`, dan `useSimpan` nganggep hasil kosong sebagai gagal.

**CSV injection.** Excel nganggep teks yang diawali `=` itu rumus. Nama karyawan berisi `=HYPERLINK(...)` bisa jalan di laptop admin, jadi `csv.js` ngasih tanda petik di depannya.

---

## 13. PWA: bisa di-install di HP

- **Manifest** (`src/app/manifest.js`): nama, ikon, warna.
- **Service worker** (`public/sw.js`): script di belakang layar yang nampilin halaman absen offline kalau internet mati (bagian 15) dan nerima notifikasi (bagian 17).

**Kenapa Beranda, Riwayat, dan Gaji nggak disimpen buat offline?** Isinya absen dan gaji. HP outlet sering dipakai gantian, dan data orang sebelumnya nggak boleh kebuka.

**Kenapa nggak bikin app Android/iOS?** Butuh bahasa atau framework lain, akun developer berbayar, dan review toko aplikasi. PWA pakai kode yang sama.

---

## 14. Testing

| Jenis | Yang dites | Alat |
| --- | --- | --- |
| Unit | Function kecil di `src/lib` | `node:test` |
| Database | Migration asli, aturan, RLS | PGlite (Postgres di dalam Node) |
| E2E (*end to end*) | App dibuka & diklik kayak user | Playwright + Edge |

Jalanin sendiri: `npm test`. Tes E2E belum ada di repo, dijalanin terpisah waktu pengerjaan.

**Jam palsu.** Kasus "lupa pulang" butuh nunggu 6 jam. Di tes, `now()` diganti jam yang bisa diatur, jadi selesai dalam sepersekian detik dan hasilnya selalu sama.

**Bug yang ketemu gara-gara tes & review:**

1. Shift Siang (selesai 23:00) nggak bisa absen pulang lewat tengah malam. Bug ini udah ada dari versi sebelumnya.
2. Masuk setelah shift selesai bikin lembur dihitung dari jam 15:00, padahal orangnya belum dateng.
3. Karyawan yang pindah dari shift malam ke pagi kecatat di hari Minggu, terus dianggap telat berjam-jam.
4. Tanggal merah di tengah izin sakit ikut kebawa label "sakit".

---

## 15. Absen offline

**Apa.** Internet mati → absen disimpen di HP (`localStorage`) → internet nyala → dikirim otomatis waktu app dibuka.

**Masalah utamanya: jam siapa yang dipakai?** Biasanya jam server. Offline nggak bisa nanya server, jadi kepaksa pakai jam HP, dan jam HP bisa dimundurin. Pengamannya 3 lapis:

1. **Koreksi selisih jam.** Waktu ngirim, HP ikut ngirim jamnya *sekarang*. Server ngebandingin sama jamnya sendiri. HP lebih lambat 2 jam berarti jam absennya digeser 2 jam juga.
2. **Batas 2 hari.** Lewat itu harus lewat koreksi admin.
3. **Dicek admin.** Lapis 1 bisa ditembus kalau jam HP dimundurin pas absen, terus dibenerin sebelum ngirim. Makanya admin lihat dua jam: yang diaku dan yang nyampe server. Kalau ditolak, yang dipakai jam nyampe server.

**Idempotent** = diulang berkali-kali, hasilnya tetap sama. Sinyal jelek bisa bikin data nyampe, tapi jawabannya ilang di jalan. HP nyangka gagal, terus ngirim lagi. Database ngenalin kiriman ulang dan balikin data yang udah ada, jadi absennya nggak dobel.

**Kenapa halaman offline-nya HTML biasa, bukan React?** Halaman React di app ini dibikin server. Internet mati, server nggak bisa dihubungi. `public/offline.html` disimpen di HP sejak awal, jadi selalu kebuka.

---

## 16. Foto surat dokter

**Apa.** Filenya di **Supabase Storage** (tempat nyimpen file), tabel `pengajuan` cuma nyimpen alamatnya.

**Kenapa nggak dimasukin ke tabel aja?** Foto ratusan KB bikin tabel berat, padahal daftar pengajuan sering dibuka tanpa perlu lihat fotonya.

**Pengamannya.** Surat dokter itu data kesehatan:

- Bucket (folder besar) dibikin **private**, jadi tau alamatnya aja nggak cukup.
- Karyawan cuma bisa upload ke folder dengan ID-nya sendiri. Yang bisa baca cuma dia dan admin.
- Admin bukanya lewat *signed URL*: alamat sementara yang mati setelah 60 detik.
- Foto digambar ulang di *canvas* sebelum di-upload. Ukurannya jadi kecil, dan data tersembunyi di foto (lokasi GPS, tipe HP) ikut kebuang.

---

## 17. Notifikasi HP (*Web Push*)

**Alurnya:**

1. Karyawan nyalain saklar di Profil. Browser ngasih "alamat push", disimpen di `push_langganan`.
2. Ada kejadian (pengajuan baru, lembur disetujui, 15 menit sebelum shift). Database nulis 1 baris ke tabel `notifikasi`.
3. Tiap menit `pg_cron` ngecek. Ada isinya → manggil `/api/notifikasi` di server Next.
4. Server Next ngirim ke server push Google/Apple/Microsoft, terus diterusin ke HP.
5. Service worker nampilin notifikasinya, biarpun app ditutup.

**Kenapa ditulis ke tabel dulu, nggak langsung dikirim?** Namanya pola ***outbox***. Kalau server push lagi mati, karyawan tetap bisa absen. Nyimpen absen nggak boleh gagal cuma gara-gara notifikasi.

**Hal keamanan yang menarik:**

- **SSRF**: server kita ngirim request ke alamat yang dikasih user. Kalau bebas, orang bisa nyuruh server nembak alamat internal. Makanya database cuma nerima alamat server push resmi.
- **`CRON_SECRET`**: `/api/notifikasi` kebuka buat umum, jadi yang manggil harus bawa kata sandi.
- **Vault**: brankas di database buat nyimpen rahasia itu, jadi nggak ketulis di file migration.
- **Isi notifikasi** nggak nyebut "sakit", soalnya kebaca di layar terkunci.

**Batasannya.** Di iPhone cuma jalan kalau app-nya udah di-install ke layar utama.

---

## 18. Yang harus lu lakuin sendiri

Urut, jangan dilompatin.

### a. Update database

1. Supabase Dashboard → **SQL Editor** → New query.
2. Paste isi `supabase/migrations/20261225120000_jadwal_libur_gps_lembur_cuti_payroll.sql`, klik **Run**, tunggu sukses.
3. Ulangi buat 3 file berikutnya, **urut**, satu-satu:
   - `20261225120100_cron_tutup_absen.sql`
   - `20261225170000_surat_offline_notifikasi.sql`
   - `20261225170100_cron_notifikasi.sql`

Tiap file cuma sekali. Kalau ada yang error, stop dulu dan simpan pesan error-nya.

### b. Matiin pendaftaran umum

Dashboard → **Authentication → Sign In / Providers** → matiin **Allow new users to sign up**. Sekarang masih nyala, artinya orang luar bisa daftar jadi karyawan.

### c. Pasang secret key

Dashboard → **Project Settings → API Keys → Secret keys** → salin. Tambahin ke `.env`:

```
SUPABASE_SECRET_KEY=isi-di-sini
```

Restart `npm run dev`. Jangan kirim kuncinya ke siapa pun, termasuk lewat chat.

### d. Coba di laptop

Login admin → **Outlet** → "Pakai lokasi gua sekarang" → simpan. Terus coba absen dari akun karyawan.

### e. Deploy ke Vercel

*Deploy* = naruh app di server yang nyala terus.

1. Push branch ke GitHub.
2. vercel.com → login pakai GitHub → **Add New → Project** → pilih repo ini.
3. **Environment Variables**: masukin semua nama & nilai yang ada di `.env` (6 biji).
4. Vercel ngejadiin branch `main` sebagai versi publik, jadi gabungin dulu branch kerja lu ke `main`.
5. Buka alamatnya di HP → menu browser → **Tambahkan ke layar utama**.

### f. Nyalain notifikasi (setelah deploy)

SQL Editor, ganti dua nilainya. `CRON_SECRET` ambil dari `.env`:

```sql
select vault.create_secret('https://ALAMAT-APP/api/notifikasi', 'notif_url');
select vault.create_secret('ISI-CRON_SECRET', 'notif_rahasia');
```

Terus buka app di HP → **Profil** → nyalain **Notifikasi HP**.

GPS cuma jalan di `https` atau `localhost`. Vercel otomatis ngasih `https`.

---

## Ringkasan

1. Aturan bisnis ditaruh di satu tempat (database), tampilan cuma nampilin.
2. Jangan percaya data dari browser: role, jam, dan gaji selalu dicek atau dihitung di server.
3. Tes ditulis bareng fiturnya. Empat bug di atas ketemu sebelum sempat dipakai orang.

## Cek pemahaman

1. Kenapa `kalender()` pakai `security invoker`, tapi `absen_masuk()` pakai `security definer`?
2. Apa yang terjadi kalau `SUPABASE_SECRET_KEY` diganti namanya jadi `NEXT_PUBLIC_SUPABASE_SECRET_KEY`?
3. Karyawan mundurin jam HP 2 jam, terus absen offline. Ketahuan nggak? Dari mana?
4. Tarif lembur naik jadi Rp30.000 di bulan Januari. Slip Desember yang udah ditutup ikut berubah nggak? Kenapa?
