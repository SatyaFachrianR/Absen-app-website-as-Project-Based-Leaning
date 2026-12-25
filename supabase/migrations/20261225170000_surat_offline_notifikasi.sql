-- Foto surat dokter, absen offline, dan notifikasi HP.

-- =========================================================
-- 1. Foto surat dokter
--    Filenya di Supabase Storage (bucket private), tabel cuma nyimpen alamat filenya.
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('surat-dokter', 'surat-dokter', false, 5242880, '{image/jpeg}') -- maks 5 MB
on conflict (id) do nothing;

alter table public.pengajuan add column surat_path text;
create index pengajuan_surat_path_idx on public.pengajuan(surat_path) where surat_path is not null;

-- Alamat file = {id karyawan}/{nama acak}.jpg. Folder pertama nentuin siapa pemiliknya.
create policy "upload surat ke folder sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'surat-dokter' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "baca surat: sendiri atau admin" on storage.objects for select to authenticated
  using (bucket_id = 'surat-dokter'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
-- Boleh hapus kalau belum nempel ke pengajuan (dipakai kalau pengajuannya gagal kekirim)
create policy "hapus surat sendiri yang nggak kepakai" on storage.objects for delete to authenticated
  using (bucket_id = 'surat-dokter' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.pengajuan p where p.surat_path = objects.name));

drop policy "karyawan bikin pengajuan sendiri" on public.pengajuan;
create policy "karyawan bikin pengajuan sendiri" on public.pengajuan
  for insert to authenticated
  with check (
    (select auth.uid()) = karyawan_id and status = 'pending'
    -- nggak bisa nempelin surat punya orang lain
    and (surat_path is null or (jenis = 'sakit' and split_part(surat_path, '/', 1) = (select auth.uid())::text))
  );

-- =========================================================
-- 2. Absen offline
--    Jamnya dari HP, jadi bisa diakalin. Makanya jam masuk offline harus dicek admin.
-- =========================================================
alter table public.absensi
  add column masuk_diterima_pada timestamptz,   -- null = absen online biasa
  add column masuk_selisih_hp_menit integer,    -- jam HP dikurangi jam server, waktu dikirim
  add column offline_status text check (offline_status in ('pending', 'ok', 'tolak')),
  add column pulang_diterima_pada timestamptz,
  add constraint absensi_offline_punya_status check ((masuk_diterima_pada is null) = (offline_status is null));

-- Sama kayak tanggal_shift_sekarang, tapi buat waktu kapan aja
create function private.tanggal_shift_pada(p_karyawan uuid, p_waktu timestamptz) returns date
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_hari date := (p_waktu at time zone 'Asia/Jakarta')::date;
  v_shift public.shift := private.shift_tanggal(p_karyawan, v_hari - 1);
begin
  if v_shift.jam_pulang < v_shift.jam_masuk
     and private.hari_kerja(v_shift, v_hari - 1)
     and p_waktu < private.selesai_shift(v_shift, v_hari - 1) then
    return v_hari - 1;
  end if;
  return v_hari;
end;
$$;
create or replace function private.tanggal_shift_sekarang(p_karyawan uuid) returns date
language sql stable security definer set search_path = ''
as $$ select private.tanggal_shift_pada(p_karyawan, now()) $$;

-- Isi absen_masuk yang lama dipindah ke sini, biar online & offline pakai aturan yang SAMA.
-- p_offline = false: p_waktu itu now(). true: jam dari HP yang udah dikoreksi.
create function private.catat_masuk(p_uid uuid, p_waktu timestamptz, p_lat double precision, p_lng double precision,
  p_offline boolean, p_selisih integer default null) returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_tanggal date;
  v_shift public.shift;
  v_telat int;
  v_lokasi record;
  v_hasil public.absensi;
