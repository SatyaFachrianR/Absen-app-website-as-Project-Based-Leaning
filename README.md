# hadir. Absen Outlet

Web app absen karyawan outlet: absen masuk/pulang dengan cek lokasi, izin & cuti, rotasi shift mingguan, lembur, sampai slip gaji. Bisa di-install di HP (PWA).

**Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Supabase (Postgres + Auth).

## Fitur

| Karyawan | Admin |
| --- | --- |
| Login pakai nomor HP atau email | Bikin akun & ganti password karyawan |
| Absen masuk/pulang, di luar radius outlet ditandai | Kehadiran hari ini, setujui izin/cuti & lembur |
| Riwayat per bulan (hadir, telat, izin, alpha, libur) | Koreksi absen, semua perubahan kecatat |
| Izin, sakit (+ foto surat dokter), cuti dengan jatah 12 hari per tahun | Atur shift & rotasi mingguan, hari libur, lokasi outlet |
| Slip gaji + rinciannya | Tutup payroll, export Excel (CSV) |
| Absen offline, dikirim otomatis pas ada internet | Cek absen offline |
| Notifikasi HP: pengingat absen, hasil pengajuan | Notifikasi HP: pengajuan & lembur baru |

## Jalanin

```bash
npm install
cp .env.example .env   # terus isi nilainya
npm run dev            # http://localhost:3000
```

Database: jalanin file di [supabase/migrations](supabase/migrations) urut dari atas. Caranya di [supabase/README.md](supabase/README.md).

## Kunci rahasia

`SUPABASE_SECRET_KEY` dibutuhin buat bikin akun, ganti password, dan login pakai nomor HP. Ambil di Supabase Dashboard, **Project Settings → API Keys → Secret keys**. Tanpa kunci ini, sisa app tetap jalan dan login pakai email tetap bisa.

## Notifikasi HP

Butuh `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (bikin pakai `npx web-push generate-vapid-keys`) dan `CRON_SECRET` (teks acak panjang). Setelah deploy, isi alamat & rahasianya di database, lihat [supabase/README.md](supabase/README.md#nyalain-notifikasi). Tanpa ini, sisa app tetap jalan.

## Tes

```bash
npm test
```

Migration asli dijalanin di Postgres lokal (PGlite) di dalam Node, jadi tesnya nggak nyentuh database beneran.

## Keputusan teknis

- **Aturan bisnis ada di database**, bukan di browser. Jam, telat, lembur, alpha, dan gaji dihitung function Postgres.
- **Row Level Security di semua tabel.** Karyawan cuma bisa baca datanya sendiri, biarpun manggil API langsung.
- **Absen offline pakai jam HP**, dikoreksi sama selisih jam server, terus harus dicek admin.
- **Koordinat GPS dikirim dari HP, jadi masih bisa dipalsuin.** Lokasi dipakai buat nandain, bukan buat nolak.

Catatan belajar: [docs/PANDUAN-FASE-2.md](docs/PANDUAN-FASE-2.md)
"# Portofolio-OnHello-Act-1" 
"# Portofolio-OnHello-Act-1" 
