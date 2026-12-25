-- Fase 2: rotasi shift mingguan, hari libur, GPS, lembur harus disetujui,
-- absen pulang yang kelupaan ditutup otomatis, jatah cuti, koreksi absen, payroll.
--
-- Prinsipnya: SEMUA aturan bisnis (telat, lembur, alpha, cuti, gaji) dihitung di sini.
-- Halaman web cuma nampilin hasilnya. Jadi angkanya nggak mungkin beda antar halaman.

-- =========================================================
-- 1. Pengaturan: angka aturan disimpen di tabel, bukan ditulis mati di function.
--    Ganti tarif = update 1 baris. "id = 1" + check = tabel ini cuma boleh 1 baris.
-- =========================================================
create table public.pengaturan (
  id smallint primary key default 1 check (id = 1),
  potongan_telat_per_menit numeric(12,2) not null default 5000 check (potongan_telat_per_menit >= 0),
  upah_lembur_per_jam numeric(12,2) not null default 25000 check (upah_lembur_per_jam >= 0),
  jatah_cuti_tahunan integer not null default 12 check (jatah_cuti_tahunan >= 0),
  -- absen pulang masih diterima sampai sekian jam setelah shift selesai, lewat itu ditutup otomatis
  batas_pulang_jam integer not null default 6 check (batas_pulang_jam between 1 and 12)
);
insert into public.pengaturan default values;

-- =========================================================
-- 2. Karyawan: nomor HP (buat login) + upah per HARI (dulu gaji_pokok)
-- =========================================================
alter table public.karyawan rename column gaji_pokok to upah_harian;
alter table public.karyawan alter column upah_harian set default 150000;
update public.karyawan set upah_harian = 150000 where upah_harian = 0;

-- Disimpen 1 format aja: 62xxxxxxxxxx. Kalau bebas, "0812" dan "+62812" dianggap 2 orang beda.
alter table public.karyawan
  add column telepon text unique,
  add constraint karyawan_telepon_format check (telepon ~ '^62[0-9]{8,13}$');

-- =========================================================
-- 3. Jadwal shift per minggu. Nggak ada jadwal -> pakai karyawan.shift_id (shift dasar)
-- =========================================================
create table public.jadwal_shift (
  id bigint generated always as identity primary key,
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  minggu_mulai date not null check (extract(isodow from minggu_mulai) = 1), -- wajib hari Senin
  shift_id bigint not null references public.shift(id),
  created_at timestamptz not null default now(),
  unique (karyawan_id, minggu_mulai) -- 1 orang cuma 1 shift per minggu
);
create index jadwal_shift_shift_id_idx on public.jadwal_shift(shift_id);

-- =========================================================
-- 4. Hari libur, diisi admin
-- =========================================================
create table public.libur (
  tanggal date primary key,
  nama text not null check (length(trim(nama)) > 0)
);

-- =========================================================
-- 5. Absensi: kolom baru
-- =========================================================
alter table public.absensi
  add column shift_id bigint references public.shift(id), -- shift yang berlaku HARI ITU
  add column lat_pulang double precision,
  add column lng_pulang double precision,
  add column jarak_masuk_meter integer,  -- null = lokasi nggak kebaca
  add column jarak_pulang_meter integer,
  add column di_luar_radius boolean not null default false,
  add column lembur_status text check (lembur_status in ('pending', 'ok', 'tolak')),
  add column tutup_otomatis boolean not null default false,
  add column catatan_koreksi text;
create index absensi_shift_id_idx on public.absensi(shift_id);

-- Data lama: isi kolom baru biar aturan di bawah berlaku buat semua baris
update public.absensi a set shift_id = k.shift_id
from public.karyawan k where k.id = a.karyawan_id;
update public.absensi set lembur_status = 'pending' where menit_lembur > 0;

-- Ada menit lembur <-> ada status lembur. Nggak boleh cuma salah satu.
alter table public.absensi
  add constraint absensi_lembur_punya_status check ((menit_lembur > 0) = (lembur_status is not null));

-- Pengajuan dibatesin setahun, biar nggak ada yang ngirim rentang ribuan tahun
alter table public.pengajuan
  add constraint pengajuan_maks_setahun check (tgl_selesai - tgl_mulai <= 366);

