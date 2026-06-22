# Dashboard Sedekah Subuh Admin (Google Sheets Backend)

Dashboard modern dan responsif bertema glassmorphism untuk mengelola data donasi Sedekah Subuh, data donatur, transaksi masuk, dan sedekah harian (pengeluaran).

## 🚀 Panduan Setup & Integrasi Google Sheets

Aplikasi ini menggunakan Google Sheets sebagai database utama. Anda dapat membagikan database ke dashboard dengan mengikuti langkah-langkah berikut:

### Langkah 1: Siapkan Spreadsheet Anda
Buat file Google Spreadsheet baru atau gunakan yang sudah ada, lalu buat **4 sheet** terpisah dengan nama berikut beserta struktur kolomnya pada baris pertama (header):

1. **`Donatur`**
   * Kolom: `id_donatur`, `nama`, `no_hp`, `status`
2. **`Transaksi Masuk`**
   * Kolom: `id_transaksi`, `tanggal`, `id_donatur`, `nominal`, `metode`, `keterangan`
3. **`Sedekah Harian`**
   * Kolom: `id_sedekah`, `tanggal`, `id_donatur`, `nominal`, `keterangan`
4. **`Ringkasan Saldo`**
   * Kolom: `id_donatur`, `nama`, `total_masuk`, `total_pakai`, `saldo`

> [!TIP]
> Pada sheet **`Ringkasan Saldo`**, Anda bisa menggunakan rumus Google Sheets otomatis untuk menghitung rekap saldo per donatur secara dinamis, atau backend akan membacanya langsung setelah di-update.

### Langkah 2: Deploy Google Apps Script
1. Buka Google Spreadsheet Anda.
2. Klik menu **Ekstensi** > **Apps Script**.
3. Hapus kode default yang ada, lalu salin seluruh isi file [`google-apps-script.js`](file:///Users/user/Downloads/dashboard/google-apps-script.js) ke dalam editor Apps Script.
4. Klik tombol **Simpan** (ikon disket).
5. Klik tombol **Terapkan (Deploy)** > **Penerapan Baru (New Deployment)**.
6. Pilih jenis penerapan: **Aplikasi Web (Web App)**.
7. Konfigurasikan:
   * **Deskripsi:** Backend API Dashboard Sedekah
   * **Jalankan sebagai (Execute as):** Saya (akun Google Anda)
   * **Siapa yang memiliki akses (Who has access):** Siapa saja (Anyone)
8. Klik **Terapkan (Deploy)**. Jika diminta otorisasi akses, berikan izin ke akun Anda.
9. **Salin URL Aplikasi Web** yang diberikan (format URL: `https://script.google.com/macros/s/.../exec`).

### Langkah 3: Konfigurasi di Dashboard
1. Buka file [`index.html`](file:///Users/user/Downloads/dashboard/index.html) di browser Anda.
2. Saat pertama kali dibuka (atau klik menu **Pengaturan API** di sidebar), masukkan:
   * **API Web App URL:** Paste URL Aplikasi Web yang disalin dari Langkah 2.
   * **Google Spreadsheet URL:** Salin dan tempel URL lengkap Google Spreadsheet Anda (dari address bar browser).
3. Klik **Simpan & Mulai**.
4. Selesai! Data Anda sekarang langsung terhubung dan siap dikelola dari dashboard.
# sedekah-subuh
