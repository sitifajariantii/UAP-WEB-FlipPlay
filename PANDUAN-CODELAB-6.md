# Codelab Modul 6 — Integrasi Frontend ke REST API Perpustakaan

Melanjutkan repository Laravel perpustakaan dari Codelab Modul 4–5. Pada codelab ini dibuat **frontend JavaScript murni** (HTML/CSS/JS, tanpa framework) yang terhubung ke backend tersebut.

## Yang dikerjakan

| Ketentuan Codelab | Implementasi | File |
|---|---|---|
| Katalog dari `GET /api/books` + loading state + pesan error | `loadBooks()` menampilkan "Memuat katalog buku…" sebelum data datang, pesan merah jika fetch gagal, plus pagination (API memakai `paginate(10)`) | `frontend/js/app.js` |
| Form tambah buku `POST /api/books`, sukses 201 & gagal 422 **per field** | Error dari `errors.title`, `errors.author`, `errors.file_path` ditulis di bawah masing-masing input, input diberi warna merah. Jika 201: form dikosongkan, katalog dimuat ulang tanpa reload halaman, buku baru disorot | `frontend/js/app.js`, `frontend/index.html` |
| Base URL terpusat + **satu fungsi `apiFetch`** | `const API_BASE_URL` hanya ditulis di satu file. GET, POST, dan DELETE semuanya lewat `apiFetch()`; token, base URL, dan pengecekan `response.ok` hanya ditulis sekali di fungsi itu | `frontend/js/config.js`, `frontend/js/api.js` |
| Tombol hapus `DELETE /api/books/{id}` dengan konfirmasi | Tiap kartu buku punya tombol **Hapus** → `confirm()`. Jika dibatalkan, fungsi berhenti sebelum `apiFetch` (tidak ada request). Jika disetujui, buku dihapus lalu katalog dimuat ulang | `frontend/js/app.js` (`deleteBook()`) |
| CORS mencakup alamat frontend | `config/cors.php` membaca `CORS_ALLOWED_ORIGINS` dari `.env` | `config/cors.php`, `.env.example` |

### Kenapa ada form login dan input cover?

Di repository Modul 5 kamu, `POST /api/books` berada di dalam grup `auth:api` (butuh token JWT) dan `file_path` wajib diisi (`StoreBookRequest`). Tanpa login, POST akan selalu ditolak 401; tanpa file cover, selalu ditolak 422. Karena itu frontend menyertakan:
- form **Masuk/Daftar** (`POST /api/auth/login` & `/register`) untuk mendapatkan token, lalu token dilampirkan sebagai `Authorization: Bearer <token>`;
- input **Cover** yang dikirim memakai `FormData`.

Endpoint `DELETE /api/books/{id}` juga berada di grup `auth:api`, jadi token yang sama dipakai untuk menghapus. Jika muncul 401/403 saat POST/DELETE, artinya token belum tersimpan atau sudah kedaluwarsa (bukan masalah CORS): keluar lalu masuk lagi.

## Struktur file baru/diubah

```
CODELAB-4-WEB-main/
├── config/cors.php                  ← BARU: allowed_origins untuk frontend
├── .env.example                     ← + CORS_ALLOWED_ORIGINS
├── app/Http/Requests/StoreBookRequest.php  ← + pesan "file_path.uploaded"
├── PANDUAN-CODELAB-6.md             ← file ini
└── frontend/                        ← BARU: folder frontend
    ├── index.html
    ├── css/style.css
    ├── js/config.js                 ← base URL API (satu-satunya tempat)
    ├── js/api.js                    ← apiFetch(): satu-satunya fetch + token + ApiError
    ├── js/app.js                    ← katalog, tambah buku, hapus buku, login
    └── .vscode/settings.json        ← Live Server port 5500
```

---

## Langkah pengerjaan di VS Code

### 1. Jalankan backend (jendela VS Code pertama)

