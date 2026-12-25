-- Tiap menit: bikin pengingat, terus kalau ada notifikasi yang belum dikirim,
-- "colek" server Next (/api/notifikasi) buat ngirim.
-- Butuh pg_cron (penjadwal), pg_net (kirim HTTP dari database), dan Vault (brankas rahasia).
--
-- Migration ini aman dijalanin sebelum deploy: selama alamatnya belum diisi, nggak ada yang dikirim.
-- Setelah deploy, isi sekali lewat SQL Editor (nilainya JANGAN ditulis di repo):
--   select vault.create_secret('https://ALAMAT-APP/api/notifikasi', 'notif_url');
--   select vault.create_secret('ISI-CRON_SECRET', 'notif_rahasia');
create extension if not exists pg_net;

create function private.picu_notifikasi() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_url text := (select decrypted_secret from vault.decrypted_secrets where name = 'notif_url');
  v_rahasia text := (select decrypted_secret from vault.decrypted_secrets where name = 'notif_rahasia');
begin
  if v_url is null or v_rahasia is null then return; end if;
  perform private.buat_pengingat();
  delete from public.notifikasi where created_at < now() - interval '30 days';

  if exists (select 1 from public.notifikasi where dikirim_pada is null and created_at > now() - interval '1 hour') then
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_rahasia),
      body := '{}'::jsonb
    );
  end if;
end;
$$;
revoke execute on function private.picu_notifikasi() from public, anon, authenticated;

select cron.schedule('notifikasi', '* * * * *', 'select private.picu_notifikasi()');