begin
  perform private.tutup_absen_terlewat(p_uid);
  v_tanggal := private.tanggal_shift_pada(p_uid, p_waktu);

  -- Kiriman ulang (jawaban server yang pertama ilang di jalan) -> balikin yang udah ada, jangan error
  if p_offline then
    select a.* into v_hasil from public.absensi a where a.karyawan_id = p_uid and a.tanggal = v_tanggal;
    if v_hasil.id is not null then return v_hasil; end if;
  end if;

  if exists (select 1 from public.absensi where karyawan_id = p_uid and tanggal <= v_tanggal
             and jam_masuk is not null and jam_pulang is null) then
    raise exception 'Kamu masih punya absen yang belum pulang';
  end if;

  v_shift := private.shift_tanggal(p_uid, v_tanggal);
  if v_shift.id is null then raise exception 'Kamu belum punya shift, hubungi PIC outlet'; end if;
  v_telat := private.hitung_telat(v_shift, v_tanggal, p_waktu);
  select * into v_lokasi from private.cek_lokasi(p_uid, p_lat, p_lng);

  insert into public.absensi (karyawan_id, tanggal, shift_id, jam_masuk, status, menit_telat,
                              lat, lng, jarak_masuk_meter, di_luar_radius,
                              masuk_diterima_pada, masuk_selisih_hp_menit, offline_status)
  values (p_uid, v_tanggal, v_shift.id, p_waktu, case when v_telat > 0 then 'telat' else 'hadir' end, v_telat,
          p_lat, p_lng, v_lokasi.jarak, v_lokasi.di_luar,
          case when p_offline then now() end, p_selisih, case when p_offline then 'pending' end)
  on conflict (karyawan_id, tanggal) do nothing
  returning * into v_hasil;

  if v_hasil.id is null then raise exception 'Kamu udah absen masuk buat shift ini'; end if;
  return v_hasil;
end;
$$;

create function private.catat_pulang(p_uid uuid, p_waktu timestamptz, p_lat double precision, p_lng double precision,
  p_offline boolean) returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_absen public.absensi;
  v_shift public.shift;
  v_lembur int;
  v_lokasi record;
  v_hasil public.absensi;
begin
  perform private.tutup_absen_terlewat(p_uid);

  -- Offline: yang keburu ditutup otomatis boleh ditimpa jam pulang aslinya
  select a.* into v_absen
  from public.absensi a join public.shift s on s.id = a.shift_id cross join public.pengaturan p
  where a.karyawan_id = p_uid and a.jam_masuk <= p_waktu
    and (a.jam_pulang is null or (p_offline and a.tutup_otomatis))
    and p_waktu <= private.selesai_shift(s, a.tanggal) + make_interval(hours => p.batas_pulang_jam)
  order by a.tanggal desc limit 1
  for update of a; -- kunci barisnya, biar klik dobel nggak nyimpen dua kali

  if v_absen.id is null then
    if p_offline then -- kiriman ulang: udah kecatat sebelumnya
      select a.* into v_absen from public.absensi a
      where a.karyawan_id = p_uid and a.jam_pulang is not null
        and p_waktu between a.jam_masuk and a.jam_masuk + interval '1 day'
      order by a.tanggal desc limit 1;
      if v_absen.id is not null then return v_absen; end if;
    end if;
    raise exception 'Belum absen masuk, atau udah absen pulang';
  end if;

  select s.* into v_shift from public.shift s where s.id = v_absen.shift_id;
  v_lembur := private.hitung_lembur(v_shift, v_absen.tanggal, v_absen.jam_masuk, p_waktu);
  select * into v_lokasi from private.cek_lokasi(p_uid, p_lat, p_lng);

  update public.absensi
  set jam_pulang = p_waktu,
      menit_lembur = v_lembur,
      lembur_status = case when v_lembur > 0 then 'pending' end,
      lat_pulang = p_lat, lng_pulang = p_lng, jarak_pulang_meter = v_lokasi.jarak,
      di_luar_radius = di_luar_radius or v_lokasi.di_luar,
      tutup_otomatis = false,
      pulang_diterima_pada = case when p_offline then now() end
  where id = v_absen.id
  returning * into v_hasil;
  return v_hasil;
end;
$$;

create or replace function public.absen_masuk(p_lat double precision default null, p_lng double precision default null)
returns public.absensi
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  return private.catat_masuk(auth.uid(), now(), p_lat, p_lng, false);
end;
$$;

create or replace function public.absen_pulang(p_lat double precision default null, p_lng double precision default null)
returns public.absensi
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  return private.catat_pulang(auth.uid(), now(), p_lat, p_lng, false);
end;
$$;

