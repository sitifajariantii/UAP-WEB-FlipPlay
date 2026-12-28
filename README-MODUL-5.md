# Codelab Modul 5 — Autentikasi JWT, Middleware & File Storage

Project ini merupakan pengembangan dari Codelab Modul 4 (Laravel 12, sistem perpustakaan). Fitur anggota, katalog, peminjaman, dan pengembalian buku tetap dipertahankan.

## 1. Persiapan di VS Code

1. Ekstrak `CODELAB-MODUL-5.zip`.
2. Buka VS Code → **File → Open Folder** → pilih folder `CODELAB-4-WEB-main`.
3. Pastikan ekstensi PHP Intelephense (opsional), PHP 8.2+, Composer, dan database SQLite tersedia.
4. Buka terminal VS Code (**Terminal → New Terminal**).

## 2. Instalasi dependency dan konfigurasi

Jalankan satu per satu:

```bash
composer install
copy .env.example .env
php artisan key:generate
```

Jika menggunakan PowerShell, `copy` dapat digunakan. Jika file `.env` sudah ada, jangan menimpanya; pastikan variabel DB dan APP_URL sesuai.

Buat database SQLite kosong:
- Windows PowerShell: `New-Item database/database.sqlite -ItemType File`
- Linux/macOS: `touch database/database.sqlite`

Pastikan `.env` berisi:

```env
APP_URL=http://127.0.0.1:8000
DB_CONNECTION=sqlite
FILESYSTEM_DISK=local
```

## 3. Instalasi dan konfigurasi JWT

Jalankan:

```bash
php artisan vendor:publish --provider="Tymon\JWTAuth\Providers\LaravelServiceProvider"
php artisan jwt:secret
```

Perintah pertama menerbitkan `config/jwt.php`. Perintah kedua membuat `JWT_SECRET` di `.env`. Jangan membagikan nilai secret tersebut.

Project sudah menyiapkan:
- `config/auth.php`: guard `api` menggunakan driver `jwt`.
- `app/Models/User.php`: mengimplementasikan `JWTSubject`.
- `AuthController`: register, login, me, dan logout.
- `RegisterRequest` dan `LoginRequest`: validasi input.

## 4. Migrasi database

```bash
php artisan migrate --seed
```

Migrasi baru `add_file_path_to_books_table` menambahkan kolom `file_path` ke tabel `books`. Jangan menggunakan `migrate:fresh` pada database yang berisi data penting karena perintah tersebut menghapus seluruh tabel.

## 5. Aktifkan public storage

```bash
php artisan storage:link
```

File cover akan disimpan pada `storage/app/public/books`, sedangkan URL publiknya diakses melalui `/storage/books/...`.

## 6. Jalankan dan periksa route

```bash
php artisan optimize:clear
php artisan route:list --path=api
php artisan serve
```

Buka server di `http://127.0.0.1:8000`.

## 7. Daftar endpoint

Semua request gunakan header `Accept: application/json`.

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Registrasi akun |
| POST | `/api/auth/login` | Public | Login dan mendapatkan JWT |
| GET | `/api/auth/me` | Protected | Profil user aktif |
| POST | `/api/auth/logout` | Protected | Logout / invalidasi token |
| GET | `/api/books` | Public | Daftar buku |
| GET | `/api/books/{id}` | Public | Detail buku |
| POST | `/api/books` | Protected | Tambah buku + upload cover |
| PATCH | `/api/books/{id}` | Protected | Ubah buku / cover |
| DELETE | `/api/books/{id}` | Protected | Hapus buku |
| GET | `/api/members` | Public | Daftar anggota |
| GET | `/api/members/{id}` | Public | Detail anggota + buku pinjaman |
| POST | `/api/members/{id}/borrow-book` | Protected | Pinjam buku |
| PATCH | `/api/members/{id}/return-book/{book}` | Protected | Kembalikan buku |

## 8. Pengujian dengan Postman

Import file `postman/Codelab-Modul-5.postman_collection.json` ke Postman. Collection sudah memakai variable `base_url` dan `token`. Login memiliki script untuk menyimpan token secara otomatis.

Urutan pengujian:

### A. Register
`POST {{base_url}}/api/auth/register`

Body → raw → JSON:

