# Panduan Pengerjaan Codelab 4 di Visual Studio Code

## Tujuan

Melengkapi REST API perpustakaan agar anggota (`Member`) dapat meminjam dan mengembalikan buku (`Book`) menggunakan Laravel 12, Eloquent ORM, relasi `hasMany`/`belongsTo`, API Resource, dan transaksi database.

## A. Persiapan perangkat

Pastikan perangkat telah memiliki:

- PHP 8.2 atau lebih baru.
- Composer.
- MySQL melalui Laragon atau XAMPP.
- Visual Studio Code.
- Postman.

Di VS Code, ekstensi PHP Intelephense dapat membantu pemeriksaan sintaks dan pelengkapan kode.

## B. Membuka repository di VS Code

1. Ekstrak ZIP `CODELAB-4-WEB-main.zip`.
2. Buka Visual Studio Code.
3. Pilih **File > Open Folder**.
4. Pilih folder `CODELAB-4-WEB-main`, yaitu folder yang berisi `artisan`, `composer.json`, `app`, `database`, dan `routes`.
5. Buka terminal VS Code melalui **Terminal > New Terminal**.
6. Pastikan terminal berada di folder proyek. Jika belum, jalankan `cd` menuju folder tersebut.

Alternatif jika ingin mengunduh langsung dari GitHub:

```bash
git clone https://github.com/nisrinan/CODELAB-4-WEB.git
cd CODELAB-4-WEB
code .
```

## C. Menyiapkan Laravel dan database

### 1. Pasang dependency

Jalankan:

```bash
composer install
```

Tunggu sampai Composer selesai memasang seluruh dependency.

### 2. Membuat file environment

Salin `.env.example` menjadi `.env`.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Command Prompt:

```cmd
copy .env.example .env
```

Jika file `.env` sudah tersedia, jangan menimpanya. Buka file tersebut dan sesuaikan konfigurasi yang diperlukan.

### 3. Membuat database MySQL

1. Jalankan MySQL dari Laragon atau XAMPP.
2. Buka phpMyAdmin di `http://localhost/phpmyadmin`, atau gunakan HeidiSQL.
3. Buat database dengan nama `codelab4_perpustakaan`.
4. Buka file `.env` di VS Code.
5. Sesuaikan bagian database seperti berikut:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=codelab4_perpustakaan
DB_USERNAME=root
DB_PASSWORD=
```

Jika MySQL menggunakan password, isi `DB_PASSWORD` dengan password MySQL tersebut. Jangan mengunggah file `.env` yang berisi kredensial ke GitHub.

### 4. Membuat application key

```bash
php artisan key:generate
```

### 5. Menjalankan migration dan seeder

```bash
php artisan migrate --seed
```

Migration membuat tabel `members` dan `books` beserta tabel bawaan Laravel. Seeder memasukkan dua anggota contoh. Data anggota diperlukan untuk pengujian endpoint peminjaman.

Jika sebelumnya sudah menjalankan seeder berulang kali dan ingin mengulang dari database kosong, gunakan:

```bash
php artisan migrate:fresh --seed
```

**Perhatian:** `migrate:fresh` menghapus seluruh tabel beserta datanya pada database yang sedang dikonfigurasi. Gunakan hanya pada database praktikum.

## D. Melengkapi bagian Codelab

Buka file sesuai urutan berikut di panel Explorer VS Code.

### 1. Migration tabel members

File: `database/migrations/2026_08_10_043505_create_members_table.php`

Tambahkan kolom nama anggota setelah `$table->id()`:

```php
$table->string('name');
```

Kolom ini menyimpan nama anggota perpustakaan.

### 2. Model Member dan relationship

File: `app/Models/Member.php`

Isi model dengan:

```php
protected $fillable = ['name'];

public function books()
{
    return $this->hasMany(Book::class);
}
```

`$fillable` mengizinkan Laravel mengisi kolom `name` melalui mass assignment. Relasi `hasMany` menunjukkan satu anggota dapat meminjam beberapa buku. Model `Book.php` sudah memiliki relasi kebalikannya, yaitu `belongsTo(Member::class)`.

### 3. MemberResource

File: `app/Http/Resources/MemberResource.php`

Isi bagian `toArray()` sebagai berikut:

```php
return [
    'id' => $this->id,
    'name' => $this->name,
    'books' => BookResource::collection($this->whenLoaded('books')),
];
```

`whenLoaded('books')` menampilkan daftar buku ketika Controller memuat relasi tersebut melalui `with('books')` atau `load('books')`. `BookResource::collection()` menjaga format setiap data buku tetap konsisten.

### 4. MemberController: peminjaman buku

File: `app/Http/Controllers/MemberController.php`

Method `borrowBook()` menerima `book_id`, memvalidasi bahwa buku tersedia di tabel `books`, mengunci baris buku selama transaksi, memeriksa ketersediaannya, lalu mengisi `member_id` dan mengubah `is_available` menjadi `false`.

Jika buku sudah dipinjam, API mengirim status `409 Conflict`. Transaksi dengan `lockForUpdate()` mencegah dua request yang berjalan bersamaan meminjam buku fisik yang sama.

### 5. MemberController: pengembalian buku

Pada file yang sama, method `returnBook()` memeriksa apakah `member_id` pada buku sama dengan ID anggota pada URL. Jika cocok, API mengosongkan `member_id` dan mengubah `is_available` menjadi `true`. Jika buku bukan pinjaman anggota tersebut, API mengirim status `409 Conflict`.

### 6. Mendaftarkan route custom

File: `routes/api.php`

Tambahkan dua route berikut:

```php
Route::post('/members/{member}/borrow-book', [MemberController::class, 'borrowBook']);
Route::patch('/members/{member}/return-book/{book}', [MemberController::class, 'returnBook']);
```

Laravel otomatis menambahkan prefix `/api` untuk route dalam `routes/api.php`.

## E. Memeriksa route dan menjalankan server

Periksa route:

```bash
php artisan route:list --path=api
```

Pastikan daftar route menampilkan endpoint berikut:

| Method | URI | Fungsi |
|---|---|---|
| POST | `api/members/{member}/borrow-book` | Meminjam buku |
| PATCH | `api/members/{member}/return-book/{book}` | Mengembalikan buku |
| GET | `api/members/{member}` | Melihat anggota dan buku pinjaman |

Jalankan server Laravel:

```bash
php artisan serve
```

Server lokal biasanya berjalan pada `http://127.0.0.1:8000`.