-- =========================================================
-- 6. Catatan koreksi (audit log): siapa ngubah apa, sebelum & sesudahnya
-- =========================================================
create table public.koreksi_absen_log (
  id bigint generated always as identity primary key,
  absensi_id bigint not null references public.absensi(id) on delete cascade,
  admin_id uuid references public.karyawan(id) on delete set null,
  data_lama jsonb, -- null = sebelumnya nggak ada absen
  data_baru jsonb not null,
  alasan text not null,
  created_at timestamptz not null default now()
);
create index koreksi_absen_log_absensi_id_idx on public.koreksi_absen_log(absensi_id);
create index koreksi_absen_log_admin_id_idx on public.koreksi_absen_log(admin_id);

-- =========================================================
-- 7. Payroll: simpan juga rincian harinya, biar slip gaji bisa dijelasin
-- =========================================================
alter table public.payroll
  add column upah_harian numeric(12,2) not null default 0,
  add column hari_hadir integer not null default 0,
  add column hari_izin_dibayar integer not null default 0, -- sakit & cuti yang disetujui
  add column hari_izin integer not null default 0,         -- izin biasa, nggak dibayar
  add column hari_alpha integer not null default 0,
  add column menit_telat integer not null default 0,
  add column menit_lembur integer not null default 0;      -- cuma yang disetujui

-- =========================================================
-- 8. Function pembantu (schema private = nggak bisa dipanggil dari API)
-- =========================================================

-- Tanggal hari ini versi WIB
create function private.hari_ini() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Jakarta')::date $$;

-- Shift seseorang di tanggal tertentu: jadwal minggu itu, kalau kosong shift dasar
create function private.shift_tanggal(p_karyawan uuid, p_tanggal date) returns public.shift
language sql stable set search_path = ''
as $$
  select s.*
  from public.karyawan k
  left join public.jadwal_shift j
    on j.karyawan_id = k.id
   and j.minggu_mulai = p_tanggal - (extract(isodow from p_tanggal)::int - 1) -- Senin minggu itu
  join public.shift s on s.id = coalesce(j.shift_id, k.shift_id)
  where k.id = p_karyawan
$$;

-- Hari kerja = harinya ada di shift itu DAN bukan tanggal libur
create function private.hari_kerja(p_shift public.shift, p_tanggal date) returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(extract(isodow from p_tanggal)::smallint = any ((p_shift).hari_kerja), false)
     and not exists (select 1 from public.libur l where l.tanggal = p_tanggal)
$$;

-- Kapan shift mulai & selesai (timestamptz). Shift malam selesainya besok.
create function private.mulai_shift(p_shift public.shift, p_tanggal date) returns timestamptz
language sql immutable set search_path = ''
as $$ select (p_tanggal + (p_shift).jam_masuk) at time zone 'Asia/Jakarta' $$;

create function private.selesai_shift(p_shift public.shift, p_tanggal date) returns timestamptz
language sql immutable set search_path = ''
as $$
  select (p_tanggal + (p_shift).jam_pulang
    + case when (p_shift).jam_pulang < (p_shift).jam_masuk then interval '1 day' else interval '0' end
  ) at time zone 'Asia/Jakarta'
$$;

-- Menit telat. Masih dalam toleransi atau bukan hari kerja -> 0.
create function private.hitung_telat(p_shift public.shift, p_tanggal date, p_masuk timestamptz) returns integer
language sql stable set search_path = ''
as $$
  select case
    when not private.hari_kerja(p_shift, p_tanggal) then 0
    when p_masuk <= private.mulai_shift(p_shift, p_tanggal) then 0
    when floor(extract(epoch from (p_masuk - private.mulai_shift(p_shift, p_tanggal))) / 60) <= (p_shift).toleransi_menit then 0
    else floor(extract(epoch from (p_masuk - private.mulai_shift(p_shift, p_tanggal))) / 60)::int
  end
$$;

-- Menit lembur = dari shift selesai (atau jam masuk, mana yang lebih akhir) sampai pulang
create function private.hitung_lembur(p_shift public.shift, p_tanggal date, p_masuk timestamptz, p_pulang timestamptz) returns integer
language sql immutable set search_path = ''
as $$
  select greatest(0, floor(extract(epoch from (
    p_pulang - greatest(private.selesai_shift(p_shift, p_tanggal), p_masuk)
  )) / 60)::int)
