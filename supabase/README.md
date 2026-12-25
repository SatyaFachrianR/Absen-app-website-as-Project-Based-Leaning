# Database (Supabase)

Folder ini nyimpen semua perubahan database dalam bentuk file SQL (**migration**).
Satu file = satu langkah. Urutannya ikut nama file (angka di depan = tanggal & jam dibikin).

| File | Isi |
| --- | --- |
| `20261223104312_erd_awal_absensi.sql` | 6 tabel (kantor, shift, karyawan, absensi, pengajuan, payroll) + RLS baca data sendiri |
| `20261224045532_auth_trigger_seed_rls_rpc_absen.sql` | Data awal (1 outlet, 2 shift), trigger akun baru → baris `karyawan`, function `absen_masuk()` / `absen_pulang()` |
| `20261224045604_grant_akses_tabel.sql` | GRANT: role mana boleh baca/tulis tabel mana |
| `20261225045609_admin_harikerja_shift_malam.sql` | Hari kerja per shift, role admin, approval pengajuan, shift lewat tengah malam |
| `20261225120000_jadwal_libur_gps_lembur_cuti_payroll.sql` | Rotasi shift, libur, GPS, approval lembur, jatah cuti, koreksi absen, payroll |
| `20261225120100_cron_tutup_absen.sql` | Jadwal tiap 15 menit: tutup absen yang lupa pulang (extension `pg_cron`) |
| `20261225170000_surat_offline_notifikasi.sql` | Foto surat dokter (Storage), absen offline, tabel & trigger notifikasi |
| `20261225170100_cron_notifikasi.sql` | Tiap menit: bikin pengingat & manggil server pengirim notifikasi (`pg_net`) |

## Bikin ulang database di project Supabase baru

1. Buka Supabase Dashboard → **SQL Editor**.
2. Jalanin isi file di atas **satu per satu, urut dari atas**.
3. Isi `.env` pakai URL & publishable key project baru (**Project Settings → API Keys**).

## Matiin pendaftaran umum

Dashboard → **Authentication → Sign In / Providers** → matiin **Allow new users to sign up**.
Bawaannya nyala, artinya siapa pun yang punya publishable key (kelihatan di browser) bisa daftar jadi karyawan. Admin tetap bisa bikin akun dari app.

## Nambah karyawan

Dari app: **Admin → Karyawan → Tambah karyawan** (butuh `SUPABASE_SECRET_KEY`).

Admin pertama dibikin manual: Dashboard → **Authentication → Users → Add user** (centang auto confirm), terus:

```sql
update public.karyawan set role = 'admin' where email = 'email-admin';
```

## Nyalain notifikasi

Jalanin sekali setelah deploy. Ganti dua nilainya, dan jangan simpan query ini di repo:

```sql
select vault.create_secret('https://ALAMAT-APP/api/notifikasi', 'notif_url');
select vault.create_secret('ISI-CRON_SECRET', 'notif_rahasia');
```

Cek hasil kirimannya: `select status_code, content from net._http_response order by id desc limit 5;`

## Ganti tarif & aturan

```sql
update public.pengaturan
set potongan_telat_per_menit = 5000, upah_lembur_per_jam = 25000, jatah_cuti_tahunan = 12, batas_pulang_jam = 6;
```

Data demo (akun Rina & Admin + absen Desember) sengaja **nggak** ada di sini: itu data tes, bukan struktur.
