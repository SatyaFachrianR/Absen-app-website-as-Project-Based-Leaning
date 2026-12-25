import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../src/lib/rekap.js'
import * as W from '../src/lib/waktu.js'
import { rapihinTelepon } from '../src/lib/telepon.js'
import { buatCsv } from '../src/lib/csv.js'
import { formatRupiah } from '../src/lib/uang.js'

test('waktu & bulan', () => {
  assert.equal(W.formatJam('2026-12-01T00:02:00Z'), '07:02')
  assert.equal(W.formatTanggal('2026-12-07'), 'Sen, 7 Des 2026')
  assert.equal(W.formatDurasi(485), '8j 5m')
  assert.deepEqual(W.rentangBulan('2028-02'), { awal: '2028-02-01', akhir: '2028-02-29' }) // tahun kabisat
  assert.equal(W.geserBulan('2026-01', -1), '2025-12')
  assert.equal(W.geserBulan('2026-12', 1), '2027-01')
  assert.equal(W.cekBulan('2026-11'), '2026-11')
  for (const ngaco of ['9999-01', '2026-13', "'; drop table", undefined]) assert.equal(W.cekBulan(ngaco), W.bulanIni())
})

test('tanggal & jam kerja', () => {
  assert.equal(R.hitungMenitKerja({ jam_masuk: '2026-12-01T00:00:00Z', jam_pulang: '2026-12-01T08:05:00Z' }), 485)
  assert.equal(R.hitungMenitKerja(undefined), 0)
  assert.equal(R.hitungJumlahHari('2026-12-02', '2026-12-04'), 3)
  assert.equal(R.geserTanggal('2026-12-31', 1), '2027-01-01')
  assert.equal(R.seninMinggu('2026-12-25'), '2026-12-21') // Jumat
  assert.equal(R.seninMinggu('2026-12-21'), '2026-12-21') // Senin
  assert.equal(R.seninMinggu('2026-12-27'), '2026-12-21') // Minggu
})

test('rotasi shift muter & lanjut dari minggu ke minggu', () => {
  assert.equal(R.shiftBerikutnya(3, [1, 2, 3]), 1)
  const baris = R.susunRotasi({ jadwal: { rina: 1, budi: 2 }, daftarShiftId: [1, 2], mulai: '2026-12-21', jumlahMinggu: 2 })
  assert.deepEqual(baris.map((b) => `${b.minggu_mulai} ${b.karyawan_id} ${b.shift_id}`), [
    '2026-12-28 rina 2', '2026-12-28 budi 1', '2027-01-04 rina 1', '2027-01-04 budi 2',
  ])
})

test('pengingat absen', () => {
  const status = { tanggal: '2026-12-01', shift: { jam_masuk: '07:00:00' }, absen: null, hari_kerja: true }
  const jam = (j) => new Date(`2026-12-01T${j}:00+07:00`)
  assert.equal(R.pesanPengingat(status, jam('06:29')), '')
  assert.match(R.pesanPengingat(status, jam('06:45')), /15 menit lagi/)
  assert.match(R.pesanPengingat(status, jam('07:10')), /belum absen/)
  assert.equal(R.pesanPengingat({ ...status, absen: {} }, jam('07:10')), '')
  assert.equal(R.pesanPengingat({ ...status, hari_kerja: false }, jam('07:10')), '')
})

test('nomor HP dirapihin ke format 62', () => {
  for (const t of ['0812-3456-7890', '+62 812 3456 7890', '6281234567890', '81234567890']) assert.equal(rapihinTelepon(t), '6281234567890')
  for (const t of ['', '123', 'rina@tes.id', null]) assert.equal(rapihinTelepon(t), null)
})

test('CSV: pemisah, kutip, dan rumus Excel dijinakin', () => {
  const csv = buatCsv([['Nama', (b) => b.nama], ['Total', (b) => b.total]], [{ nama: 'Rina; "R"', total: -5 }, { nama: '=1+1', total: 0 }])
  assert.equal(csv, 'Nama;Total\r\n"Rina; ""R""";-5\r\n\'=1+1;0')
})

test('rupiah', () => assert.equal(formatRupiah('150000.00'), 'Rp 150.000'))
