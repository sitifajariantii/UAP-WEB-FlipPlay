<?php

/*
|--------------------------------------------------------------------------
| Cross-Origin Resource Sharing (CORS) — Codelab Modul 6
|--------------------------------------------------------------------------
|
| Frontend (Live Server: http://127.0.0.1:5500) berjalan di origin yang
| berbeda dengan backend (php artisan serve: http://127.0.0.1:8000),
| sehingga browser akan memblokir fetch kecuali origin frontend
| didaftarkan di allowed_origins.
|
| Daftar origin diambil dari .env (CORS_ALLOWED_ORIGINS, dipisah koma)
| supaya saat deploy cukup mengubah .env tanpa menyentuh file ini.
| Setelah mengubah file ini / .env, jalankan: php artisan config:clear
|
*/

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_filter(array_map('trim', explode(',', env(
        'CORS_ALLOWED_ORIGINS',
        'http://127.0.0.1:5500,http://localhost:5500,http://localhost:5173'
    )))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Token JWT dikirim lewat header Authorization, bukan cookie.
    'supports_credentials' => false,

];
