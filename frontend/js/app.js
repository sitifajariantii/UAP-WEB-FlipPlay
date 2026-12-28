/**
 * LOGIKA HALAMAN — Codelab Modul 6
 * --------------------------------------------------------------
 * 1. GET  /api/books        → katalog + loading state + pesan error
 * 2. POST /api/books        → tambah buku (FormData), sukses 201 / gagal 422 per field
 * 3. DELETE /api/books/{id} → hapus buku dengan konfirmasi
 * 4. POST /api/auth/login   → simpan token (prasyarat POST & DELETE yang protected)
 *
 * Semua request lewat SATU fungsi apiFetch() (js/api.js).
 *
 * Semua data dari API ditulis ke DOM memakai textContent / atribut,
 * TIDAK memakai innerHTML, supaya aman dari XSS.
 */

// ---------- Referensi elemen ----------
const bookList = document.getElementById('book-list');
const catalogStatus = document.getElementById('catalog-status');
const pagination = document.getElementById('pagination');
const pageInfo = document.getElementById('page-info');
const refreshBtn = document.getElementById('refresh-btn');

const bookForm = document.getElementById('book-form');
const bookSubmit = document.getElementById('book-submit');

const authCard = document.getElementById('auth-card');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const sessionInfo = document.getElementById('session-info');
const sessionName = document.getElementById('session-name');
const logoutBtn = document.getElementById('logout-btn');
const toast = document.getElementById('toast');

// ---------- State sederhana ----------
const state = {
  currentPage: 1,
  lastPage: 1,
  highlightId: null, // id buku yang baru dibuat, untuk diberi sorotan
};

/* =================================================================
 * UTILITAS FORM: loading tombol, error per field, alert
 * ================================================================= */

function setButtonLoading(button, isLoading, loadingText) {
  if (isLoading) {
    button.dataset.label = button.textContent;
    button.textContent = loadingText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}

function clearFormErrors(form) {
  form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  showFormAlert(form, '');
}

/** Menampilkan pesan error 422 tepat di bawah masing-masing input. */
function showFieldErrors(form, errors) {
  Object.entries(errors).forEach(([field, messages]) => {
    const target = form.querySelector(`[data-error-for="${field}"]`);
    const input = form.querySelector(`[name="${field}"]`);
    if (target) target.textContent = messages.join(' ');
    if (input) input.classList.add('is-invalid');
  });
}

function showFormAlert(form, message, type = 'error') {
  const alertBox = form.querySelector('[data-alert]');
  if (!alertBox) return;
  alertBox.textContent = message;
  alertBox.className = `form-alert ${type}`;
  alertBox.hidden = !message;
}

// Error di bawah input hilang begitu pengguna memperbaiki isinya.
document.querySelectorAll('form').forEach((form) => {
  form.addEventListener('input', (e) => {
    const name = e.target.name;
    if (!name) return;
    e.target.classList.remove('is-invalid');
    const target = form.querySelector(`[data-error-for="${name}"]`);
    if (target) target.textContent = '';
  });
});

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 3000);
}

/* =================================================================
 * 1. GET /api/books — KATALOG
 * ================================================================= */

function setCatalogStatus(message, type = 'info') {
  catalogStatus.textContent = message;
  catalogStatus.className = `status ${type}`;
  catalogStatus.hidden = !message;
}

async function loadBooks(page = 1) {
  // Loading state ditampilkan SEBELUM data diterima.
  setCatalogStatus('Memuat katalog buku…', 'loading');
  refreshBtn.disabled = true;

  try {
    const { data } = await apiFetch(`/books?page=${page}`);
    const books = data.data || [];
    const meta = data.meta || { current_page: 1, last_page: 1, total: books.length };

    // Halaman melebihi halaman terakhir (data kosong) → pindah ke halaman terakhir.
    if (books.length === 0 && meta.last_page >= 1 && page > meta.last_page) {
      return loadBooks(meta.last_page);
    }

    state.currentPage = meta.current_page;
    state.lastPage = meta.last_page;

    renderBooks(books);
    renderPagination(meta);
    setCatalogStatus(books.length ? '' : 'Belum ada buku. Tambahkan buku pertama lewat form di samping.', 'info');
  } catch (error) {
    // Pesan error ditampilkan jika fetch gagal (server mati, CORS, dsb).
    bookList.replaceChildren();
    pagination.hidden = true;
    setCatalogStatus(`Gagal memuat katalog: ${error.message}`, 'error');
  } finally {
    refreshBtn.disabled = false;
  }
}

