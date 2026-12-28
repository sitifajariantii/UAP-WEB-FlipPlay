/**
 * KONFIGURASI TERPUSAT
 * --------------------------------------------------------------
 * Satu-satunya tempat alamat API ditulis. Semua file JS lain
 * memakai konstanta API_BASE_URL ini, tidak ada URL yang di-hardcode
 * berulang.
 *
 * Saat backend pindah alamat (misalnya deploy ke Railway), cukup
 * ubah nilai di bawah ini, contoh:
 *   const API_BASE_URL = 'https://nama-app.up.railway.app/api';
 */
const API_BASE_URL = 'http://127.0.0.1:8000/api';