## F. Pengujian menggunakan Postman

Gunakan base URL `http://127.0.0.1:8000/api`. Pada tab **Headers**, tambahkan `Accept: application/json`. Untuk request POST dengan body JSON, tambahkan juga `Content-Type: application/json`.

Seeder pada repository menyediakan dua anggota contoh, tetapi tidak membuat data buku. Karena itu, buat satu buku terlebih dahulu melalui endpoint CRUD buku.

### 1. Membuat data buku

- Method: `POST`
- URL: `http://127.0.0.1:8000/api/books`
- Pilih **Body > raw > JSON**.
- Isi:

```json
{
  "title": "Belajar Laravel 12",
  "author": "Tim Praktikum"
}
```

Respons yang benar menggunakan status `201 Created`. Catat nilai `id` pada data buku yang dikembalikan. Jika ingin melihat daftar buku, gunakan `GET http://127.0.0.1:8000/api/books`.

### 2. Melihat daftar anggota

- Method: `GET`
- URL: `http://127.0.0.1:8000/api/members`
- Body: tidak diperlukan.

Respons menampilkan daftar anggota dan buku yang sedang dipinjam. Catat ID anggota yang akan digunakan. Seeder awal biasanya membuat dua anggota, tetapi gunakan ID yang tampil di respons.

### 3. Meminjam buku

- Method: `POST`
- URL: `http://127.0.0.1:8000/api/members/1/borrow-book`
- Pilih **Body > raw > JSON**.
- Isi:

```json
{
  "book_id": 1
}
```

Ganti angka `1` pada URL dengan ID anggota yang valid. Ganti `book_id` dengan ID buku yang diperoleh dari langkah pertama. Respons sukses berisi pesan `Buku berhasil dipinjam.` dan data buku. Nilai `is_available` berubah menjadi `false`, sedangkan `member_id` berisi ID anggota.

### 4. Memastikan buku tercatat pada anggota

- Method: `GET`
- URL: `http://127.0.0.1:8000/api/members/1`
- Body: tidak diperlukan.

Gunakan ID anggota yang sama dengan langkah peminjaman. Pastikan array `books` menampilkan buku yang baru dipinjam.

### 5. Mengembalikan buku

- Method: `PATCH`
- URL: `http://127.0.0.1:8000/api/members/1/return-book/1`
- Body: tidak diperlukan.

Gunakan ID anggota dan ID buku yang sama dengan langkah peminjaman. Respons sukses berisi pesan `Buku berhasil dikembalikan.`. Nilai `is_available` berubah menjadi `true` dan `member_id` menjadi `null`.

### 6. Menguji kondisi gagal

| Skenario | Request | Hasil yang diharapkan |
|---|---|---|
| `book_id` tidak dikirim | POST borrow-book tanpa body | `422 Unprocessable Entity` |
| `book_id` tidak ada | POST borrow-book dengan ID yang tidak ada | `422 Unprocessable Entity` |
| Buku sudah dipinjam | POST borrow-book untuk buku yang sama sekali lagi | `409 Conflict` |
| Anggota yang salah mengembalikan buku | PATCH return-book menggunakan ID anggota lain | `409 Conflict` |

## G. Ringkasan konsep untuk penjelasan praktikum

- **Migration:** mendefinisikan struktur tabel `members` dan `books`.
- **Model:** menghubungkan tabel dengan class PHP melalui Eloquent ORM.
- **Relationship:** `Member::hasMany(Book::class)` dan `Book::belongsTo(Member::class)`.
- **API Resource:** mengatur struktur JSON yang dikirim ke client.
- **Route:** menghubungkan URL dan HTTP method dengan method Controller.
- **Transaction:** memastikan rangkaian perubahan database berjalan sebagai satu unit.
- **lockForUpdate():** mengunci baris buku selama transaksi agar request lain menunggu saat memproses buku yang sama.

## H. Checklist akhir

- [ ] `composer install` berhasil.
- [ ] File `.env` sudah dikonfigurasi.
- [ ] Database `codelab4_perpustakaan` sudah dibuat.
- [ ] `php artisan migrate --seed` berhasil.
- [ ] Route peminjaman dan pengembalian muncul di `route:list`.
- [ ] POST borrow-book berhasil.
- [ ] GET member menampilkan buku pinjaman.
- [ ] PATCH return-book berhasil.
- [ ] Skenario gagal mengembalikan status yang sesuai.
