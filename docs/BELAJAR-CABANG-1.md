# Cabang 1: Bikin UI App Absen "hadir."

> **Big idea:** App absen buat karyawan outlet.
> **Cabang 1 (ini):** UI, alias tampilannya aja. Datanya masih **dummy** (data palsu buat latihan).
> **Cabang 2:** fitur beneran (kamera, GPS, izin, lembur, dll, nyontoh alur Disqon).
> **Cabang 3:** login/register beneran + API, database, auth.

Cara baca materi ini: **top-down**, artinya kita lihat gambaran besarnya dulu (app udah jadi dan bisa dibuka), baru dibongkar pelan-pelan bagian per bagian. Jadi jangan panik kalau di awal ada kode yang belum kebayang, nanti dibahas satu-satu.

---

## Roadmap Cabang 1 (target 2 hari)

| Langkah | Isi | Konsep yang dipelajari |
|---|---|---|
| 0 | Jalankan project | Node, npm, Vite, terminal |
| F | **Fundamental JavaScript** | variabel, tipe data, operator, if, function, array, object, loop, OOP singkat |
| 1 | Kenalan sama struktur folder | file, folder, import/export |
| 2 | Komponen pertama (Button, Card) | komponen, props, function |
| 3 | Styling pakai Tailwind | utility class, responsive, mobile-first |
| 4 | Tema gelap/terang | CSS variable, state, useEffect, context |
| 5 | Pindah-pindah halaman | routing, React Router, Layout |
| 6 | Halaman Splash & Login | useNavigate, form, input terkontrol |
| 7 | Halaman Home | data dummy, .map(), jam realtime |
| 8 | Halaman Absen | alur bertahap (step), kondisi if |
| 9 | Halaman Riwayat & Profil | .filter(), daftar menu |
| 10 | Tugas mandiri + push ke GitHub | latihan, git |

Tiap langkah ada **🔙 Fundamental** (dasar coding yang dipakai, nyambung ke bagian F), **🧠 Konsep**, **👀 Lihat di kode**, dan **✍️ Tugas kecil**.

---

## Tools yang gua pilihin (bisa lu ganti)

| Tool | Artinya / gunanya | Alternatif kalau mau |
|---|---|---|
| **React** | Library (kumpulan kode siap pakai) buat bikin tampilan web dari potongan-potongan kecil bernama *komponen*. | Vue, Svelte |
| **Tailwind CSS** | Framework CSS: lu ngasih gaya lewat nama class pendek, misal `bg-lime` = background lime, `p-4` = padding 16px. | CSS biasa, Bootstrap |
| **Vite** (baca: "vit") | *Build tool*, alat yang nyalain server lokal biar app bisa dibuka di browser dan otomatis refresh tiap lu save file. Cepet banget. | Create React App (udah jadul), Next.js (lebih ribet) |
| **React Router** | Library buat *routing*, yaitu ngatur "alamat X nampilin halaman Y" (`/login`, `/home`, dst). | TanStack Router |
| **Lucide React** | Kumpulan icon gratis yang tinggal dipanggil kayak komponen: `<Home />`. | React Icons, Heroicons |
| **Font Plus Jakarta Sans** | Font buatan Indonesia, modern dan gampang dibaca di HP. | Inter, Poppins |
| **JavaScript (bukan TypeScript)** | TypeScript = JavaScript plus "label tipe data". Bagus tapi nambah beban belajar, jadi kita pakai JS dulu. | TypeScript nanti di cabang 3 |

---

## Langkah 0: Jalankan project

🧠 **Konsep**
- **Terminal** = aplikasi buat ngetik perintah ke komputer (di Windows: PowerShell / Terminal, di VS Code: menu *Terminal > New Terminal*).
- **Node.js** = program yang bikin JavaScript bisa jalan di luar browser. Wajib install dari nodejs.org (pilih versi LTS = versi stabil).
- **npm** = *Node Package Manager*, "toko aplikasi"-nya JavaScript. Dipakai buat download library (React, Tailwind, dll).
- **node_modules** = folder tempat semua library hasil download. Gede banget, nggak usah dibuka, dan nggak ikut di-upload ke GitHub.

👀 **Perintah**
```bash
cd absen-app      # cd = change directory, masuk ke folder project
npm install       # download semua library yang tercatat di package.json
npm run dev       # nyalain server lokal
```
Buka alamat yang muncul (biasanya `http://localhost:5173`). **localhost** = "komputer gua sendiri", jadi app-nya cuma bisa dibuka di laptop lu.

