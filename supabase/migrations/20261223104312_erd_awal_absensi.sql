-- ===== kantor =====
create table public.kantor (
  id bigint generated always as identity primary key,
  nama text not null,
  latitude double precision,
  longitude double precision,
  radius_meter integer not null default 100 check (radius_meter > 0),
  created_at timestamptz not null default now()
);

-- ===== shift =====
create table public.shift (
  id bigint generated always as identity primary key,
  nama text not null,
  jam_masuk time not null,
  jam_pulang time not null,
  toleransi_menit integer not null default 0 check (toleransi_menit >= 0),
  created_at timestamptz not null default now()
);

-- ===== karyawan =====
-- id = id user di auth.users (Supabase Auth). Password disimpan Supabase Auth, BUKAN di sini.
create table public.karyawan (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  email text not null unique,
  role text not null default 'karyawan' check (role in ('admin', 'karyawan')),
  gaji_pokok numeric(12,2) not null default 0 check (gaji_pokok >= 0),
  kantor_id bigint references public.kantor(id) on delete set null,
  shift_id bigint references public.shift(id) on delete set null,
  created_at timestamptz not null default now()
);
create index karyawan_kantor_id_idx on public.karyawan(kantor_id);
create index karyawan_shift_id_idx on public.karyawan(shift_id);

-- ===== absensi =====
create table public.absensi (
  id bigint generated always as identity primary key,
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  tanggal date not null default current_date,
  jam_masuk timestamptz,
  jam_pulang timestamptz,
  lat double precision,
  lng double precision,
  foto_url text,
  status text not null default 'hadir' check (status in ('hadir', 'telat', 'alpha', 'izin')),
  menit_telat integer not null default 0 check (menit_telat >= 0),
  menit_lembur integer not null default 0 check (menit_lembur >= 0),
  created_at timestamptz not null default now(),
  unique (karyawan_id, tanggal) -- 1 karyawan cuma 1 baris absen per hari
);

-- ===== pengajuan =====
create table public.pengajuan (
  id bigint generated always as identity primary key,
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  jenis text not null check (jenis in ('izin', 'sakit', 'cuti')),
  tgl_mulai date not null,
  tgl_selesai date not null,
  alasan text,
  status text not null default 'pending' check (status in ('pending', 'ok', 'tolak')),
  created_at timestamptz not null default now(),
  check (tgl_selesai >= tgl_mulai)
);
create index pengajuan_karyawan_id_idx on public.pengajuan(karyawan_id);

-- ===== payroll =====
create table public.payroll (
  id bigint generated always as identity primary key,
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  periode text not null check (periode ~ '^\d{4}-(0[1-9]|1[0-2])$'), -- contoh: 2026-12
  gaji_pokok numeric(12,2) not null default 0,
  potongan_telat numeric(12,2) not null default 0,
  upah_lembur numeric(12,2) not null default 0,
  total numeric(12,2) generated always as (gaji_pokok - potongan_telat + upah_lembur) stored,
  created_at timestamptz not null default now(),
  unique (karyawan_id, periode)
);

-- ===== RLS: semua tabel dikunci, cuma dibuka buat baca data sendiri =====
alter table public.kantor enable row level security;
alter table public.shift enable row level security;
alter table public.karyawan enable row level security;
alter table public.absensi enable row level security;
alter table public.pengajuan enable row level security;
alter table public.payroll enable row level security;

create policy "user login boleh baca kantor" on public.kantor
  for select to authenticated using (true);
create policy "user login boleh baca shift" on public.shift
  for select to authenticated using (true);
create policy "karyawan baca data diri sendiri" on public.karyawan
  for select to authenticated using ((select auth.uid()) = id);
create policy "karyawan baca absensi sendiri" on public.absensi
  for select to authenticated using ((select auth.uid()) = karyawan_id);
create policy "karyawan baca pengajuan sendiri" on public.pengajuan
  for select to authenticated using ((select auth.uid()) = karyawan_id);
create policy "karyawan baca payroll sendiri" on public.payroll
  for select to authenticated using ((select auth.uid()) = karyawan_id);
