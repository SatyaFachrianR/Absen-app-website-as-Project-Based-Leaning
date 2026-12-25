import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

// Bikin database Postgres kosong di memori, terus jalanin SEMUA migration asli dari repo.
// PGlite = Postgres beneran yang jalan di dalam Node, jadi nggak perlu nyentuh Supabase.

const FOLDER = new URL('../supabase/migrations/', import.meta.url)

// Yang biasanya udah disediain Supabase, di sini dibikin versi mininya:
// role API, tabel auth.users, auth.uid(), Storage, plus jam palsu.
const TIRUAN_SUPABASE = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable
    as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable
    as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  create schema tes;
  create function tes.sekarang() returns timestamptz language sql stable
    as $$ select current_setting('tes.jam')::timestamptz $$;
  grant usage on schema public, auth, tes, storage to anon, authenticated, service_role;
  grant select, insert, delete on storage.objects to authenticated;
`

const AWAL = `select set_config('tes.jam', '2026-12-01 06:00+07', false)`

// Cetakan: semua migration dijalanin SEKALI aja, tiap tes tinggal dapet salinannya (clone).
// Jauh lebih cepet daripada ngulang semua migration di tiap tes.
async function bikinCetakan() {
  const db = new PGlite()
  await db.exec(TIRUAN_SUPABASE)
  await db.exec(AWAL)

  for (const file of readdirSync(FOLDER).sort()) {
    if (file.includes('_cron_')) continue // pg_cron cuma ada di Supabase
    // now() diganti jam palsu, biar tes bisa "pindah waktu" & hasilnya selalu sama
    const sql = readFileSync(new URL(file, FOLDER), 'utf8').replace(/\bnow\(\)/g, 'tes.sekarang()')
    await db.exec(sql)
  }
  return db
}
const cetakan = bikinCetakan()

export async function siapinDb() {
  const db = await (await cetakan).clone()
  await db.exec(AWAL) // setelan sesi nggak ikut ke-clone

  return {
    tutup: () => db.close(), // wajib tiap tes selesai, kalau nggak memorinya numpuk
    // Jalanin SQL sebagai pemilik database (nyiapin data)
    sql: (teks, isi) => db.query(teks, isi).then((h) => h.rows),
    // Atur jam palsu, contoh jam('2026-12-01 07:20') = WIB
    jam: (waktu) => db.query(`select set_config('tes.jam', $1, false)`, [waktu + '+07']),
    // Jalanin SQL sebagai user yang login: role & token diset persis kayak Supabase API
    sebagai: (userId, teks, isi) =>
      db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [userId ? JSON.stringify({ sub: userId }) : ''])
        await tx.exec(`set local role ${userId ? 'authenticated' : 'anon'}`)
        return (await tx.query(teks, isi)).rows
      }),
  }
}