-- p_waktu  = jam HP waktu tombolnya ditekan
-- p_jam_hp = jam HP SEKARANG, waktu datanya dikirim
-- Jam HP lebih cepet 10 menit dari server -> p_waktu dimundurin 10 menit juga.
create function public.kirim_absen_offline(p_jenis text, p_waktu timestamptz, p_jam_hp timestamptz,
  p_lat double precision default null, p_lng double precision default null) returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_selisih interval := p_jam_hp - now();
  v_waktu timestamptz := least(p_waktu - v_selisih, now());
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if p_jenis is null or p_jenis not in ('masuk', 'pulang') or v_waktu is null or p_waktu > p_jam_hp then
    raise exception 'Data absen offline nggak valid';
  end if;
  if v_waktu < now() - interval '2 days' then
    raise exception 'Absen offline maksimal 2 hari. Minta admin koreksi absen kamu';
  end if;
  if p_jenis = 'masuk' then
    return private.catat_masuk(auth.uid(), v_waktu, p_lat, p_lng, true, round(extract(epoch from v_selisih) / 60)::int);
  end if;
  return private.catat_pulang(auth.uid(), v_waktu, p_lat, p_lng, true);
end;
$$;

-- Keputusan admin. Ditolak = jam masuknya dianggap jam waktu datanya nyampe server.
create function public.putuskan_offline(p_id bigint, p_status text) returns public.absensi
language plpgsql security definer set search_path = ''
as $$
declare
  v_absen public.absensi;
  v_shift public.shift;
  v_telat int;
  v_lembur int;
begin
  if not private.is_admin() then raise exception 'Cuma admin yang boleh'; end if;
  if p_status is null or p_status not in ('ok', 'tolak') then raise exception 'Keputusan nggak valid'; end if;

  select a.* into v_absen from public.absensi a where a.id = p_id and a.offline_status = 'pending' for update;
  if v_absen.id is null then raise exception 'Absen offline ini udah diputus'; end if;

  if p_status = 'tolak' then
    select s.* into v_shift from public.shift s where s.id = v_absen.shift_id;
    v_absen.jam_masuk := least(v_absen.masuk_diterima_pada, v_absen.jam_pulang); -- least() ngabaiin null
    v_telat := private.hitung_telat(v_shift, v_absen.tanggal, v_absen.jam_masuk);
    v_lembur := case when v_absen.jam_pulang is null or v_absen.tutup_otomatis then 0
      else private.hitung_lembur(v_shift, v_absen.tanggal, v_absen.jam_masuk, v_absen.jam_pulang) end;
    update public.absensi set
      jam_masuk = v_absen.jam_masuk, menit_telat = v_telat,
      status = case when v_telat > 0 then 'telat' else 'hadir' end,
      menit_lembur = v_lembur,
      lembur_status = case when v_lembur = 0 then null when v_lembur = menit_lembur then lembur_status else 'pending' end
    where id = p_id;
  end if;

  update public.absensi set offline_status = p_status where id = p_id returning * into v_absen;
  return v_absen;
end;
$$;

-- Kolom hasilnya nambah, jadi harus dihapus dulu baru dibikin ulang
drop function public.kalender(uuid, date, date);
create function public.kalender(p_karyawan uuid, p_dari date, p_sampai date)
returns table (
  tanggal date, status text, jenis text, keterangan text, shift_nama text, absensi_id bigint,
  jam_masuk timestamptz, jam_pulang timestamptz, menit_telat integer, menit_lembur integer,
  lembur_status text, jarak_masuk_meter integer, jarak_pulang_meter integer,
  di_luar_radius boolean, tutup_otomatis boolean, catatan_koreksi text,
  offline_status text, pulang_offline boolean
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
      coalesce(a.di_luar_radius, false), coalesce(a.tutup_otomatis, false), a.catatan_koreksi,
      a.offline_status, a.pulang_diterima_pada is not null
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

create or replace function public.koreksi_absen(p_karyawan uuid, p_tanggal date, p_masuk time, p_pulang time, p_alasan text)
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
    tutup_otomatis = false, catatan_koreksi = excluded.catatan_koreksi,
    -- jamnya udah dipastiin admin, jadi tanda offline-nya dicabut
    masuk_diterima_pada = null, masuk_selisih_hp_menit = null, offline_status = null, pulang_diterima_pada = null
  returning * into v_hasil;

  insert into public.koreksi_absen_log (absensi_id, admin_id, data_lama, data_baru, alasan)
  values (v_hasil.id, auth.uid(), case when v_lama.id is null then null else to_jsonb(v_lama) end, to_jsonb(v_hasil), trim(p_alasan));
  return v_hasil;
end;
$$;

-- =========================================================
-- 3. Notifikasi HP
--    Pola "outbox": database cuma NULIS notifikasi ke tabel. Yang ngirim server Next,
--    dipicu tiap menit. Kalau pengirimnya lagi mati, absen & pengajuan tetap jalan.
-- =========================================================

-- 1 baris = 1 HP/browser yang nyalain notifikasi
create table public.push_langganan (
  -- Server bakal ngirim request ke alamat ini, jadi cuma boleh server push resmi browser.
  -- Kalau bebas, user bisa nyuruh server kita nembak alamat mana aja (serangan SSRF).
  endpoint text primary key check (
    length(endpoint) < 1000 and
    endpoint ~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)/'
  ),
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200), -- kunci buat ngenkripsi isi notifikasi
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
create index push_langganan_karyawan_id_idx on public.push_langganan(karyawan_id);

