/**
 * HELPER FETCH KE LARAVEL API
 * --------------------------------------------------------------
 * - Semua request (GET, POST, DELETE) lewat apiFetch() supaya base URL,
 *   header Accept, token Bearer, dan pengecekan response.ok hanya ditulis
 *   SATU kali di sini, tidak diulang di setiap fungsi.
 * - Response gagal (4xx/5xx) dilempar sebagai ApiError yang membawa
 *   status, pesan, dan errors per field (untuk status 422).
 */

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = tidak bisa terhubung ke server
    this.errors = errors; // { title: ['...'], author: ['...'] } untuk 422
  }
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

/**
 * @param {string} endpoint  contoh: '/books?page=2'
 * @param {object} options   { method, body, auth }
 *   - body boleh object biasa (dikirim sebagai JSON) atau FormData
 *   - auth: true untuk melampirkan header Authorization: Bearer <token>
 */
async function apiFetch(endpoint, { method = 'GET', body = null, auth = false } = {}) {
  // Accept: application/json membuat Laravel selalu membalas JSON
  // (termasuk error 401 dan 422), bukan redirect/HTML.
  const headers = { Accept: 'application/json' };

  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  // Untuk FormData, Content-Type TIDAK ditulis manual: browser yang
  // mengisinya (multipart/form-data + boundary).

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { method, headers, body });
  } catch {
    // fetch hanya melempar error jika request tidak sampai/diblokir:
    // server mati, alamat salah, atau diblokir CORS.
    throw new ApiError(
      0,
      'Tidak dapat terhubung ke API. Pastikan "php artisan serve" berjalan dan ' +
        'alamat frontend sudah ada di allowed_origins (config/cors.php).'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null; // response tanpa body JSON
  }

  if (!response.ok) {
    const message = (data && data.message) || `Permintaan gagal (status ${response.status}).`;
    throw new ApiError(response.status, message, (data && data.errors) || {});
  }

  return { status: response.status, data };
}