1. **File → Open Folder** → pilih folder **`CODELAB-4-WEB-main`** itu sendiri (folder yang berisi `artisan` dan `composer.json`), **bukan** folder induknya (`Codelab_Modul_6`).
2. Buka terminal: **Terminal → New Terminal**. Pastikan prompt berakhiran `\CODELAB-4-WEB-main>`. Kalau masih di folder induk, ketik `cd CODELAB-4-WEB-main` dulu.
3. Kalau project Modul 5 sudah pernah dijalankan (sudah ada `vendor/`, `.env`, `JWT_SECRET`, database), lompat ke langkah 4. Kalau belum, ketik perintah berikut **satu per satu** (Enter, tunggu selesai, baru perintah berikutnya). Jangan tempel semuanya sekaligus.

   Windows (PowerShell, terminal default VS Code):
   ```powershell
   composer install
   Copy-Item .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   New-Item database\database.sqlite -ItemType File
   php artisan migrate --seed
   php artisan storage:link
   ```
   Linux/macOS: sama, tetapi baris 2 diganti `cp .env.example .env` dan baris 5 diganti `touch database/database.sqlite`.

   Error `Could not open input file: artisan` atau `Could not find a part of the path` artinya terminal belum berada di folder `CODELAB-4-WEB-main`.
4. Buka file `.env`, pastikan ada dua baris ini:
   ```env
   APP_URL=http://127.0.0.1:8000
   CORS_ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173
   ```
   `APP_URL` harus sama persis dengan alamat `php artisan serve`, karena `file_url` cover dibentuk dari nilai ini.
5. Pastikan file `config/cors.php` sudah ada (Laravel 12 tidak membuatnya secara default; di project ini sudah disediakan. Cara membuatnya sendiri: `php artisan config:publish cors`).
6. Bersihkan cache config lalu jalankan server:
   ```bash
   php artisan config:clear
   php artisan serve
   ```
   Biarkan terminal ini tetap terbuka. Cek di browser: `http://127.0.0.1:8000/api/books` harus menampilkan JSON.

### 2. Pasang ekstensi Live Server

Buka panel **Extensions** (`Ctrl+Shift+X`), cari **Live Server** (Ritwick Dey), klik **Install**.

### 3. Buka folder frontend di jendela VS Code KEDUA

1. **File → New Window**.
2. Di jendela baru: **File → Open Folder** → pilih `CODELAB-4-WEB-main/frontend`.

> **Penting:** jangan menjalankan Live Server dari folder Laravel. Live Server me-reload halaman setiap ada file berubah di folder yang dibuka. Di folder Laravel, setiap upload cover (`storage/`) dan setiap tulis ke `database.sqlite` akan memicu reload, sehingga syarat "buku baru muncul tanpa reload" jadi kacau.

### 4. Cek base URL

Buka `js/config.js`:
```js
const API_BASE_URL = 'http://127.0.0.1:8000/api';
```
Sesuaikan jika backend berjalan di port lain.

### 5. Jalankan frontend

Klik kanan `index.html` → **Open with Live Server** (atau tombol **Go Live** di status bar kanan bawah). Browser terbuka di `http://127.0.0.1:5500/index.html`.

### 6. Uji sesuai "Output yang Diharapkan"

Buka DevTools (`F12`) → tab **Network** dan **Console** selama pengujian.

1. **Katalog dari database asli:** daftar buku tampil dari `GET /api/books` (lihat request di tab Network). Jika database masih kosong, muncul pesan "Belum ada buku".
2. **Loading state:** di tab Network ubah *No throttling* → **Slow 3G**, klik **Muat ulang**. Tulisan "Memuat katalog buku…" terlihat sebelum data muncul. Kembalikan ke *No throttling*.
3. **Pesan error fetch:** hentikan `php artisan serve` (`Ctrl+C` di terminal backend), klik **Muat ulang**: muncul pesan error merah. Jalankan lagi `php artisan serve`.
4. **Login:** klik tab **Daftar**, isi nama, email, password (min. 8 karakter) → **Daftar & Masuk**. Atau pakai akun dari Postman Modul 5 di tab **Masuk**. Cek **Application → Local Storage** → ada key `token`.
5. **Data tidak valid → error per field:** kosongkan semua isian form *Tambah Buku* → **Simpan Buku**. Di Network terlihat response **422**, dan di bawah Judul, Penulis, dan Cover masing-masing muncul pesan error dari Laravel (bukan `alert()`).
6. **Data valid → langsung muncul:** isi Judul, Penulis, pilih gambar JPG/PNG/WEBP ≤ 2 MB → **Simpan Buku**. Response **201**, form kosong lagi, dan buku baru tampil (bergaris hijau, berikut cover-nya) tanpa reload halaman. Jika buku lebih dari 10, katalog otomatis pindah ke halaman terakhir.
7. **Hapus buku:** klik **Hapus** pada sebuah buku → muncul dialog konfirmasi.
   - Klik **Cancel**: buku tetap ada, dan di tab Network **tidak ada** request `DELETE`.
   - Klik **OK**: request `DELETE /api/books/{id}` (status 200), buku hilang dari daftar. Klik **Muat ulang** atau buka `http://127.0.0.1:8000/api/books` untuk membuktikan buku juga hilang dari database.