```json
{
  "name": "Praktikan Modul 5",
  "email": "praktikan@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

Hasil yang diharapkan: `201 Created`.

### B. Login
`POST {{base_url}}/api/auth/login`

```json
{
  "email": "praktikan@example.com",
  "password": "password123"
}
```

Hasil: `200 OK` dan JWT. Script Postman menyimpan token pada variable collection.

### C. Tes protected route tanpa token
Hapus sementara nilai variable `token`, lalu kirim `GET {{base_url}}/api/auth/me`. Hasil yang diharapkan: `401 Unauthorized` / `Unauthenticated`.

### D. Tes profil dengan token
`GET {{base_url}}/api/auth/me`

Authorization → Bearer Token → `{{token}}`. Hasil: `200 OK` dan data user.

### E. Upload cover buku
`POST {{base_url}}/api/books`

Authorization: Bearer Token `{{token}}`.
Body → **form-data**:

| Key | Type | Value |
|---|---|---|
| title | Text | Dasar Pemrograman Web |
| author | Text | Tim Praktikum |
| file_path | File | Pilih gambar JPG/PNG/WEBP maksimal 2 MB |

Hasil: `201 Created`, berisi `file_path` dan `file_url`. Buka `file_url` pada browser untuk memastikan file dapat diakses.

### F. Uji katalog public
`GET {{base_url}}/api/books` tanpa token. Hasil: `200 OK`.

### G. Uji update cover
`PATCH {{base_url}}/api/books/{id}` dengan Bearer Token. Body form-data, isi field yang ingin diubah. Jika mengganti cover, tambahkan `file_path` bertipe File. Jika tidak mengganti cover, jangan kirim field `file_path`.

### H. Uji peminjaman dan pengembalian
Gunakan ID anggota dari `GET /api/members`, dan ID buku yang dibuat pada langkah E.

Pinjam:
`POST {{base_url}}/api/members/{member_id}/borrow-book`

Body JSON:

```json
{
  "book_id": 1
}
```

Kembalikan:
`PATCH {{base_url}}/api/members/{member_id}/return-book/{book_id}`

Kedua endpoint membutuhkan token. Pastikan ID yang digunakan benar-benar berasal dari respons API, bukan selalu angka 1.

### I. Logout
`POST {{base_url}}/api/auth/logout` dengan Bearer Token. Hasil: `200 OK`. Coba kembali `GET /api/auth/me` memakai token yang sama; seharusnya ditolak karena token sudah di-invalidasi.

## 9. Validasi upload

`file_path` wajib saat membuat buku, harus berupa gambar JPG/JPEG/PNG/WEBP, maksimal 2 MB. Pada PATCH, file boleh tidak dikirim; jika dikirim, validasi yang sama diterapkan.

## 10. Troubleshooting

- `Class Tymon\JWTAuth... not found`: jalankan `composer install`, lalu `composer dump-autoload`.
- `JWT_SECRET` belum ada: jalankan `php artisan jwt:secret`.
- `Unauthenticated`: pastikan login berhasil dan token dikirim sebagai Bearer Token.
- URL gambar 404: jalankan `php artisan storage:link`, cek file di `storage/app/public/books`, dan pastikan `APP_URL` benar.
- `could not find driver` untuk SQLite: aktifkan ekstensi `pdo_sqlite` pada PHP yang dipakai terminal VS Code.
- Error database: pastikan `database/database.sqlite` ada dan `.env` menggunakan `DB_CONNECTION=sqlite`; jalankan `php artisan config:clear`.

## 11. File yang ditambahkan/diubah

- `composer.json`: dependency `tymon/jwt-auth`.
- `config/auth.php`: guard JWT `api`.
- `app/Models/User.php`: kontrak JWT.
- `app/Http/Controllers/AuthController.php`: register/login/me/logout.
- `app/Http/Requests/RegisterRequest.php` dan `LoginRequest.php`: validasi.
- `routes/api.php`: public dan protected routes.
- `database/migrations/*add_file_path*`: kolom file path.
- `app/Models/Book.php`, `BookResource.php`, `StoreBookRequest.php`, `BookController.php`: upload dan URL cover.
- `postman/Codelab-Modul-5.postman_collection.json`: koleksi pengujian.

**Catatan:** Codelab Modul 5 pada halaman 37 meminta implementasi JWT, middleware public/protected, file upload, dan pengujian Postman. Pengembangan lanjutan berbasis role dan Creator Studio tercantum pada rubrik bagian Demo halaman 39, bukan bagian instruksi Codelab halaman 37.
