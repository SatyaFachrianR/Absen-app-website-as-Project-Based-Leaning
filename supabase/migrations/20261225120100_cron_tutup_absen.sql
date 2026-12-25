-- pg_cron = penjadwal di dalam Postgres. Tiap 15 menit nutup absen yang lupa pulang.
-- Dipisah dari migration sebelumnya karena extension ini cuma ada di Supabase,
-- nggak ada di database tes lokal (PGlite).
create extension if not exists pg_cron;

select cron.schedule('tutup-absen-terlewat', '*/15 * * * *', 'select private.tutup_absen_terlewat()');