$$;

-- Jarak 2 titik di bumi dalam meter (rumus haversine). 6371000 = jari-jari bumi.
create function private.jarak_meter(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns integer
language sql immutable set search_path = ''
as $$
  select round(2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))))::int
$$;

-- Jarak seseorang ke outletnya + apakah di luar radius. Koordinat ngaco ditolak.
create function private.cek_lokasi(p_karyawan uuid, p_lat double precision, p_lng double precision,
  out jarak integer, out di_luar boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare v_kantor public.kantor;
begin
  di_luar := false;
  if p_lat is null or p_lng is null then return; end if;
  if not (p_lat between -90 and 90 and p_lng between -180 and 180) then
    raise exception 'Koordinat lokasi nggak valid';
  end if;
  select kt.* into v_kantor from public.karyawan k join public.kantor kt on kt.id = k.kantor_id where k.id = p_karyawan;
  if v_kantor.latitude is null or v_kantor.longitude is null then return; end if;
  jarak := private.jarak_meter(v_kantor.latitude, v_kantor.longitude, p_lat, p_lng);
  di_luar := jarak > v_kantor.radius_meter;
end;
$$;

-- Tanggal shift yang lagi berlaku SEKARANG. Biasanya hari ini.
-- Kemarin, kalau kemarin shift malam & jam selesainya belum lewat.
create function private.tanggal_shift_sekarang(p_karyawan uuid) returns date
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_kemarin date := private.hari_ini() - 1;
  v_shift public.shift := private.shift_tanggal(p_karyawan, v_kemarin);
begin
  if v_shift.jam_pulang < v_shift.jam_masuk
     and private.hari_kerja(v_shift, v_kemarin)
     and now() < private.selesai_shift(v_shift, v_kemarin) then
    return v_kemarin;
  end if;
  return private.hari_ini();
end;
$$;

-- Tutup absen yang lupa pulang: jam pulang = jam shift selesai, tanpa lembur.
-- p_karyawan null = semua orang (dipanggil terjadwal), diisi = 1 orang.
create function private.tutup_absen_terlewat(p_karyawan uuid default null) returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_jumlah integer;
begin
  update public.absensi a
  set jam_pulang = greatest(private.selesai_shift(s, a.tanggal), a.jam_masuk),
      menit_lembur = 0, lembur_status = null, tutup_otomatis = true
  from public.shift s, public.pengaturan p
  where s.id = a.shift_id
    and a.jam_masuk is not null
    and a.jam_pulang is null
    and (p_karyawan is null or a.karyawan_id = p_karyawan)
    and now() > private.selesai_shift(s, a.tanggal) + make_interval(hours => p.batas_pulang_jam);
  get diagnostics v_jumlah = row_count;
  return v_jumlah;
end;
$$;

-- Jumlah hari kerja dalam rentang tanggal yang jatuh di tahun tertentu (buat jatah cuti)
create function private.jumlah_hari_kerja(p_karyawan uuid, p_mulai date, p_selesai date, p_tahun integer) returns integer
language sql stable set search_path = ''
as $$
  select count(*)::int
  from generate_series(
    greatest(p_mulai, make_date(p_tahun, 1, 1)),
    least(p_selesai, make_date(p_tahun, 12, 31)),
    interval '1 day'
  ) d
  where private.hari_kerja(private.shift_tanggal(p_karyawan, d::date), d::date)
$$;

-- =========================================================
-- 9. Absen masuk & pulang versi baru (terima lokasi).
--    Yang lama dihapus dulu: beda parameter = dianggap function beda, bukan diganti.
-- =========================================================
drop function public.absen_masuk();
drop function public.absen_pulang();

create function public.absen_masuk(p_lat double precision default null, p_lng double precision default null)
returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tanggal date;
  v_shift public.shift;
  v_telat int;
  v_lokasi record;
  v_hasil public.absensi;
begin
  if v_uid is null then raise exception 'Belum login'; end if;

  perform private.tutup_absen_terlewat(v_uid);
  if exists (select 1 from public.absensi where karyawan_id = v_uid and jam_masuk is not null and jam_pulang is null) then
    raise exception 'Kamu masih punya absen yang belum pulang';
  end if;

  v_tanggal := private.tanggal_shift_sekarang(v_uid);
  v_shift := private.shift_tanggal(v_uid, v_tanggal);
  if v_shift.id is null then raise exception 'Kamu belum punya shift, hubungi PIC outlet'; end if;

  v_telat := private.hitung_telat(v_shift, v_tanggal, now());
  select * into v_lokasi from private.cek_lokasi(v_uid, p_lat, p_lng);

  insert into public.absensi (karyawan_id, tanggal, shift_id, jam_masuk, status, menit_telat,
                              lat, lng, jarak_masuk_meter, di_luar_radius)
  values (v_uid, v_tanggal, v_shift.id, now(), case when v_telat > 0 then 'telat' else 'hadir' end, v_telat,
          p_lat, p_lng, v_lokasi.jarak, v_lokasi.di_luar)
  on conflict (karyawan_id, tanggal) do nothing
  returning * into v_hasil;

  if v_hasil.id is null then raise exception 'Kamu udah absen masuk buat shift ini'; end if;
  return v_hasil;
end;
$$;

create function public.absen_pulang(p_lat double precision default null, p_lng double precision default null)
returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_absen public.absensi;
  v_shift public.shift;
  v_lembur int;
  v_lokasi record;
  v_hasil public.absensi;
begin
  if v_uid is null then raise exception 'Belum login'; end if;

  perform private.tutup_absen_terlewat(v_uid);

  -- Yang masih kebuka setelah pembersihan di atas pasti masih dalam batas waktu
  select a.* into v_absen from public.absensi a
  where a.karyawan_id = v_uid and a.jam_masuk is not null and a.jam_pulang is null
  order by a.tanggal desc limit 1
  for update; -- kunci barisnya, biar klik dobel nggak nyimpen dua kali
  if v_absen.id is null then raise exception 'Belum absen masuk, atau udah absen pulang'; end if;

  select s.* into v_shift from public.shift s where s.id = v_absen.shift_id;
  v_lembur := coalesce(private.hitung_lembur(v_shift, v_absen.tanggal, v_absen.jam_masuk, now()), 0);
  select * into v_lokasi from private.cek_lokasi(v_uid, p_lat, p_lng);

  update public.absensi
  set jam_pulang = now(),
      menit_lembur = v_lembur,
      lembur_status = case when v_lembur > 0 then 'pending' end,
      lat_pulang = p_lat, lng_pulang = p_lng, jarak_pulang_meter = v_lokasi.jarak,
      di_luar_radius = di_luar_radius or v_lokasi.di_luar
  where id = v_absen.id
  returning * into v_hasil;
  return v_hasil;
end;
$$;

-- Kondisi absen saat ini, buat nentuin tombol Masuk / Pulang / Beres di layar.
create function public.status_absen() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tanggal date;
  v_shift public.shift;
  v_absen public.absensi;
begin
  if v_uid is null then raise exception 'Belum login'; end if;

  -- Absen yang masih kebuka & belum lewat batas waktu pulang
  select a.* into v_absen
  from public.absensi a join public.shift s on s.id = a.shift_id cross join public.pengaturan p
  where a.karyawan_id = v_uid and a.jam_masuk is not null and a.jam_pulang is null
    and now() <= private.selesai_shift(s, a.tanggal) + make_interval(hours => p.batas_pulang_jam)
  order by a.tanggal desc limit 1;

  if v_absen.id is not null then
    v_tanggal := v_absen.tanggal;
    select s.* into v_shift from public.shift s where s.id = v_absen.shift_id;
  else
    v_tanggal := private.tanggal_shift_sekarang(v_uid);
    v_shift := private.shift_tanggal(v_uid, v_tanggal);
    select a.* into v_absen from public.absensi a where a.karyawan_id = v_uid and a.tanggal = v_tanggal;
  end if;

  return jsonb_build_object(
    'tanggal', v_tanggal,
    'shift', case when v_shift.id is null then null else to_jsonb(v_shift) end,
    'absen', case when v_absen.id is null then null else to_jsonb(v_absen) end,
    'hari_kerja', private.hari_kerja(v_shift, v_tanggal),
    'libur', (select l.nama from public.libur l where l.tanggal = v_tanggal)
  );
end;
$$;

-- =========================================================
-- 10. Kalender: 1 baris per hari, isinya hadir/telat/izin/libur/alpha.
--     SECURITY INVOKER = jalan pakai izin si pemanggil, jadi RLS tetap berlaku:
--     karyawan minta kalender orang lain -> kosong. Admin -> boleh.
-- =========================================================
create function public.kalender(p_karyawan uuid, p_dari date, p_sampai date)
returns table (
  tanggal date, status text, jenis text, keterangan text, shift_nama text, absensi_id bigint,
  jam_masuk timestamptz, jam_pulang timestamptz, menit_telat integer, menit_lembur integer,
  lembur_status text, jarak_masuk_meter integer, jarak_pulang_meter integer,
  di_luar_radius boolean, tutup_otomatis boolean, catatan_koreksi text
)
language sql stable security invoker set search_path = ''
as $$
  select x.* from (
    select
      h.tanggal,
      case
        when a.id is not null then a.status
        when l.tanggal is not null then 'libur'
        when not hk.kerja then null                      -- hari off biasa: nggak ditampilin
        when p.id is not null then 'izin'
        when h.tanggal < private.hari_ini()
         and h.tanggal >= (k.created_at at time zone 'Asia/Jakarta')::date then 'alpha'
      end as status,
      p.jenis, l.nama, coalesce(sa.nama, (s).nama), a.id,
      a.jam_masuk, a.jam_pulang, coalesce(a.menit_telat, 0), coalesce(a.menit_lembur, 0),
      a.lembur_status, a.jarak_masuk_meter, a.jarak_pulang_meter,
      coalesce(a.di_luar_radius, false), coalesce(a.tutup_otomatis, false), a.catatan_koreksi
    from public.karyawan k
    -- dibatesin 366 hari biar nggak ada yang minta seribu tahun sekaligus
    cross join lateral (
      select d::date as tanggal
      from generate_series(p_dari, least(p_sampai, p_dari + 366), interval '1 day') d
    ) h
    cross join lateral private.shift_tanggal(k.id, h.tanggal) s
    cross join lateral (select private.hari_kerja(s, h.tanggal) as kerja) hk
    left join public.absensi a on a.karyawan_id = k.id and a.tanggal = h.tanggal
    left join public.shift sa on sa.id = a.shift_id
    left join public.libur l on l.tanggal = h.tanggal
    left join lateral (
      select pj.id, pj.jenis from public.pengajuan pj
      where pj.karyawan_id = k.id and pj.status = 'ok' and h.tanggal between pj.tgl_mulai and pj.tgl_selesai
      order by pj.id limit 1
    ) p on a.id is null and hk.kerja
    where k.id = p_karyawan
  ) x
  where x.status is not null
  order by x.tanggal desc
$$;

-- =========================================================
-- 11. Gaji 1 periode ('YYYY-MM'). Sumbernya kalender di atas.
--     p_karyawan null = semua yang boleh dilihat pemanggil (admin: semua orang).
--       dibayar     : hadir, telat, sakit, cuti
--       nggak dibayar: izin, alpha, libur, hari off (upahnya harian)
--       potongan telat per hari maksimal sebesar upah hari itu
-- =========================================================
create function public.rekap_gaji(p_periode text, p_karyawan uuid default null)
returns table (
  karyawan_id uuid, nama text, upah_harian numeric,
  hari_hadir integer, hari_telat integer, hari_izin_dibayar integer, hari_izin integer, hari_alpha integer,
  menit_telat integer, menit_lembur integer, menit_lembur_pending integer,
  gaji_pokok numeric, potongan_telat numeric, upah_lembur numeric, total numeric
)
language sql stable security invoker set search_path = ''
as $$
  select r.*, r.gaji_pokok - r.potongan_telat + r.upah_lembur
  from (
    select
      k.id, k.nama, k.upah_harian,
      (count(*) filter (where c.status in ('hadir', 'telat')))::int,
      (count(*) filter (where c.status = 'telat'))::int,
      (count(*) filter (where c.status = 'izin' and c.jenis in ('sakit', 'cuti')))::int,
      (count(*) filter (where c.status = 'izin' and c.jenis = 'izin'))::int,
      (count(*) filter (where c.status = 'alpha'))::int,
      coalesce(sum(c.menit_telat), 0)::int,
      coalesce(sum(c.menit_lembur) filter (where c.lembur_status = 'ok'), 0)::int,
      coalesce(sum(c.menit_lembur) filter (where c.lembur_status = 'pending'), 0)::int,
      k.upah_harian * count(*) filter (
        where c.status in ('hadir', 'telat') or (c.status = 'izin' and c.jenis in ('sakit', 'cuti'))
      ) as gaji_pokok,
      coalesce(sum(least(c.menit_telat * p.potongan_telat_per_menit, k.upah_harian)), 0) as potongan_telat,
      round(coalesce(sum(c.menit_lembur) filter (where c.lembur_status = 'ok'), 0) * p.upah_lembur_per_jam / 60) as upah_lembur
    from public.karyawan k
    cross join public.pengaturan p
    left join lateral public.kalender(
      k.id,
      to_date(p_periode, 'YYYY-MM'),
      least((to_date(p_periode, 'YYYY-MM') + interval '1 month - 1 day')::date, private.hari_ini())
    ) c on true
    where p_karyawan is null or k.id = p_karyawan
    group by k.id, k.nama, k.upah_harian, p.potongan_telat_per_menit, p.upah_lembur_per_jam
  ) r
  order by r.nama
$$;

-- Simpan hasil hitungan jadi slip resmi. Boleh diulang (misal abis koreksi absen).
create function public.tutup_payroll(p_periode text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_jumlah integer;
begin
  if not private.is_admin() then raise exception 'Cuma admin yang boleh nutup payroll'; end if;
  if p_periode !~ '^\d{4}-(0[1-9]|1[0-2])$' or p_periode > to_char(private.hari_ini(), 'YYYY-MM') then
    raise exception 'Periode nggak valid';
  end if;

  perform private.tutup_absen_terlewat();
  insert into public.payroll (karyawan_id, periode, upah_harian, hari_hadir, hari_izin_dibayar, hari_izin, hari_alpha,
                              menit_telat, menit_lembur, gaji_pokok, potongan_telat, upah_lembur)
  select r.karyawan_id, p_periode, r.upah_harian, r.hari_hadir, r.hari_izin_dibayar, r.hari_izin, r.hari_alpha,
         r.menit_telat, r.menit_lembur, r.gaji_pokok, r.potongan_telat, r.upah_lembur
  from public.rekap_gaji(p_periode) r
  on conflict (karyawan_id, periode) do update set
    upah_harian = excluded.upah_harian, hari_hadir = excluded.hari_hadir,
    hari_izin_dibayar = excluded.hari_izin_dibayar, hari_izin = excluded.hari_izin,
    hari_alpha = excluded.hari_alpha, menit_telat = excluded.menit_telat, menit_lembur = excluded.menit_lembur,
    gaji_pokok = excluded.gaji_pokok, potongan_telat = excluded.potongan_telat,
    upah_lembur = excluded.upah_lembur, created_at = now();
  get diagnostics v_jumlah = row_count;
  return v_jumlah;
end;
$$;

-- =========================================================
-- 12. Jatah cuti
-- =========================================================
create function public.sisa_cuti(p_karyawan uuid, p_tahun integer) returns integer
language sql stable security invoker set search_path = ''
as $$
  select p.jatah_cuti_tahunan - coalesce((
    select sum(private.jumlah_hari_kerja(p_karyawan, pj.tgl_mulai, pj.tgl_selesai, p_tahun))
    from public.pengajuan pj
    where pj.karyawan_id = p_karyawan and pj.jenis = 'cuti' and pj.status = 'ok'
  ), 0)::int
  from public.pengaturan p
$$;

-- Dicek waktu cuti DIAJUIN (yang masih pending ikut dihitung) dan waktu DISETUJUI.
create function private.cek_jatah_cuti() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_jatah int := (select jatah_cuti_tahunan from public.pengaturan);
  v_tahun int;
  v_minta int;
  v_pakai int;
  v_total int := 0;
begin
  if new.jenis <> 'cuti' or new.status = 'tolak' then return new; end if;

  -- Antre per karyawan: 2 cuti yang disetujui barengan nggak bisa lolos dua-duanya
  perform pg_advisory_xact_lock(hashtext(new.karyawan_id::text));

  for v_tahun in extract(year from new.tgl_mulai)::int .. extract(year from new.tgl_selesai)::int loop
    v_minta := private.jumlah_hari_kerja(new.karyawan_id, new.tgl_mulai, new.tgl_selesai, v_tahun);
    v_total := v_total + v_minta;

    select coalesce(sum(private.jumlah_hari_kerja(pj.karyawan_id, pj.tgl_mulai, pj.tgl_selesai, v_tahun)), 0)
    into v_pakai
    from public.pengajuan pj
    where pj.karyawan_id = new.karyawan_id and pj.jenis = 'cuti' and pj.id <> new.id
      and (pj.status = 'ok' or (tg_op = 'INSERT' and pj.status = 'pending'));

    if v_pakai + v_minta > v_jatah then
      raise exception 'Jatah cuti % nggak cukup: sisa % hari, diajukan % hari', v_tahun, v_jatah - v_pakai, v_minta;
    end if;
  end loop;

  if v_total = 0 then raise exception 'Nggak ada hari kerja di tanggal itu'; end if;
  return new;
end;
$$;

create trigger cek_jatah_cuti
  before insert or update of status on public.pengajuan
  for each row execute function private.cek_jatah_cuti();

-- =========================================================
-- 13. Koreksi absen oleh admin. Telat & lembur dihitung ulang, semuanya kecatat di log.
-- =========================================================
create function public.koreksi_absen(p_karyawan uuid, p_tanggal date, p_masuk time, p_pulang time, p_alasan text)
returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_lama public.absensi;
  v_shift public.shift;
  v_masuk timestamptz;
  v_pulang timestamptz;
  v_telat int;
  v_lembur int := 0;
  v_hasil public.absensi;
begin
  if not private.is_admin() then raise exception 'Cuma admin yang boleh koreksi absen'; end if;
  if p_masuk is null then raise exception 'Jam masuk wajib diisi'; end if;
  if length(trim(coalesce(p_alasan, ''))) < 5 then raise exception 'Alasan koreksi minimal 5 huruf'; end if;

  select a.* into v_lama from public.absensi a
  where a.karyawan_id = p_karyawan and a.tanggal = p_tanggal for update;

  if v_lama.shift_id is not null then
    select s.* into v_shift from public.shift s where s.id = v_lama.shift_id;
  else
    v_shift := private.shift_tanggal(p_karyawan, p_tanggal);
  end if;
  if v_shift.id is null then raise exception 'Karyawan ini belum punya shift'; end if;

  -- Shift malam: jam masuk lewat tengah malam berarti udah tanggal besoknya
  v_masuk := (p_tanggal + p_masuk
    + case when v_shift.jam_pulang < v_shift.jam_masuk and p_masuk < v_shift.jam_pulang then interval '1 day' else interval '0' end
  ) at time zone 'Asia/Jakarta';
  if p_pulang is not null then
    v_pulang := (p_tanggal + p_pulang) at time zone 'Asia/Jakarta';
    if v_pulang <= v_masuk then v_pulang := v_pulang + interval '1 day'; end if;
    v_lembur := private.hitung_lembur(v_shift, p_tanggal, v_masuk, v_pulang);
  end if;
  if greatest(v_masuk, v_pulang) > now() then raise exception 'Jam koreksi nggak boleh di masa depan'; end if;
  v_telat := private.hitung_telat(v_shift, p_tanggal, v_masuk);

  insert into public.absensi (karyawan_id, tanggal, shift_id, jam_masuk, jam_pulang, status, menit_telat,
                              menit_lembur, lembur_status, catatan_koreksi)
  values (p_karyawan, p_tanggal, v_shift.id, v_masuk, v_pulang,
          case when v_telat > 0 then 'telat' else 'hadir' end, v_telat,
          v_lembur, case when v_lembur > 0 then 'pending' end, trim(p_alasan))
  on conflict (karyawan_id, tanggal) do update set
    shift_id = excluded.shift_id, jam_masuk = excluded.jam_masuk, jam_pulang = excluded.jam_pulang,
    status = excluded.status, menit_telat = excluded.menit_telat, menit_lembur = excluded.menit_lembur,
    -- menit lemburnya sama -> keputusan lama tetap berlaku
    lembur_status = case when absensi.menit_lembur = excluded.menit_lembur then absensi.lembur_status else excluded.lembur_status end,
    tutup_otomatis = false, catatan_koreksi = excluded.catatan_koreksi
  returning * into v_hasil;

  insert into public.koreksi_absen_log (absensi_id, admin_id, data_lama, data_baru, alasan)
  values (v_hasil.id, auth.uid(), case when v_lama.id is null then null else to_jsonb(v_lama) end, to_jsonb(v_hasil), trim(p_alasan));
  return v_hasil;
end;
$$;

-- =========================================================
-- 14. RLS + GRANT tabel
-- =========================================================
alter table public.pengaturan enable row level security;
alter table public.jadwal_shift enable row level security;
alter table public.libur enable row level security;
alter table public.koreksi_absen_log enable row level security;

revoke all on public.pengaturan, public.jadwal_shift, public.libur, public.koreksi_absen_log from anon, authenticated;
grant all on public.pengaturan, public.jadwal_shift, public.libur, public.koreksi_absen_log to service_role;

grant select on public.pengaturan, public.jadwal_shift, public.libur, public.koreksi_absen_log to authenticated;
grant insert, update, delete on public.jadwal_shift, public.libur to authenticated;
grant insert (nama, jam_masuk, jam_pulang, toleransi_menit, hari_kerja) on public.shift to authenticated;
grant update (nama, jam_masuk, jam_pulang, toleransi_menit, hari_kerja) on public.shift to authenticated;
grant update (nama, latitude, longitude, radius_meter) on public.kantor to authenticated;
-- "role" & "email" sengaja nggak dibuka: nggak ada jalan naikin diri jadi admin lewat API
grant update (nama, telepon, shift_id, kantor_id, upah_harian) on public.karyawan to authenticated;
grant update (lembur_status) on public.absensi to authenticated;

create policy "user login baca pengaturan" on public.pengaturan for select to authenticated using (true);
create policy "user login baca libur" on public.libur for select to authenticated using (true);
create policy "baca jadwal: sendiri atau admin" on public.jadwal_shift for select to authenticated
  using ((select auth.uid()) = karyawan_id or (select private.is_admin()));
create policy "admin baca log koreksi" on public.koreksi_absen_log for select to authenticated
  using ((select private.is_admin()));
drop policy "karyawan baca payroll sendiri" on public.payroll;
create policy "baca payroll: sendiri atau admin" on public.payroll for select to authenticated
  using ((select auth.uid()) = karyawan_id or (select private.is_admin()));

create policy "admin tambah jadwal" on public.jadwal_shift for insert to authenticated with check ((select private.is_admin()));
create policy "admin ubah jadwal" on public.jadwal_shift for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin hapus jadwal" on public.jadwal_shift for delete to authenticated using ((select private.is_admin()));
create policy "admin tambah libur" on public.libur for insert to authenticated with check ((select private.is_admin()));
create policy "admin ubah libur" on public.libur for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin hapus libur" on public.libur for delete to authenticated using ((select private.is_admin()));
create policy "admin tambah shift" on public.shift for insert to authenticated with check ((select private.is_admin()));
create policy "admin ubah shift" on public.shift for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin ubah kantor" on public.kantor for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin ubah karyawan" on public.karyawan for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin putuskan lembur" on public.absensi for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- =========================================================
-- 15. GRANT function. Bawaan Postgres: semua orang boleh manggil, jadi dicabut dulu.
-- =========================================================
revoke execute on all functions in schema private from public, anon, authenticated;
-- Cuma yang dipakai function/policy yang jalan sebagai user biasa
grant execute on function
  private.is_admin(), private.hari_ini(), private.shift_tanggal(uuid, date),
  private.hari_kerja(public.shift, date), private.jumlah_hari_kerja(uuid, date, date, integer)
  to authenticated;

revoke execute on function
  public.absen_masuk(double precision, double precision), public.absen_pulang(double precision, double precision),
  public.status_absen(), public.kalender(uuid, date, date), public.rekap_gaji(text, uuid),
  public.tutup_payroll(text), public.sisa_cuti(uuid, integer), public.koreksi_absen(uuid, date, time, time, text)
  from public, anon;
grant execute on function
  public.absen_masuk(double precision, double precision), public.absen_pulang(double precision, double precision),
  public.status_absen(), public.kalender(uuid, date, date), public.rekap_gaji(text, uuid),
  public.tutup_payroll(text), public.sisa_cuti(uuid, integer), public.koreksi_absen(uuid, date, time, time, text)
  to authenticated;
