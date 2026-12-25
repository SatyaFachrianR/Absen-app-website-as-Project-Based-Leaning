-- =========================================================
-- 1. Hari kerja per shift (ISO: 1 = Senin ... 7 = Minggu)
--    Dipakai app buat ngitung alpha: hari kerja yang lewat tanpa absen & tanpa izin.
-- =========================================================
alter table public.shift
  add column hari_kerja smallint[] not null default '{1,2,3,4,5,6}',
  add constraint shift_hari_kerja_valid check (hari_kerja <@ '{1,2,3,4,5,6,7}'::smallint[]);

-- =========================================================
-- 2. Cek admin. Ditaruh di schema "private" yang NGGAK dibuka ke API,
--    jadi nggak bisa dipanggil lewat /rpc, cuma dipakai di dalam policy.
-- =========================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.karyawan
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- =========================================================
-- 3. Policy baca: diri sendiri ATAU admin (digabung jadi 1 policy per tabel)
-- =========================================================
drop policy "karyawan baca data diri sendiri" on public.karyawan;
create policy "baca karyawan: diri sendiri atau admin" on public.karyawan
  for select to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy "karyawan baca absensi sendiri" on public.absensi;
create policy "baca absensi: sendiri atau admin" on public.absensi
  for select to authenticated
  using ((select auth.uid()) = karyawan_id or (select private.is_admin()));

drop policy "karyawan baca pengajuan sendiri" on public.pengajuan;
create policy "baca pengajuan: sendiri atau admin" on public.pengajuan
  for select to authenticated
  using ((select auth.uid()) = karyawan_id or (select private.is_admin()));

-- Admin boleh ngubah pengajuan, tapi GRANT cuma buka kolom "status"
create policy "admin ubah status pengajuan" on public.pengajuan
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
grant update (status) on public.pengajuan to authenticated;

-- =========================================================
-- 4. Function absen versi baru: ngerti shift lewat tengah malam
--    (contoh 22:00-06:00). Shift malam = jam_pulang < jam_masuk.
-- =========================================================
create or replace function public.absen_masuk()
returns public.absensi
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_lokal timestamp := now() at time zone 'Asia/Jakarta';
  v_tanggal date := (now() at time zone 'Asia/Jakarta')::date;
  v_shift public.shift;
  v_telat int := 0;
  v_selisih int;
  v_hasil public.absensi;
begin
  if v_uid is null then
    raise exception 'Belum login';
  end if;

  select s.* into v_shift
  from public.karyawan k
  join public.shift s on s.id = k.shift_id
  where k.id = v_uid;

  if found then
    -- Shift malam & sekarang udah lewat tengah malam -> ini shift yang mulai KEMARIN
    if v_shift.jam_pulang < v_shift.jam_masuk and v_lokal::time < v_shift.jam_pulang then
      v_tanggal := v_tanggal - 1;
    end if;

    -- selisih menit dari jam mulai shift (negatif = datang lebih awal)
    v_selisih := floor(extract(epoch from (v_lokal - (v_tanggal + v_shift.jam_masuk))) / 60)::int;
    if v_selisih > v_shift.toleransi_menit then
      v_telat := v_selisih;
    end if;
  end if;

  insert into public.absensi (karyawan_id, tanggal, jam_masuk, status, menit_telat)
  values (v_uid, v_tanggal, now(), case when v_telat > 0 then 'telat' else 'hadir' end, v_telat)
  on conflict (karyawan_id, tanggal) do nothing
  returning * into v_hasil;

  if v_hasil.id is null then
    raise exception 'Kamu udah absen masuk buat shift ini';
  end if;

  return v_hasil;
end;
$$;

create or replace function public.absen_pulang()
returns public.absensi
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_lokal timestamp := now() at time zone 'Asia/Jakarta';
  v_hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
  v_shift public.shift;
  v_malam boolean := false;
  v_absen public.absensi;
  v_selesai timestamp;
  v_lembur int := 0;
  v_hasil public.absensi;
begin
  if v_uid is null then
    raise exception 'Belum login';
  end if;

  select s.* into v_shift
  from public.karyawan k
  join public.shift s on s.id = k.shift_id
  where k.id = v_uid;
  v_malam := found and v_shift.jam_pulang < v_shift.jam_masuk;

  -- Absen yang masih "buka": hari ini, atau kemarin kalau shift malam
  select a.* into v_absen
  from public.absensi a
  where a.karyawan_id = v_uid
    and a.jam_pulang is null
    and (a.tanggal = v_hari_ini or (v_malam and a.tanggal = v_hari_ini - 1))
  order by a.tanggal desc
  limit 1;

  if v_absen.id is null then
    raise exception 'Belum absen masuk, atau udah absen pulang';
  end if;

  if v_shift.id is not null then
    v_selesai := v_absen.tanggal + v_shift.jam_pulang;
    if v_malam then
      v_selesai := v_selesai + interval '1 day';
    end if;
    v_lembur := greatest(0, floor(extract(epoch from (v_lokal - v_selesai)) / 60)::int);
  end if;

  update public.absensi
  set jam_pulang = now(), menit_lembur = v_lembur
  where id = v_absen.id
  returning * into v_hasil;

  return v_hasil;
end;
$$;

-- create or replace ngereset izin? Nggak, tapi ditegasin ulang biar jelas.
revoke execute on function public.absen_masuk() from public, anon;
revoke execute on function public.absen_pulang() from public, anon;
grant execute on function public.absen_masuk() to authenticated;
grant execute on function public.absen_pulang() to authenticated;