Biar kelihatan kayak di HP: di Chrome tekan `F12` lalu klik icon HP (*Toggle device toolbar*).

✍️ **Tugas:** jalankan app-nya, coba klik semua halaman, coba tombol ☀️/🌙.

---

## Fundamental JavaScript (WAJIB dibaca sebelum Langkah 1)

Sebelum masuk React, kita beresin dulu dasar-dasar coding-nya. Semua contoh di bawah **diambil dari kode app kita sendiri**, jadi nanti pas baca kode lu bakal ngeh "oh ini yang tadi".

Cara latihan: buka Chrome, tekan `F12`, pilih tab **Console**. Console = tempat ngetik kode JavaScript dan langsung lihat hasilnya. Copy contoh di bawah, paste, tekan Enter.

### F1. Variabel = kotak berlabel buat nyimpen data

```js
const nama = 'Rina'      // const = kotak yang isinya NGGAK boleh diganti
let jarak = 24           // let   = kotak yang isinya BOLEH diganti
jarak = 30               // boleh, karena pakai let
// nama = 'Budi'         // ERROR, karena const
```
- `//` = **komentar**, catatan buat manusia. Komputer nggak baca.
- Aturan gampang: **pakai `const` terus**, ganti ke `let` cuma kalau emang mau diubah. (`var` itu cara lama, nggak usah dipakai.)
- Nama variabel nggak boleh pakai spasi, jadi pakai gaya **camelCase**: huruf pertama kata kedua dst kapital → `jarakDummy`, `lihatPassword`.

👀 Di kode: `const jarakDummy = 24` di `pages/Absen.jsx`.

### F2. Tipe data = jenis isi kotaknya

| Tipe | Contoh | Artinya |
|---|---|---|
| **String** | `'Rina'`, `"07:00"` | teks, selalu diapit tanda kutip |
| **Number** | `24`, `100`, `3.5` | angka, bisa dihitung |
| **Boolean** | `true`, `false` | cuma 2 kemungkinan: iya / nggak |
| **null** | `null` | "sengaja kosong" (misal belum absen pulang) |
| **undefined** | `undefined` | "belum dikasih nilai sama sekali" |
| **Array** | `['hadir', 'telat']` | daftar berurutan (lihat F6) |
| **Object** | `{ nama: 'Rina' }` | data berlabel (lihat F7) |

```js
typeof 'Rina'   // 'string'   → typeof = cek tipe datanya
typeof 24       // 'number'
'24' + 1        // '241'  ← awas! string + angka = teks disambung
24 + 1          // 25
```
👀 Di `data/dummy.js`: `masuk: '06:54'` (string), `radiusMeter: 100` (number), `pulang: null`.

### F3. Operator = tanda buat ngolah data

```js
// Hitung
10 + 5   10 - 5   10 * 5   10 / 5   10 % 3   // % = sisa bagi → 1

// Bandingin (hasilnya selalu boolean)
24 <= 100        // true   → kurang dari atau sama dengan
'izin' === 'izin' // true  → === sama persis (nilai DAN tipenya)
'izin' !== 'telat' // true → !== nggak sama
// Pakai === bukan ==. Yang == suka "maksa" nyamain tipe, bikin bug.

// Logika
true && false    // false → && = DAN, harus dua-duanya true
true || false    // true  → || = ATAU, salah satu true udah cukup
!true            // false → ! = KEBALIKAN
```
👀 Di `Absen.jsx`: `const dalamRadius = jarakDummy <= outlet.radiusMeter` → hasilnya `true`.

### F4. Kondisi (if / else) = "kalau... maka..."

```js
const jarak = 150
if (jarak <= 100) {
  console.log('Boleh absen')      // console.log = nampilin sesuatu di Console
} else {
  console.log('Kejauhan!')
}
```
Versi pendeknya, **ternary**: `kondisi ? kalauIya : kalauNggak`
```js
const pesan = jarak <= 100 ? 'Boleh absen' : 'Kejauhan!'
```
Dan versi "kalau iya tampilkan, kalau nggak ya udah": `kondisi && sesuatu`
```jsx
{isActive && <span>{label}</span>}   // label cuma muncul kalau menu aktif
```
Plus `??` = "kalau kiri null/undefined, pakai kanan": `r.pulang ?? '--:--'`.

