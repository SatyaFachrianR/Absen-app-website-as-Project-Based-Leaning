-- Lapis 1 (GRANT): role boleh nyentuh tabel apa & aksi apa.
-- Lapis 2 (RLS policy): dari tabel itu, BARIS mana yang boleh.
-- Dua-duanya harus lolos.

-- Bersihin izin yang nggak perlu buat role API
revoke all on public.kantor, public.shift, public.karyawan,
              public.absensi, public.pengajuan, public.payroll
  from anon, authenticated;

-- User login: boleh baca (barisnya tetap disaring RLS)
grant select on public.kantor, public.shift, public.karyawan,
                public.absensi, public.pengajuan, public.payroll
  to authenticated;

-- User login: boleh bikin pengajuan (disaring policy: harus punya sendiri & pending)
grant insert on public.pengajuan to authenticated;

-- service_role = kunci admin di server (nanti buat fitur admin), akses penuh
grant all on public.kantor, public.shift, public.karyawan,
             public.absensi, public.pengajuan, public.payroll
  to service_role;

-- anon (belum login): sengaja nggak dikasih apa-apa
