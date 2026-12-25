import { afterEach, beforeEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { siapinDb } from './siapin-db.mjs'

const RINA = '00000000-0000-4000-8000-000000000001'
const BUDI = '00000000-0000-4000-8000-000000000002'
const ADMIN = '00000000-0000-4000-8000-000000000003'
const PAGI = 1, SIANG = 2 // dari data awal migration: 07-15 & 15-23, toleransi 5 menit
const DI_OUTLET = [-6.2607, 106.8136]

let db
// Tiap tes dapet database baru, jadi tes satu nggak ngaruh ke tes lain
beforeEach(async () => {
  db = await siapinDb()
  for (const [id, nama] of [[RINA, 'Rina'], [BUDI, 'Budi'], [ADMIN, 'Admin']]) {
    await db.sql(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`,
      [id, nama.toLowerCase() + '@tes.id', JSON.stringify({ nama })])
  }
  await db.sql(`update karyawan set role = 'admin' where id = $1`, [ADMIN])
})

afterEach(() => db.tutup())

const masuk = async (id = RINA, lokasi = []) => (await db.sebagai(id, `select * from absen_masuk($1, $2)`, [lokasi[0] ?? null, lokasi[1] ?? null]))[0]
const pulang = async (id = RINA, lokasi = []) => (await db.sebagai(id, `select * from absen_pulang($1, $2)`, [lokasi[0] ?? null, lokasi[1] ?? null]))[0]
const status = async (id = RINA) => (await db.sebagai(id, `select status_absen() s`))[0].s
const kalender = (dari, sampai, id = RINA, lihat = id) =>
  db.sebagai(id, `select *, tanggal::text as tgl from kalender($1, $2, $3)`, [lihat, dari, sampai])
const gaji = async (periode, id = RINA) => (await db.sebagai(id, `select * from rekap_gaji($1, $2)`, [periode, id]))[0]
const ajukan = (jenis, mulai, selesai, id = RINA) =>
  db.sebagai(id, `insert into pengajuan (karyawan_id, jenis, tgl_mulai, tgl_selesai, alasan) values ($1, $2, $3, $4, 'alasan tes') returning id`, [id, jenis, mulai, selesai]).then((r) => r[0].id)
const setujui = (id, sebagai = ADMIN) => db.sebagai(sebagai, `update pengajuan set status = 'ok' where id = $1 returning id`, [id])
const shiftMalam = async () => (await db.sql(`insert into shift (nama, jam_masuk, jam_pulang, toleransi_menit) values ('Malam', '22:00', '06:00', 5) returning id`))[0].id
const jadwal = (karyawan, senin, shift) => db.sql(`insert into jadwal_shift (karyawan_id, minggu_mulai, shift_id) values ($1, $2, $3)`, [karyawan, senin, shift])

describe('absen masuk & pulang', () => {
  test('tepat waktu, toleransi, dan telat', async () => {
    await db.jam('2026-12-01 07:05')
    assert.equal((await masuk()).status, 'hadir')
    await db.jam('2026-12-01 07:06')
    const budi = await masuk(BUDI)
    assert.deepEqual([budi.status, budi.menit_telat], ['telat', 6])
  })

  test('nggak bisa masuk dua kali, nggak bisa pulang tanpa masuk', async () => {
    await db.jam('2026-12-01 07:00')
    await assert.rejects(pulang(), /Belum absen masuk/)
    await masuk()
    await assert.rejects(masuk(), /belum pulang/)
    await db.jam('2026-12-01 15:00')
    await pulang()
    await assert.rejects(masuk(), /udah absen masuk/)
  })

  test('masuk di hari off nggak dihitung telat', async () => {
    await db.jam('2026-12-06 10:00') // Minggu
    assert.equal((await masuk()).menit_telat, 0)
  })

  test('shift siang boleh pulang lewat tengah malam, lemburnya bener', async () => {
    await jadwal(RINA, '2026-11-30', SIANG)
    await db.jam('2026-12-01 15:00')
    await masuk()
    await db.jam('2026-12-02 00:30')
    assert.equal((await status()).absen.jam_pulang, null)
    const a = await pulang()
    assert.deepEqual([a.menit_lembur, a.lembur_status], [90, 'pending'])
  })

  test('shift malam: masuk jam 1 pagi kehitung shift kemarin', async () => {
    await jadwal(RINA, '2026-11-30', await shiftMalam())
    await db.jam('2026-12-03 01:00')
    assert.equal((await status()).tanggal, '2026-12-02')
    assert.equal((await masuk()).menit_telat, 180)
    await db.jam('2026-12-03 06:00')
    assert.equal((await pulang()).menit_lembur, 0)
  })

  test('Senin pagi abis minggu shift malam nggak nyasar ke hari Minggu', async () => {
    await jadwal(RINA, '2026-11-30', await shiftMalam())
    await db.jam('2026-12-07 05:50') // Senin, balik ke shift pagi. Minggu bukan hari kerja.
    assert.equal((await status()).tanggal, '2026-12-07')
    assert.equal((await masuk()).status, 'hadir')
  })

  test('masuk setelah shift selesai: lembur dihitung dari jam masuk, bukan dari jam 15', async () => {
    await db.jam('2026-12-01 17:00')
    await masuk()
    await db.jam('2026-12-01 17:30')
    assert.equal((await pulang()).menit_lembur, 30)
  })
})

describe('lokasi', () => {
  test('di dalam, di luar, dan tanpa GPS', async () => {
    await db.jam('2026-12-01 07:00')
    const dalam = await masuk(RINA, DI_OUTLET)
    assert.deepEqual([dalam.jarak_masuk_meter, dalam.di_luar_radius], [0, false])
    const luar = await masuk(BUDI, [-6.2707, 106.8136]) // 0,01 derajat lintang = 1.112 meter
    assert.deepEqual([luar.jarak_masuk_meter, luar.di_luar_radius], [1112, true])
    const tanpa = await masuk(ADMIN)
    assert.deepEqual([tanpa.jarak_masuk_meter, tanpa.di_luar_radius], [null, false])
  })
  test('koordinat ngaco ditolak, tanda luar radius nggak ilang pas pulang', async () => {
    await db.jam('2026-12-01 07:00')
    await assert.rejects(masuk(RINA, [999, 0]), /nggak valid/)
    await masuk(RINA, [-6.2707, 106.8136])
    await db.jam('2026-12-01 15:00')
    assert.equal((await pulang(RINA, DI_OUTLET)).di_luar_radius, true)
  })
})

describe('lupa absen pulang', () => {
  test('ditutup di jam shift selesai tanpa lembur setelah 6 jam', async () => {
    await db.jam('2026-12-01 07:00')
    await masuk()
    await db.jam('2026-12-01 21:00')
    assert.equal((await db.sql(`select private.tutup_absen_terlewat() n`))[0].n, 0) // pas 6 jam: belum
    await db.jam('2026-12-01 21:01')
    assert.equal((await db.sql(`select private.tutup_absen_terlewat() n`))[0].n, 1)
    const [a] = await db.sql(`select tutup_otomatis, menit_lembur, (jam_pulang at time zone 'Asia/Jakarta')::text j from absensi`)
    assert.deepEqual(a, { tutup_otomatis: true, menit_lembur: 0, j: '2026-12-01 15:00:00' })
  })
  test('besoknya langsung bisa absen masuk biarpun cron belum jalan', async () => {
    await db.jam('2026-12-01 07:00')
    await masuk()
    await db.jam('2026-12-02 07:00')
    assert.equal((await status()).absen, null)
    assert.equal((await masuk()).status, 'hadir')
  })
})

describe('kalender', () => {
  test('hadir, alpha, izin, libur, hari off', async () => {
    await db.sql(`insert into libur values ('2026-12-04', 'Libur Tes')`)
    await db.jam('2026-12-01 07:00'); await masuk(); await db.jam('2026-12-01 15:00'); await pulang()
    await setujui(await ajukan('sakit', '2026-12-03', '2026-12-06'))
    await db.jam('2026-12-07 06:00')
    const isi = await kalender('2026-12-01', '2026-12-07')
    assert.deepEqual(isi.map((h) => `${h.tgl.slice(8)} ${h.jenis ?? h.status}`),
      ['05 sakit', '04 libur', '03 sakit', '02 alpha', '01 hadir']) // 06 Minggu & 07 (hari ini) nggak muncul
  })
  test('sebelum tanggal bergabung bukan alpha', async () => {
    await db.jam('2026-12-03 06:00')
    assert.deepEqual((await kalender('2026-11-01', '2026-12-02')).map((h) => h.tgl), ['2026-12-02', '2026-12-01'])
  })
  test('rotasi: shift ikut jadwal minggunya', async () => {
    await jadwal(RINA, '2026-12-07', SIANG)
    await db.jam('2026-12-16 06:00')
    const isi = Object.fromEntries((await kalender('2026-12-05', '2026-12-15')).map((h) => [h.tgl.slice(8), h.shift_nama]))
    assert.deepEqual([isi['05'], isi['07'], isi['12'], isi['14']], ['Shift Pagi', 'Shift Siang', 'Shift Siang', 'Shift Pagi'])
  })
  test('jadwal harus mulai hari Senin', async () => {
    await assert.rejects(jadwal(RINA, '2026-12-08', PAGI), /check constraint/)
  })
})

describe('gaji', () => {
  test('150rb/hari, telat 5rb/menit, lembur 25rb/jam cuma kalau disetujui', async () => {
    await db.jam('2026-12-01 07:10'); await masuk()            // telat 10 -> -50.000
    await db.jam('2026-12-01 17:00'); const a = await pulang() // lembur 120 menit
    await setujui(await ajukan('cuti', '2026-12-02', '2026-12-02')) // dibayar
    await setujui(await ajukan('izin', '2026-12-03', '2026-12-03')) // nggak dibayar
    await db.jam('2026-12-05 06:00')                                // Jumat 4 = alpha

    let g = await gaji('2026-12')
    assert.deepEqual([+g.gaji_pokok, +g.potongan_telat, +g.upah_lembur, g.menit_lembur_pending, +g.total], [300000, 50000, 0, 120, 250000])
    assert.deepEqual([g.hari_hadir, g.hari_izin_dibayar, g.hari_izin, g.hari_alpha], [1, 1, 1, 1])

    await db.sebagai(ADMIN, `update absensi set lembur_status = 'ok' where id = $1`, [a.id])
    g = await gaji('2026-12')
    assert.deepEqual([+g.upah_lembur, +g.total], [50000, 300000])
  })
  test('potongan telat mentok di upah hari itu', async () => {
    await db.jam('2026-12-01 12:00'); await masuk() // telat 300 menit = 1.500.000 kalau nggak dibatesin
    const g = await gaji('2026-12')
    assert.deepEqual([+g.potongan_telat, +g.total], [150000, 0])
  })
  test('tutup payroll: admin aja, bisa diulang, periode depan ditolak', async () => {
    await db.jam('2026-12-01 07:00'); await masuk()
    await assert.rejects(db.sebagai(RINA, `select tutup_payroll('2026-12')`), /Cuma admin/)
    await assert.rejects(db.sebagai(ADMIN, `select tutup_payroll('2027-01')`), /nggak valid/)
    for (let i = 0; i < 2; i++) await db.sebagai(ADMIN, `select tutup_payroll('2026-12')`)
    const slip = await db.sebagai(RINA, `select total from payroll`)
    assert.deepEqual(slip.map((s) => +s.total), [150000]) // cuma punya sendiri, nggak dobel
  })
  test('karyawan cuma dapet gaji sendiri, admin dapet semua', async () => {
    assert.equal((await db.sebagai(RINA, `select * from rekap_gaji('2026-12')`)).length, 1)
    assert.equal((await db.sebagai(ADMIN, `select * from rekap_gaji('2026-12')`)).length, 3)
  })
})

describe('jatah cuti', () => {
  const sisa = async (tahun) => (await db.sebagai(RINA, `select sisa_cuti($1, $2) s`, [RINA, tahun]))[0].s
  test('berkurang pas disetujui, hari Minggu nggak dihitung', async () => {
    const id = await ajukan('cuti', '2026-12-04', '2026-12-07') // Jum, Sab, (Min), Sen
    assert.equal(await sisa(2026), 12)
    await setujui(id)
    assert.equal(await sisa(2026), 9)
  })
  test('lebih dari sisa ditolak, yang pending ikut dihitung', async () => {
    await assert.rejects(ajukan('cuti', '2026-12-01', '2026-12-15'), /nggak cukup: sisa 12 hari, diajukan 13/)
    await ajukan('cuti', '2026-12-01', '2026-12-12') // 11 hari
    await assert.rejects(ajukan('cuti', '2026-12-14', '2026-12-15'), /sisa 1 hari/)
  })
  test('cuti lintas tahun motong jatah masing-masing tahun', async () => {
    await setujui(await ajukan('cuti', '2026-12-31', '2027-01-02'))
    assert.deepEqual([await sisa(2026), await sisa(2027)], [11, 10])
  })
  test('cuti cuma di hari Minggu ditolak', async () => {
    await assert.rejects(ajukan('cuti', '2026-12-06', '2026-12-06'), /Nggak ada hari kerja/)
  })
})

describe('koreksi absen', () => {
  const koreksi = (jamMasuk, jamPulang, alasan = 'HP mati', id = ADMIN, tanggal = '2026-12-01') =>
    db.sebagai(id, `select * from koreksi_absen($1, $2, $3, $4, $5)`, [RINA, tanggal, jamMasuk, jamPulang, alasan]).then((r) => r[0])
  test('ngitung ulang telat & lembur, kecatat di log', async () => {
    await db.jam('2026-12-02 08:00')
    const baru = await koreksi('07:00', '16:00')
    assert.deepEqual([baru.status, baru.menit_lembur, baru.lembur_status], ['hadir', 60, 'pending'])
    await koreksi('07:30', '15:00', 'salah ketik')
    const log = await db.sebagai(ADMIN, `select data_lama ->> 'menit_telat' lama, data_baru ->> 'menit_telat' baru from koreksi_absen_log order by id`)
    assert.deepEqual(log, [{ lama: null, baru: '0' }, { lama: '0', baru: '30' }])
    assert.equal((await db.sebagai(RINA, `select * from koreksi_absen_log`)).length, 0)
  })
  test('ditolak: bukan admin, tanpa alasan, masa depan', async () => {
    await db.jam('2026-12-01 10:00')
    await assert.rejects(koreksi('07:00', null, 'HP mati', RINA), /Cuma admin/)
    await assert.rejects(koreksi('07:00', null, ''), /Alasan/)
    await assert.rejects(koreksi('07:00', '15:00'), /masa depan/)
  })
  test('shift malam: jam 01:00 masuk & 06:00 pulang jatuh di besoknya', async () => {
    await jadwal(RINA, '2026-11-30', await shiftMalam())
    await db.jam('2026-12-05 08:00')
    const a = await koreksi('01:00', '06:00')
    assert.deepEqual([a.menit_telat, a.menit_lembur], [180, 0])
  })
})

describe('keamanan', () => {
  test('karyawan nggak bisa nulis yang bukan haknya', async () => {
    await db.jam('2026-12-01 07:00'); await masuk()
    await db.jam('2026-12-01 16:00'); await pulang()
    // Kolomnya nggak di-GRANT -> error
    await assert.rejects(db.sebagai(RINA, `update karyawan set role = 'admin'`), /permission denied/)
    await assert.rejects(db.sebagai(ADMIN, `update karyawan set role = 'admin'`), /permission denied/)
    await assert.rejects(db.sebagai(RINA, `update absensi set menit_telat = 0`), /permission denied/)
    await assert.rejects(db.sebagai(RINA, `insert into payroll (karyawan_id, periode) values ($1, '2026-12')`, [RINA]), /permission denied/)
    await assert.rejects(db.sebagai(RINA, `insert into libur values ('2026-12-09', 'Libur bohongan')`), /row-level security/)
    await assert.rejects(db.sebagai(RINA, `insert into jadwal_shift (karyawan_id, minggu_mulai, shift_id) values ($1, '2026-12-07', 2)`, [RINA]), /row-level security/)
    // Kolomnya di-GRANT buat admin -> karyawan dapet 0 baris
    for (const q of [`update karyawan set upah_harian = 999999`, `update absensi set lembur_status = 'ok'`, `update kantor set radius_meter = 9`, `update shift set toleransi_menit = 999`]) {
      assert.equal((await db.sebagai(RINA, q + ' returning id')).length, 0, q)
    }
  })
  test('karyawan nggak bisa ngintip orang lain', async () => {
    await db.jam('2026-12-05 08:00')
    assert.equal((await kalender('2026-12-01', '2026-12-04', RINA, BUDI)).length, 0)
    assert.ok((await kalender('2026-12-01', '2026-12-04', ADMIN, BUDI)).length > 0)
    assert.equal((await db.sebagai(RINA, `select * from karyawan`)).length, 1)
  })
  test('yang belum login ditolak di semua function', async () => {
    for (const q of [`absen_masuk()`, `absen_pulang()`, `status_absen()`, `kalender('${RINA}', '2026-12-01', '2026-12-02')`, `rekap_gaji('2026-12')`, `tutup_payroll('2026-12')`, `sisa_cuti('${RINA}', 2026)`]) {
      await assert.rejects(db.sebagai(null, `select ${q}`), /permission denied/, q)
    }
    await assert.rejects(db.sebagai(RINA, `select private.tutup_absen_terlewat()`), /permission denied/)
  })
  test('nomor HP: format 62, nggak boleh kembar', async () => {
    const isi = (hp, id) => db.sebagai(ADMIN, `update karyawan set telepon = $1 where id = $2 returning id`, [hp, id])
    await assert.rejects(isi('0812', RINA), /karyawan_telepon_format/)
    await isi('6281234567890', RINA)
    await assert.rejects(isi('6281234567890', BUDI), /unique/)
  })
})