### 7. Commit

Di terminal jendela backend:
```bash
git add .
git commit -m "Codelab Modul 6: frontend integrasi GET & POST /api/books"
git push
```
Pastikan `.env` tidak ikut ter-commit (sudah ada di `.gitignore`).

---

## Penjelasan kode singkat

**`js/config.js`** — satu konstanta `API_BASE_URL`. Saat deploy, cukup ubah baris ini.

**`js/api.js`** — fungsi `apiFetch(endpoint, { method, body, auth })`, satu-satunya tempat `fetch()` dipanggil:
- selalu mengirim `Accept: application/json` agar Laravel membalas error 401/422 dalam bentuk JSON;
- jika `body` berupa `FormData`, header `Content-Type` **tidak** ditulis manual (browser yang mengisi boundary multipart);
- jika `auth: true`, menambahkan `Authorization: Bearer <token>` dari `localStorage`;
- `fetch` yang gagal total (server mati/CORS) diubah jadi pesan yang jelas; status non-2xx dilempar sebagai `ApiError` berisi `status` dan `errors`.

**`js/app.js`**
- `loadBooks(page)` → set status loading → `GET /books?page=n` → `renderBooks()` / tampilkan error di `catch`.
- `renderBooks()` membangun kartu dengan `createElement` + `textContent` (bukan `innerHTML`) sehingga judul buku berisi kode HTML tidak dieksekusi (aman dari XSS, sesuai catatan Modul 6 bab 2.1).
- Submit form buku → `new FormData(form)` → `POST /books` dengan token. Status `201` → reset form + muat ulang katalog; status `422` → `showFieldErrors()` menulis `errors[field]` ke `<small data-error-for="field">`; status `401` → token dihapus dan pengguna diminta login lagi.
- Tombol **Hapus** → `deleteBook()` → `confirm()`; jika `false` langsung `return` (tidak ada request). Jika `true` → `apiFetch('/books/{id}', { method: 'DELETE', auth: true })` → `loadBooks()`.
- Atribut `novalidate` pada form membuat browser tidak memblokir submit kosong, sehingga validasi 422 dari Laravel benar-benar teruji.

---

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Console: *blocked by CORS policy* / "Failed to fetch" terus | Alamat frontend tidak ada di `allowed_origins`. Cek `CORS_ALLOWED_ORIGINS` di `.env` (perhatikan `127.0.0.1` ≠ `localhost`), lalu `php artisan config:clear` dan restart `php artisan serve`. |
| "Tidak dapat terhubung ke API" | `php artisan serve` belum jalan, atau `API_BASE_URL` salah port. |
| 401/403 saat Simpan atau Hapus | Belum login / token kedaluwarsa (`JWT_TTL=60` menit). Klik Keluar lalu masuk lagi. Ini bukan masalah CORS. |
| 500 saat login | `JWT_SECRET` kosong → `php artisan jwt:secret`, lalu `php artisan config:clear`. |
| Cover tidak tampil ("Cover tidak dapat dimuat") | Jalankan `php artisan storage:link`; pastikan `APP_URL` sama dengan alamat server (`http://127.0.0.1:8000`). |
| Halaman reload sendiri setelah simpan | Live Server dijalankan dari folder Laravel. Buka folder `frontend` saja (langkah 3). |
| Gambar < 2 MB tetap ditolak "gagal diunggah" | Cek `upload_max_filesize` dan `post_max_size` di `php.ini` (minimal 2M dan 8M). |

## Alternatif: Vite

Jika ingin base URL dari `.env` frontend: buat project Vite (`npm create vite@latest frontend -- --template vanilla`), salin isi `index.html`, `css/`, dan `js/` ke project tersebut, buat `.env` berisi `VITE_API_BASE_URL=http://127.0.0.1:8000/api`, lalu ganti isi `config.js` menjadi `export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;` (dan ubah file JS lain menjadi ES module `import/export`). Origin Vite `http://localhost:5173` sudah ada di `CORS_ALLOWED_ORIGINS`.
