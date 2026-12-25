-- =========================================================
-- 1. Data awal: 1 kantor + 2 shift (v1 baru 1 outlet)
-- =========================================================
insert into public.kantor (nama, latitude, longitude, radius_meter)
values ('Outlet Kemang', -6.2607, 106.8136, 100);

insert into public.shift (nama, jam_masuk, jam_pulang, toleransi_menit)
values ('Shift Pagi', '07:00', '15:00', 5),
       ('Shift Siang', '15:00', '23:00', 5);

-- =========================================================
-- 2. Trigger: tiap ada akun baru di auth.users,
--    otomatis bikin baris di public.karyawan
-- =========================================================
create or replace function public.buat_karyawan_baru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.karyawan (id, nama, email, kantor_id, shift_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', split_part(new.email, '@', 1)),
    new.email,
    (select id from public.kantor order by id limit 1),
    (select id from public.shift order by id limit 1)
  );
  return new;
end;
$$;

create trigger saat_user_baru_daftar
  after insert on auth.users
  for each row execute function public.buat_karyawan_baru();

-- function trigger bukan buat dipanggil lewat API
revoke execute on function public.buat_karyawan_baru() from public, anon, authenticated;

-- =========================================================
-- 3. RLS tambahan: karyawan boleh bikin pengajuan sendiri (status harus pending)
-- =========================================================
create policy "karyawan bikin pengajuan sendiri" on public.pengajuan
  for insert to authenticated
  with check ((select auth.uid()) = karyawan_id and status = 'pending');

-- =========================================================
-- 4. Function absen (RPC). Jam diambil dari SERVER, bukan dari HP.
--    Tabel absensi sengaja NGGAK punya policy insert/update,
--    jadi satu-satunya cara nulis absen ya lewat 2 function ini.
-- =========================================================
create or replace function public.absen_masuk()
returns public.absensi
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sekarang timestamptz := now();
  v_lokal timestamp := now() at time zone 'Asia/Jakarta';
  v_shift public.shift;
  v_selisih int := 0;
  v_telat int := 0;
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
    -- selisih menit dari jam masuk shift (negatif = datang lebih awal)
    v_selisih := floor(extract(epoch from (v_lokal::time - v_shift.jam_masuk)) / 60)::int;
    if v_selisih > v_shift.toleransi_menit then
      v_telat := v_selisih;
    end if;
  end if;

  insert into public.absensi (karyawan_id, tanggal, jam_masuk, status, menit_telat)
  values (
    v_uid,
    v_lokal::date,
    v_sekarang,
    case when v_telat > 0 then 'telat' else 'hadir' end,
    v_telat
  )
  on conflict (karyawan_id, tanggal) do nothing
  returning * into v_hasil;

  if v_hasil.id is null then
    raise exception 'Kamu udah absen masuk hari ini';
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
  v_jam_pulang_shift time;
  v_lembur int := 0;
  v_hasil public.absensi;
begin
  if v_uid is null then
    raise exception 'Belum login';
  end if;

  select s.jam_pulang into v_jam_pulang_shift
  from public.karyawan k
  join public.shift s on s.id = k.shift_id
  where k.id = v_uid;

  if v_jam_pulang_shift is not null then
    v_lembur := greatest(0, floor(extract(epoch from (v_lokal::time - v_jam_pulang_shift)) / 60)::int);
  end if;

  update public.absensi
  set jam_pulang = now(), menit_lembur = v_lembur
  where karyawan_id = v_uid
    and tanggal = v_lokal::date
    and jam_pulang is null
  returning * into v_hasil;

  if v_hasil.id is null then
    raise exception 'Belum absen masuk, atau udah absen pulang hari ini';
  end if;

  return v_hasil;
end;
$$;

-- Cuma user yang udah login yang boleh manggil
revoke execute on function public.absen_masuk() from public, anon;
revoke execute on function public.absen_pulang() from public, anon;
grant execute on function public.absen_masuk() to authenticated;
grant execute on function public.absen_pulang() to authenticated;
