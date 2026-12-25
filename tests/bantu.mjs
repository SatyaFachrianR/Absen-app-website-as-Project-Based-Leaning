import { siapinDb } from './siapin-db.mjs'

// Dipakai semua file tes database: 3 orang yang selalu ada di database tes.
export const RINA = '00000000-0000-4000-8000-000000000001'
export const BUDI = '00000000-0000-4000-8000-000000000002'
export const ADMIN = '00000000-0000-4000-8000-000000000003'

export async function siapinDbIsi() {
  const db = await siapinDb()
  for (const [id, nama] of [[RINA, 'Rina'], [BUDI, 'Budi'], [ADMIN, 'Admin']]) {
    await db.sql(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`,
      [id, nama.toLowerCase() + '@tes.id', JSON.stringify({ nama })])
  }
  await db.sql(`update karyawan set role = 'admin' where id = $1`, [ADMIN])
  return db
}