👀 Di kode: `if (tahap === 'sukses')` di `Absen.jsx`, ternary `theme === 'dark' ? <Sun /> : <Moon />` di `ThemeToggle.jsx`.

### F5. Function = resep yang bisa dipakai berulang

Ini yang paling penting, jadi kita pelan-pelan.

**Bayangin resep bikin kopi.** Lu tulis langkahnya sekali. Tiap mau bikin, tinggal "panggil resepnya" dan kasih bahannya (gula berapa sendok). Hasilnya kopi.

```js
//        nama      parameter (bahan)
function bikinKopi(gula) {
  return 'Kopi dengan ' + gula + ' sendok gula'   // return = hasil jadinya
}

bikinKopi(2)   // → 'Kopi dengan 2 sendok gula'   ← "memanggil" function
bikinKopi(0)   // → 'Kopi dengan 0 sendok gula'
```
- **Parameter** = nama bahan di resep (`gula`). **Argument** = bahan aslinya pas dipanggil (`2`).
- **return** = ngasih hasil keluar. Kode setelah `return` nggak dijalanin lagi.
- Function **tanpa return** juga boleh, isinya cuma "ngerjain sesuatu" (misal pindah halaman).
- Function **didefinisikan** (ditulis resepnya) ≠ **dipanggil** (dijalanin). Tanda dipanggil = ada `()`.

**Parameter lebih dari satu + nilai default:**
```js
function sapa(nama, waktu = 'pagi') {     // kalau waktu nggak dikasih, pakai 'pagi'
  return 'Selamat ' + waktu + ', ' + nama
}
sapa('Rina')           // 'Selamat pagi, Rina'
sapa('Rina', 'sore')   // 'Selamat sore, Rina'
```

**Arrow function** = cara nulis function yang lebih pendek. Artinya sama persis:
```js
// (3 baris ini cara nulis yang beda-beda buat hal yang sama, coba satu-satu ya, jangan barengan)
function kali2(x) { return x * 2 }   // cara biasa
const kali2 = (x) => { return x * 2 } // arrow function
const kali2 = (x) => x * 2            // super pendek: kalau 1 baris, return otomatis
```

**Function bisa dikirim sebagai bahan ke function lain** (namanya *callback* = "function yang dipanggil balik nanti"). Ini sering banget di React:
```jsx
<button onClick={toggleTheme}>        // "pas diklik, panggil toggleTheme"
<button onClick={() => setTahap('preview')}>  // "pas diklik, jalankan function kecil ini"
```
⚠️ Beda penting: `onClick={toggleTheme}` (dikasih resepnya, dijalanin nanti pas klik) vs `onClick={toggleTheme()}` (langsung dijalanin saat itu juga, SALAH).

👀 Di kode: `function handleSubmit(e)` di `Login.jsx`, `function toggleTheme()` di `ThemeContext.jsx`. Dan **semua komponen React itu function**: `export default function Home() { return (...tampilan...) }`.

### F6. Array = daftar berurutan

```js
const status = ['hadir', 'telat', 'izin']
status[0]        // 'hadir'  ← urutan mulai dari 0, bukan 1!
status[2]        // 'izin'
status.length    // 3        ← jumlah isinya
```
**Method** = function yang "nempel" di suatu data, dipanggil pakai titik. Yang sering dipakai di app kita:
```js
const angka = [1, 2, 3, 4]

angka.map((x) => x * 10)        // [10, 20, 30, 40] → ubah tiap isi
angka.filter((x) => x > 2)      // [3, 4]           → saring yang cocok
angka.slice(1, 3)               // [2, 3]           → ambil potongan (dari index 1 sampai sebelum 3)
```
`.map()` dan `.filter()` itu **loop** (perulangan) versi modern. Versi klasiknya:
```js
for (let i = 0; i < angka.length; i++) {   // mulai i=0, selama i < 4, tiap putaran i nambah 1
  console.log(angka[i])
}
// sama aja kayak:
angka.forEach((x) => console.log(x))
```
Di React kita hampir selalu pakai `.map()` karena hasilnya langsung jadi daftar tampilan.

👀 Di kode: `riwayat.map(...)` di `Riwayat.jsx`, `riwayat.filter(...)`, `riwayat.slice(1, 4)` di `Home.jsx`.

### F7. Object = data berlabel (dan sedikit soal OOP)

