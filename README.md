# Sistem Informasi Integrasi Puskesmas — Modul Pendaftaran & Poli (Kelompok 2)

Aplikasi web terintegrasi untuk manajemen antrean poliklinik, data master pasien, pendaftaran kunjungan, serta pemeriksaan dokter dan pengiriman resep ke layanan SIM-Farmasi (Kelompok 1).
Update Link Akses Program :
(1) https://sistempuskesmasintegrasi-production.up.railway.app
(2) https://sistempuskesmasintegrasi.vercel.app

## Fitur Utama

- **Dashboard Antrean Poliklinik**: Pemantauan antrean harian per poli (`Poli Umum`, `Poli Gigi`, `Poli KIA`), filter status, dan tiket antrean.
- **Data Master Pasien**: Pencarian, penambahan, dan pembaruan data pasien dengan penomoran rekam medis otomatis.
- **Pendaftaran Kunjungan**: Pendaftaran kunjungan pasien ke poli tujuan dengan pembuatan kode kunjungan (`KNJ-YYYYMMDD-NNN`) dan nomor antrean otomatis.
- **Pemeriksaan & Resep Dokter**: Pencatatan keluhan, diagnosa, tindakan medis, penyusunan resep dari katalog obat Farmasi secara real-time, pengiriman resep (`POST /api/resep`), dan pelacakan status farmasi (`GET /api/resep/{kode_kunjungan}`).
- **Backend REST API (Express.js + MySQL)**: Layanan API data pasien, poli, kunjungan, antrean, rekam medis, resep, dokter, dan pengguna.

## Prasyarat

- Node.js v18+ & npm
- MySQL 8+ / MariaDB (untuk menjalankan backend secara lokal)

## Instalasi & Menjalankan Secara Lokal

1. **Clone repositori dan instal dependensi**
   ```bash
   npm install
   ```

2. **Siapkan database MySQL**
   - Buat database bernama `puskesmas_integrasi`.
   - Impor skema awal dari file `puskesmas_integrasi.sql`.

3. **Konfigurasi Environment Variables**
   - Salin `.env.example` menjadi `.env`, lalu sesuaikan nilainya:
     ```bash
     cp .env.example .env
     ```
   - Isi kredensial database lokal serta variabel `VITE_BACKEND_URL`, `VITE_FARMASI_BASE_URL`, dan `VITE_FARMASI_API_KEY`.

4. **Jalankan Backend & Frontend**
   - Menjalankan server backend Express.js (port default `5000` atau sesuai `PORT` di `.env`):
     ```bash
     npm start
     ```
   - Menjalankan server frontend Vite (di terminal terpisah):
     ```bash
     npm run dev
     ```

## Panduan Deployment

### Frontend (Vercel)

1. Hubungkan repositori ini ke proyek baru di **Vercel** (Framework Preset: `Vite`).
2. Pastikan konfigurasi build:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Tambahkan **Environment Variables** pada pengaturan proyek Vercel:
   - `VITE_BACKEND_URL` — URL publik backend Express.js Anda (dari Railway/Render)
   - `VITE_FARMASI_BASE_URL` — Base URL API SIM-Farmasi Kelompok 1
   - `VITE_FARMASI_API_KEY` — API Key autentikasi untuk header `x-api-key`

### Backend & MySQL (Railway / Render)

1. Buat layanan database **MySQL** (misalnya di Railway) dan impor `puskesmas_integrasi.sql`.
2. Deploy repositori ini sebagai **Web Service** di Railway atau Render:
   - **Start Command**: `npm start` (`node server.js`)
   - **Port**: Aplikasi otomatis membaca `process.env.PORT` (fallback `5000`).
3. Pastikan environment variables database tersedia di service backend:
   - Railway MySQL otomatis menyediakan `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, dan `MYSQLDATABASE` (sudah didukung di `config/database.js`).
   - Untuk provider lain (seperti Render dengan database eksternal), isi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`.
4. Middleware `cors()` sudah diaktifkan di `server.js` agar endpoint dapat diakses dari domain frontend Vercel.