function renderBooks(books) {
  const cards = books.map((book) => {
    const card = document.createElement('article');
    card.className = 'book-card';
    if (book.id === state.highlightId) card.classList.add('is-new');

    // Cover: langsung dari file_url yang dikirim BookResource.
    const cover = document.createElement('div');
    cover.className = 'book-cover';
    if (book.file_url) {
      const img = document.createElement('img');
      img.src = book.file_url;
      img.alt = `Cover ${book.title}`;
      img.loading = 'lazy';
      img.onerror = () => {
        img.remove();
        cover.textContent = 'Cover tidak dapat dimuat';
      };
      cover.appendChild(img);
    } else {
      cover.textContent = 'Tanpa cover';
    }

    const body = document.createElement('div');
    body.className = 'book-body';

    const title = document.createElement('h3');
    title.textContent = book.title;

    const author = document.createElement('p');
    author.className = 'muted';
    author.textContent = book.author;

    const badge = document.createElement('span');
    badge.className = `badge ${book.is_available ? 'ok' : 'warn'}`;
    badge.textContent = book.is_available
      ? 'Tersedia'
      : `Dipinjam${book.member ? ' oleh ' + book.member.name : ''}`;

    // Tombol hapus (DELETE /api/books/{id}) dengan konfirmasi.
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.textContent = 'Hapus';
    deleteBtn.addEventListener('click', () => deleteBook(book, deleteBtn));

    body.append(title, author, badge, deleteBtn);
    card.append(cover, body);
    return card;
  });

  bookList.replaceChildren(...cards);

  // Gulir ke buku yang baru dibuat agar langsung terlihat.
  const fresh = bookList.querySelector('.is-new');
  if (fresh) fresh.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderPagination(meta) {
  pagination.hidden = meta.last_page <= 1;
  pageInfo.textContent = `Halaman ${meta.current_page} dari ${meta.last_page} · ${meta.total} buku`;
  pagination.querySelector('[data-page="prev"]').disabled = meta.current_page <= 1;
  pagination.querySelector('[data-page="next"]').disabled = meta.current_page >= meta.last_page;
}

pagination.addEventListener('click', (e) => {
  const dir = e.target.dataset.page;
  if (!dir) return;
  state.highlightId = null;
  loadBooks(dir === 'next' ? state.currentPage + 1 : state.currentPage - 1);
});

refreshBtn.addEventListener('click', () => {
  state.highlightId = null;
  loadBooks(state.currentPage);
});

/* =================================================================
 * 2. POST /api/books — TAMBAH BUKU
 * ================================================================= */

bookForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors(bookForm);

  if (!getToken()) {
    showFormAlert(bookForm, 'Silakan masuk terlebih dahulu. Endpoint POST /api/books membutuhkan token.');
    return;
  }

  // FormData karena ada input file (cover).
  const formData = new FormData(bookForm);
  // Input file kosong tetap terkirim sebagai file kosong; hapus agar
  // Laravel memberi pesan "wajib diunggah" (422), bukan error lain.
  const file = formData.get('file_path');
  if (file instanceof File && file.size === 0 && file.name === '') {
    formData.delete('file_path');
  }

  setButtonLoading(bookSubmit, true, 'Menyimpan…');
  try {
    const { status, data } = await apiFetch('/books', {
      method: 'POST',
      body: formData,
      auth: true,
    });

    if (status === 201) {
      const book = data.data;
      bookForm.reset();
      showFormAlert(bookForm, `Buku "${book.title}" berhasil ditambahkan.`, 'success');
      showToast('Buku berhasil ditambahkan');

      // Muat ulang daftar TANPA reload halaman. Buku baru ada di halaman
      // terakhir (paginate urut id), jadi coba lastPage + 1: jika kosong,
      // loadBooks otomatis kembali ke halaman terakhir yang benar.
      state.highlightId = book.id;
      await loadBooks(state.lastPage + 1);
    }
  } catch (error) {
    if (error.status === 422) {
      // Error validasi: tampil per field, bukan alert generik.
      showFieldErrors(bookForm, error.errors);
      showFormAlert(bookForm, 'Periksa kembali isian yang ditandai merah.');
    } else if (error.status === 401) {
      clearSession();
      renderSession();
      showFormAlert(bookForm, 'Sesi login tidak valid atau sudah habis. Silakan masuk kembali.');
    } else {
      showFormAlert(bookForm, error.message);
    }
  } finally {
    setButtonLoading(bookSubmit, false);
  }
});