```js
const user = {
  nama: 'Rina',          // nama = key (label), 'Rina' = value (isi)
  jabatan: 'Barista',
  umur: 22,
}
user.nama           // 'Rina'   ← ambil pakai titik
user['jabatan']     // 'Barista' ← atau pakai kurung siku (berguna kalau key-nya dari variabel)
user.umur = 23      // ganti isi
```
**Array berisi object** = bentuk data paling umum di app (dan nanti dari database juga bentuknya gini):
```js
const riwayat = [
  { id: 1, tanggal: 'Sen, 7 Des', status: 'hadir' },
  { id: 2, tanggal: 'Sab, 5 Des', status: 'telat' },
]
riwayat[1].status   // 'telat'
```
**Destructuring** = bongkar isi object/array ke variabel, biar nggak nulis `user.` terus:
```js
const { nama, jabatan } = user              // object → ambil berdasarkan nama key
const [theme, setTheme] = useState('dark')  // array  → ambil berdasarkan urutan
```
**Spread `...`** = "tumpahin semua isinya": `{...rest}` di `Button.jsx` artinya semua props sisanya diteruskan ke `<button>`.

**Soal OOP** (*Object Oriented Programming*): ini gaya ngoding yang nyatuin data + function jadi satu "benda" pakai **class**. Contoh:
```js
class Karyawan {
  constructor(nama) { this.nama = nama }   // constructor = jalan pas benda baru dibuat
  sapa() { return 'Halo ' + this.nama }    // method = function milik class
}
const rina = new Karyawan('Rina')          // new = bikin benda baru dari "cetakan" class
rina.sapa()                                // 'Halo Rina'
```
Kabar baiknya: **React modern hampir nggak pakai class**, semuanya pakai function + object biasa. Jadi lu cukup paham konsep object (data berlabel) dan method (function yang nempel di data, kayak `.map()`). Yang pernah pakai `new` di app kita cuma `new Date()` = bikin "benda tanggal" buat jam.

👀 Di kode: semua isi `data/dummy.js`, `{ children, variant = 'primary', className = '', ...rest }` di `Button.jsx`.

### F8. Template string

```js
const jam = '07:00'
'Masuk jam ' + jam       // cara lama: pakai +
`Masuk jam ${jam}`       // cara baru: backtick ` dan ${...}
```
Kepake banget buat gabungin class Tailwind: `` className={`rounded-full ${isActive ? 'bg-lime' : ''}`} ``.

### F9. Rangkuman: dari JavaScript ke React

| Fundamental | Di React jadi... |
|---|---|
| Function | **Komponen** (function yang return tampilan) |
| Parameter function | **Props** |
| Variabel yang bisa berubah | **State** (`useState`), bedanya kalau berubah tampilan ikut update |
| if / ternary / && | Nampilin atau nyembunyiin bagian tampilan |
| `.map()` | Bikin daftar tampilan dari array |
| Object | Data user, data absen, props |
| Callback | `onClick`, `onChange`, `onSubmit` |

✍️ **Tugas fundamental** (kerjain di Console browser):
1. Bikin variabel `jamMasuk = '07:00'` dan `jamAbsen = '07:12'`. Pakai `if` buat nampilin "Telat" kalau `jamAbsen > jamMasuk` (string jam format sama bisa dibandingin langsung).
2. Bikin function `hitungGaji(hariHadir, gajiPerHari)` yang return hasil kali keduanya. Coba panggil `hitungGaji(22, 120000)`.
3. Bikin array `absen` berisi 4 object `{ nama, status }`. Pakai `.filter()` buat ambil yang statusnya `'telat'`, lalu `.map()` buat ambil namanya aja.

---

## Langkah 1: Struktur folder

```
absen-app/
├─ index.html          ← satu-satunya file HTML. React "nempel" di <div id="root">
├─ package.json        ← daftar library + perintah (dev, build)
├─ vite.config.js      ← setting Vite (pasang plugin React & Tailwind)
└─ src/                ← src = source, semua kode kita di sini
   ├─ main.jsx         ← titik awal app
   ├─ App.jsx          ← peta halaman (routing)
   ├─ index.css        ← warna tema + Tailwind
   ├─ context/ThemeContext.jsx  ← pengatur mode gelap/terang
   ├─ data/dummy.js    ← data palsu
   ├─ components/      ← potongan UI yang dipakai ulang (Button, Card, ...)
   └─ pages/           ← halaman utuh (Login, Home, Absen, ...)