create table public.notifikasi (
  id bigint generated always as identity primary key,
  karyawan_id uuid not null references public.karyawan(id) on delete cascade,
  judul text not null,
  isi text not null,
  alamat text not null default '/home', -- halaman yang kebuka pas notifikasinya ditekan
  kunci text unique,                    -- biar pengingat yang sama nggak dibikin 2 kali
  created_at timestamptz not null default now(),
  dikirim_pada timestamptz
);
create index notifikasi_karyawan_id_idx on public.notifikasi(karyawan_id);
create index notifikasi_belum_dikirim_idx on public.notifikasi(id) where dikirim_pada is null;

alter table public.push_langganan enable row level security;
alter table public.notifikasi enable row level security;
revoke all on public.push_langganan, public.notifikasi from anon, authenticated;
grant all on public.push_langganan, public.notifikasi to service_role;
grant select, delete on public.push_langganan to authenticated;
create policy "baca langganan sendiri" on public.push_langganan for select to authenticated using ((select auth.uid()) = karyawan_id);
create policy "hapus langganan sendiri" on public.push_langganan for delete to authenticated using ((select auth.uid()) = karyawan_id);

-- HP dipakai gantian -> langganannya pindah ke yang terakhir nyalain
create function public.simpan_langganan(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  insert into public.push_langganan (endpoint, karyawan_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set karyawan_id = excluded.karyawan_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

-- Tulis 1 notifikasi. Orangnya nggak nyalain notifikasi -> dilewatin.
create function private.tulis_notif(p_karyawan uuid, p_judul text, p_isi text, p_alamat text, p_kunci text default null) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notifikasi (karyawan_id, judul, isi, alamat, kunci)
  select p_karyawan, p_judul, p_isi, p_alamat, p_kunci
  where exists (select 1 from public.push_langganan l where l.karyawan_id = p_karyawan)
  on conflict (kunci) do nothing
$$;

create function private.tulis_notif_admin(p_dari uuid, p_judul text, p_isi text) returns void
language sql security definer set search_path = ''
as $$
  select private.tulis_notif(k.id, p_judul, p_isi, '/admin')
  from public.karyawan k where k.role = 'admin' and k.id <> p_dari
$$;

-- Isinya sengaja nggak nyebut sakit/alasannya: notifikasi kebaca di layar terkunci.
create function private.notif_pengajuan() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.tulis_notif_admin(new.karyawan_id, 'Pengajuan baru',
      (select nama from public.karyawan where id = new.karyawan_id) || ' nunggu keputusan kamu.');
  elsif new.status <> old.status and new.status <> 'pending' then
    perform private.tulis_notif(new.karyawan_id, 'Pengajuan ' || case new.status when 'ok' then 'disetujui' else 'ditolak' end,
      'Tanggal ' || to_char(new.tgl_mulai, 'DD-MM-YYYY') || '. Tekan buat lihat.', '/pengajuan');
  end if;
  return null;
end;
$$;
create trigger notif_pengajuan after insert or update of status on public.pengajuan
  for each row execute function private.notif_pengajuan();

create function private.notif_absensi() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_nama text := (select nama from public.karyawan where id = new.karyawan_id);
begin
  if new.lembur_status = 'pending' and (tg_op = 'INSERT' or old.lembur_status is distinct from 'pending') then
    perform private.tulis_notif_admin(new.karyawan_id, 'Lembur nunggu keputusan', v_nama || ' lembur ' || new.menit_lembur || ' menit.');
  elsif tg_op = 'UPDATE' and new.lembur_status in ('ok', 'tolak') and old.lembur_status is distinct from new.lembur_status then
    perform private.tulis_notif(new.karyawan_id, 'Lembur ' || case new.lembur_status when 'ok' then 'disetujui' else 'ditolak' end,
      new.menit_lembur || ' menit, tanggal ' || to_char(new.tanggal, 'DD-MM-YYYY') || '.', '/riwayat?filter=lembur');
  end if;
  if new.offline_status = 'pending' and (tg_op = 'INSERT' or old.offline_status is distinct from 'pending') then
    perform private.tulis_notif_admin(new.karyawan_id, 'Absen offline perlu dicek', v_nama || ' absen waktu nggak ada internet.');
  end if;
  return null;
end;
$$;
create trigger notif_absensi after insert or update of lembur_status, offline_status on public.absensi
  for each row execute function private.notif_absensi();

-- Pengingat absen, dipanggil tiap menit. "kunci" bikin tiap orang cuma diingetin sekali per shift.
create function private.buat_pengingat() returns void
language sql security definer set search_path = ''
as $$
  -- Masuk: dari 15 menit sebelum shift sampai 15 menit sesudahnya, kalau belum absen & nggak izin
  select private.tulis_notif(k.id, 'Jangan lupa absen masuk',
    (s).nama || ' mulai jam ' || to_char((s).jam_masuk, 'HH24:MI') || '.', '/absen', 'masuk:' || k.id || ':' || h.t)
  from (select distinct karyawan_id as id from public.push_langganan) k
  cross join (select private.hari_ini() as t) h
  cross join lateral private.shift_tanggal(k.id, h.t) s
  where private.hari_kerja(s, h.t)
    and now() between private.mulai_shift(s, h.t) - interval '15 minutes' and private.mulai_shift(s, h.t) + interval '15 minutes'
    and not exists (select 1 from public.absensi a where a.karyawan_id = k.id and a.tanggal = h.t)
    and not exists (select 1 from public.pengajuan p where p.karyawan_id = k.id and p.status = 'ok' and h.t between p.tgl_mulai and p.tgl_selesai);

  -- Pulang: 5 menit sampai 1 jam setelah shift selesai, kalau absennya masih kebuka
  select private.tulis_notif(a.karyawan_id, 'Jangan lupa absen pulang', s.nama || ' udah selesai.', '/absen', 'pulang:' || a.id)
  from public.absensi a join public.shift s on s.id = a.shift_id
  where a.jam_masuk is not null and a.jam_pulang is null
    and now() between private.selesai_shift(s, a.tanggal) + interval '5 minutes' and private.selesai_shift(s, a.tanggal) + interval '1 hour';
$$;

-- Dipanggil server Next: ambil yang belum dikirim + alamat HP-nya, sekaligus tandain terkirim.
-- skip locked = 2 pengirim yang jalan barengan nggak bakal ngambil baris yang sama.
-- Yang umurnya lewat 1 jam dilewatin: pengingat basi lebih ganggu daripada nggak ada.
create function public.ambil_notifikasi()
returns table (endpoint text, p256dh text, auth text, judul text, isi text, alamat text)
language sql security definer set search_path = ''
as $$
  with diambil as (
    update public.notifikasi n set dikirim_pada = now()
    where n.id in (
      select x.id from public.notifikasi x
      where x.dikirim_pada is null and x.created_at > now() - interval '1 hour'
      order by x.id limit 100 for update skip locked
    )
    returning n.karyawan_id, n.judul, n.isi, n.alamat
  )
  select l.endpoint, l.p256dh, l.auth, d.judul, d.isi, d.alamat
  from diambil d join public.push_langganan l on l.karyawan_id = d.karyawan_id
$$;

-- =========================================================
-- 4. GRANT function
-- =========================================================
revoke execute on function
  private.tanggal_shift_pada(uuid, timestamptz),
  private.catat_masuk(uuid, timestamptz, double precision, double precision, boolean, integer),
  private.catat_pulang(uuid, timestamptz, double precision, double precision, boolean),
  private.tulis_notif(uuid, text, text, text, text), private.tulis_notif_admin(uuid, text, text),
  private.notif_pengajuan(), private.notif_absensi(), private.buat_pengingat()
  from public, anon, authenticated;

revoke execute on function
  public.kirim_absen_offline(text, timestamptz, timestamptz, double precision, double precision),
  public.putuskan_offline(bigint, text), public.kalender(uuid, date, date), public.simpan_langganan(text, text, text),
  public.ambil_notifikasi()
  from public, anon, authenticated;
grant execute on function
  public.kirim_absen_offline(text, timestamptz, timestamptz, double precision, double precision),
  public.putuskan_offline(bigint, text), public.kalender(uuid, date, date), public.simpan_langganan(text, text, text)
  to authenticated;
-- Isinya alamat push SEMUA orang -> cuma server (secret key) yang boleh
grant execute on function public.ambil_notifikasi() to service_role;