/* =================================================================
 * 3. DELETE /api/books/{id} — HAPUS BUKU
 * ================================================================= */

async function deleteBook(book, button) {
  // Konfirmasi dulu. Jika dibatalkan, fungsi berhenti di sini
  // sehingga TIDAK ada request yang terkirim.
  const yakin = confirm(`Hapus buku "${book.title}"?\nData dan cover akan dihapus permanen.`);
  if (!yakin) return;

  if (!getToken()) {
    setCatalogStatus('Silakan masuk terlebih dahulu. Endpoint DELETE /api/books/{id} membutuhkan token.', 'error');
    return;
  }

  setButtonLoading(button, true, 'Menghapus…');
  try {
    await apiFetch(`/books/${book.id}`, { method: 'DELETE', auth: true });
    showToast(`Buku "${book.title}" dihapus`);
    state.highlightId = null;
    // Muat ulang halaman yang sama; jika halaman itu jadi kosong,
    // loadBooks otomatis pindah ke halaman terakhir yang masih ada.
    await loadBooks(state.currentPage);
  } catch (error) {
    setButtonLoading(button, false);
    if (error.status === 401 || error.status === 403) {
      clearSession();
      renderSession();
      setCatalogStatus('Gagal menghapus: token tidak valid atau sudah habis. Silakan masuk kembali.', 'error');
    } else if (error.status === 404) {
      setCatalogStatus('Buku sudah tidak ada di database. Katalog dimuat ulang.', 'error');
      loadBooks(state.currentPage);
    } else {
      setCatalogStatus(`Gagal menghapus: ${error.message}`, 'error');
    }
  }
}

/* =================================================================
 * 4. AUTENTIKASI (prasyarat POST & DELETE /api/books)
 * ================================================================= */

function renderSession() {
  const user = getSavedUser();
  const loggedIn = Boolean(getToken());
  authCard.hidden = loggedIn;
  sessionInfo.hidden = !loggedIn;
  sessionName.textContent = loggedIn && user ? user.name : '';
}

// Tab Masuk / Daftar
authCard.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    authCard.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    loginForm.hidden = tab.dataset.tab !== 'login';
    registerForm.hidden = tab.dataset.tab !== 'register';
  });
});

async function login(email, password) {
  const { data } = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  saveSession(data.token, data.user);
  renderSession();
  showToast(`Selamat datang, ${data.user.name}`);
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors(loginForm);
  const button = loginForm.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(loginForm));

  setButtonLoading(button, true, 'Memproses…');
  try {
    await login(values.email, values.password);
    loginForm.reset();
  } catch (error) {
    if (error.status === 422) showFieldErrors(loginForm, error.errors);
    else if (error.status === 401) showFormAlert(loginForm, 'Email atau password salah.');
    else showFormAlert(loginForm, error.message);
  } finally {
    setButtonLoading(button, false);
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFormErrors(registerForm);
  const button = registerForm.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(registerForm));

  setButtonLoading(button, true, 'Memproses…');
  try {
    await apiFetch('/auth/register', { method: 'POST', body: values });
    // Register berhasil (201) → langsung login dengan kredensial yang sama.
    await login(values.email, values.password);
    registerForm.reset();
  } catch (error) {
    if (error.status === 422) showFieldErrors(registerForm, error.errors);
    else showFormAlert(registerForm, error.message);
  } finally {
    setButtonLoading(button, false);
  }
});

logoutBtn.addEventListener('click', async () => {
  setButtonLoading(logoutBtn, true, 'Keluar…');
  try {
    // Matikan token di server dulu, baru hapus dari browser.
    await apiFetch('/auth/logout', { method: 'POST', auth: true });
  } catch {
    // Token mungkin sudah kedaluwarsa; tetap hapus sesi lokal.
  } finally {
    clearSession();
    renderSession();
    setButtonLoading(logoutBtn, false);
    showToast('Anda telah keluar');
  }
});

/* =================================================================
 * INISIALISASI
 * ================================================================= */
renderSession();
loadBooks(1);