```

🧠 **Konsep**
- **.jsx** = file JavaScript yang boleh ditulisin "HTML" di dalamnya. "HTML" di JS ini namanya **JSX**.
- **import** = "ambil sesuatu dari file lain". **export** = "file ini ngasih sesuatu buat dipakai file lain".
  ```js
  // di Button.jsx
  export default function Button() { ... }   // "gua nyediain Button"
  // di Login.jsx
  import Button from '../components/Button.jsx'  // "gua pakai Button"
  ```
  `../` artinya "naik satu folder".

✍️ **Tugas:** buka `src/data/dummy.js`, ganti `nama: 'Rina Kartika'` jadi nama lu. Save, lihat browser berubah sendiri (ini namanya **hot reload**).

---

## Langkah 2: Komponen & function (bagian yang lu bilang masih lemah, pelan-pelan ya)

🔙 **Fundamental yang dipakai:** F5 function, F7 object & destructuring, F8 template string.

🧠 **Function itu apa?**
Function = **resep**. Lu tulis langkah-langkahnya sekali, terus bisa dipakai berkali-kali.

```js
function sapa(nama) {          // "nama" = parameter, bahan yang dikasih dari luar
  return 'Halo, ' + nama       // return = hasil yang dikembaliin
}

sapa('Rina')   // hasilnya 'Halo, Rina'
sapa('Budi')   // hasilnya 'Halo, Budi'
```

Ada juga cara nulis pendek namanya **arrow function** (function panah):
```js
const sapa = (nama) => 'Halo, ' + nama   // sama persis kayak di atas
```
Lu bakal sering lihat ini di `onClick={() => ...}`. Artinya: "pas diklik, jalankan ini".

🧠 **Komponen = function yang hasilnya tampilan**
```jsx
function Card({ children, className = '' }) {
  return <div className={`rounded-3xl ... ${className}`}>{children}</div>
}
```
- **props** (*properties*) = bahan yang dikirim ke komponen, mirip parameter di function. Ditulis kayak atribut HTML: `<Button variant="outline">`.
- `{ children, className }` = cara ngambil props satu-satu (namanya *destructuring*, "bongkar isi").
- **children** = apa pun yang ditaruh di antara tag buka & tutup: `<Card>INI children</Card>`.
- `className = ''` = nilai default, dipakai kalau props-nya nggak dikirim.
- `` `teks ${variabel}` `` = *template string*, cara nyelipin variabel ke dalam teks (pakai tanda backtick `).

👀 **Lihat di kode:** `components/Button.jsx`, `components/Card.jsx`, `components/StatusBadge.jsx`.

Kenapa dipecah jadi komponen? Biar kalau mau ganti gaya semua tombol, cukup ubah **1 file**.

✍️ **Tugas:** di `Button.jsx` tambahin variant baru `danger` (background merah, `bg-red-500 text-white`). Pakai di tombol "Keluar" di `Profil.jsx`.

---

## Langkah 3: Tailwind

🔙 **Fundamental yang dipakai:** F7 object (kamus `gaya` di `Button.jsx`), F8 template string buat gabungin class.

🧠 **Konsep**
- **Utility class** = class kecil yang cuma ngurus 1 hal. Contoh:
  - `p-4` = padding 16px · `px-5` = padding kiri-kanan · `mt-6` = margin atas
  - `rounded-3xl` = sudut membulat · `font-bold` = tebal · `text-sm` = teks kecil
  - `flex` / `grid` = cara nyusun elemen (sejajar / kotak-kotak)
  - `hover:` = gaya pas kursor di atasnya · `active:scale-[0.98]` = mengecil dikit pas ditekan
- **Mobile-first** = desain buat layar HP dulu. Kita pakai `max-w-md mx-auto` biar di laptop pun tampil selebar HP di tengah layar (karena user-nya karyawan yang pakai HP).

👀 Coba hover di VS Code: install extension **Tailwind CSS IntelliSense** biar keluar penjelasan tiap class.

✍️ **Tugas:** ubah sudut kartu di `Card.jsx` dari `rounded-3xl` ke `rounded-xl`. Lihat bedanya, terus balikin lagi kalau lebih suka yang lama.

---

## Langkah 4: Tema hitam/putih + aksen lime

🔙 **Fundamental yang dipakai:** F1 variabel, F4 if/else & ternary, F5 function `toggleTheme`, F7 destructuring `[theme, setTheme]`.

