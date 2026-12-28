# Frontend Perpustakaan (Codelab Modul 6)

Frontend HTML/CSS/JavaScript murni untuk REST API perpustakaan Laravel (Modul 4–5).

## Menjalankan

1. Jalankan backend: `php artisan serve` (http://127.0.0.1:8000).
2. Buka **folder ini** (`frontend/`) di jendela VS Code tersendiri.
3. Klik kanan `index.html` → **Open with Live Server** → http://127.0.0.1:5500.

Base URL API ada di `js/config.js`; semua request lewat satu fungsi `apiFetch()` di `js/api.js`. Panduan lengkap: `../PANDUAN-CODELAB-6.md`.

## Endpoint yang dipakai

| Method | Endpoint | Auth | Dipakai untuk |
|---|---|---|---|
| GET | `/api/books?page=n` | Tidak | Katalog buku |
| POST | `/api/books` | Bearer | Tambah buku + cover (FormData) |
| DELETE | `/api/books/{id}` | Bearer | Hapus buku (dengan konfirmasi) |
| POST | `/api/auth/register` | Tidak | Daftar akun |
| POST | `/api/auth/login` | Tidak | Login, simpan token |
| POST | `/api/auth/logout` | Bearer | Keluar |
