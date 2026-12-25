# Database (Supabase)

Folder ini nyimpen semua perubahan database dalam bentuk file SQL (**migration**).
Satu file = satu langkah. Urutannya ikut nama file (angka di depan = tanggal & jam dibikin).

| File | Isi |
| --- | --- |
| `20261223104312_erd_awal_absensi.sql` | 6 tabel (kantor, shift, karyawan, absensi, pengajuan, payroll) + RLS baca data sendiri |
| `20261224045532_auth_trigger_seed_rls_rpc_absen.sql` | Data awal (1 outlet, 2 shift), trigger akun baru → baris `karyawan`, function `absen_masuk()` / `absen_pulang()` |
| `20261224045604_grant_akses_tabel.sql` | GRANT: role mana boleh baca/tulis tabel mana |
| `20261225045609_admin_harikerja_shift_malam.sql` | Hari kerja per shift, role admin, approval pengajuan, shift lewat tengah malam |

## Bikin ulang database di project Supabase baru

1. Buka Supabase Dashboard → **SQL Editor**.
2. Jalanin isi file di atas **satu per satu, urut dari atas**.
3. Isi `.env` pakai URL & publishable key project baru (**Project Settings → API Keys**).

## Nambah karyawan / admin

- Karyawan baru: Dashboard → **Authentication → Users → Add user** (centang auto confirm).
  Baris di tabel `karyawan` kebikin otomatis oleh trigger `saat_user_baru_daftar`.
- Ganti nama: `update public.karyawan set nama = 'Budi' where email = 'budi@contoh.com';`
- Jadiin admin: `update public.karyawan set role = 'admin' where email = 'budi@contoh.com';`
- Ganti shift: `update public.karyawan set shift_id = 2 where email = 'budi@contoh.com';`

Data demo (akun Rina & Admin + absen Desember) sengaja **nggak** ada di sini: itu data tes, bukan struktur.