🧠 **Konsep**
1. **CSS variable** = "wadah warna" yang isinya bisa diganti. Di `index.css`:
   ```css
   :root { --bg: #F5F5F0; }   /* mode terang */
   .dark { --bg: #0A0A0A; }   /* mode gelap */
   ```
   Kalau tag `<html>` dikasih class `dark`, semua yang pakai `--bg` otomatis jadi hitam.
2. `@theme` ngedaftarin variable tadi jadi class Tailwind: `bg-bg`, `bg-surface`, `text-fg`, `text-muted`, `border-line`, `bg-lime`, `text-ink`. Jadi kita **nggak** perlu nulis `dark:` di tiap elemen.
3. **State** (`useState`) = "ingatan" komponen. Kalau state berubah, React otomatis gambar ulang tampilannya.
   ```js
   const [theme, setTheme] = useState('dark')
   //     ↑ nilainya   ↑ function buat ganti nilainya
   ```
4. **useEffect** = "kalau X berubah, kerjain Y". Di sini: kalau `theme` berubah → pasang/lepas class `dark` di `<html>` + simpan ke **localStorage** (memori kecil di browser, biar pilihan nggak hilang pas refresh).
5. **Context** = papan pengumuman global. Tanpa context, kita harus ngoper `theme` dari App → Layout → Home → ThemeToggle (ribet, namanya *prop drilling*). Dengan context, komponen mana pun tinggal `useTheme()`.

👀 **Lihat di kode:** `index.css`, `context/ThemeContext.jsx`, `components/ThemeToggle.jsx`.

🎨 Palet: hitam `#0A0A0A`, putih `#F5F5F0`, lime `#C6F432`. Lime dipakai **hemat**, cuma buat hal penting (tombol utama, menu aktif, status hadir) biar matanya langsung ke situ.

✍️ **Tugas:** ganti lime ke `#B8F400` di `index.css` (`--color-lime`). Mana yang lebih enak dilihat?

---

## Langkah 5: Routing (pindah halaman)

🔙 **Fundamental yang dipakai:** F6 array `menu` + `.map()`, F7 object di tiap item menu, F4 `&&`.

🧠 **Konsep**
- **SPA** (*Single Page Application*) = web yang sebenernya cuma 1 halaman HTML, isinya aja yang diganti-ganti JavaScript. Hasilnya pindah halaman terasa instan kayak aplikasi HP.
- **Route** = aturan "alamat → halaman". Lihat `App.jsx`:
  ```jsx
  <Route path="/home" element={<Home />} />
  ```
- **Layout** + **Outlet**: halaman Home/Absen/Riwayat/Profil dibungkus `Layout` biar semuanya punya navigasi bawah. `<Outlet />` = lubang tempat isi halaman dimasukin.
- **NavLink** = link yang tahu dirinya lagi aktif atau nggak (`isActive`), dipakai buat nge-highlight menu lime.

👀 `App.jsx`, `components/Layout.jsx`, `components/BottomNav.jsx`.

✍️ **Tugas:** bikin halaman `pages/Izin.jsx` isinya judul "Pengajuan Izin" aja, daftarin di `App.jsx` dengan path `/izin`, lalu buka `localhost:5173/izin`.

---

## Langkah 6: Splash & Login

🔙 **Fundamental yang dipakai:** F5 callback (`onChange`, `onSubmit`), F3 operator `!` dan `||`, F4 ternary.

🧠 **Konsep**
- **useNavigate** = pindah halaman lewat kode (bukan diklik). Splash pakai `setTimeout` 2 detik lalu `navigate('/login')`.
- **Fungsi cleanup** (`return () => clearTimeout(timer)`) = bersih-bersih kalau halaman ditutup sebelum timer selesai, biar nggak error.
- **Controlled input** (input terkontrol) = isi input disimpan di state:
  ```jsx
  <input value={email} onChange={(e) => setEmail(e.target.value)} />
  ```
  `e` = *event*, info tentang kejadian (ngetik). `e.target.value` = teks yang lagi diketik.
- `e.preventDefault()` = cegah form reload halaman (kebiasaan bawaan HTML).
- **Ternary** `kondisi ? A : B` = if-else versi pendek. Dipakai buat tombol 👁️ lihat password.

✍️ **Tugas:** bikin tombol **Masuk** jadi `disabled` (nggak bisa diklik) kalau email atau password masih kosong. Petunjuk: `disabled={!email || !password}`. `!` artinya "bukan/kosong", `||` artinya "atau".

---

## Langkah 7: Home

🔙 **Fundamental yang dipakai:** F6 `.map()` & `.slice()`, F7 object & `Object.entries`, F4 `??`, F7 `new Date()`.

🧠 **Konsep**
- **Array** = daftar `[a, b, c]`. **Object** = data berlabel `{ nama: 'Rina', jabatan: 'Barista' }`.
- **.map()** = ulangi buat tiap isi array dan ubah jadi tampilan. Wajib kasih `key` unik biar React nggak bingung.
  ```jsx
  {riwayat.map((r) => <Card key={r.id}>{r.tanggal}</Card>)}
  ```
- **setInterval** = jalankan sesuatu tiap X milidetik. Dipakai buat jam yang jalan tiap detik.
- `??` = "kalau kosong (null), pakai yang kanan": `r.pulang ?? '--:--'`.

✍️ **Tugas:** tambahin 1 data baru di `riwayat` (`dummy.js`) dan 1 menu baru di `menuCepat` (misal "Koreksi" pakai icon `PencilLine`, jangan lupa import-nya di `Home.jsx`).

---

## Langkah 8: Absen (dummy)

🔙 **Fundamental yang dipakai:** F2 boolean, F3 operator `<=` dan `===`, F4 if & early return.

🧠 **Konsep**
- **Alur bertahap** pakai 1 state: `'kamera' → 'preview' → 'sukses'`. Tiap tahap nampilin hal beda. Ini pola yang sering banget dipakai.
- **Early return** = `if (tahap === 'sukses') return (...)` di awal, biar kode di bawahnya nggak kebaca.
- **Radius** = jarak maksimal dari outlet (100 m). Sekarang jaraknya pura-pura `24`. Di cabang 2 diganti GPS asli pakai *Geolocation API* (fitur browser buat baca lokasi).

✍️ **Tugas:** ubah `jarakDummy` jadi `150`. Apa yang berubah? (Harusnya kartu jadi merah dan tombol Ambil Foto mati.)

---

## Langkah 9: Riwayat & Profil

🔙 **Fundamental yang dipakai:** F6 `.filter()` & `.length`, F3 `===`.

🧠 **Konsep**
- **.filter()** = saring array: `riwayat.filter((r) => r.status === 'telat')` cuma ambil yang telat.
- Data info profil disusun jadi array lalu di-`.map()`, biar nambah baris cukup nambah 1 baris data.

✍️ **Tugas:** tambahin filter `alpha` di `Riwayat.jsx` dan 1 data alpha di `dummy.js`.

---

## Langkah 10: Push ke GitHub

Nanti setelah lu kirim link repo, kita lakuin bareng:
- **Git** = alat pencatat riwayat perubahan kode (kayak "save point" di game).
- **Commit** = 1 save point. **Push** = upload save point ke GitHub.

---

## Checklist selesai Cabang 1
- [ ] App jalan di laptop
- [ ] 3 tugas fundamental (bagian F) selesai
- [ ] Ngerti bedanya component, props, state
- [ ] Bisa jelasin cara kerja mode gelap/terang
- [ ] 6 tugas kecil di atas selesai
- [ ] Kode udah di GitHub

## Kamus cepat
| Istilah | Arti singkat |
|---|---|
| Variabel | Kotak berlabel buat nyimpen data (`const`, `let`) |
| Function | Resep: dikasih bahan (parameter), ngasih hasil (return) |
| Method | Function yang nempel di data, dipanggil pakai titik (`.map()`) |
| Loop | Perulangan, ngerjain hal sama berkali-kali |
| Class / OOP | Cetakan buat bikin object yang punya data + method sendiri |
| Component | Potongan UI yang bisa dipakai ulang (function yang hasilnya tampilan) |
| Props | Bahan yang dikirim ke komponen dari luar |
| State | Ingatan komponen; berubah → tampilan ikut berubah |
| Hook | Function spesial React yang namanya diawali `use` (useState, useEffect, ...) |
| Render | Proses React ngegambar tampilan |
| Dummy | Data palsu buat latihan |
| Route | Aturan alamat → halaman |
| Context | Data global yang bisa dibaca semua komponen |
| localStorage | Memori kecil di browser, nggak hilang walau di-refresh |
| Build | Ngebungkus kode jadi file siap online (`npm run build`, hasilnya di folder `dist`) |
