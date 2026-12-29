# KeepOnTrack Finance (PWA Fullstack Next.js)

Aplikasi **Progressive Web App (PWA)** fullstack berbasis **Next.js** untuk pencatatan keuangan manual (tidak terhubung ke akun bank), dengan desain modern biru-putih dan arsitektur **1 container Docker** (Next.js + SQLite).

## Fitur Utama
- **Rekening Pribadi & Bersama**: Buat banyak rekening pribadi maupun rekening bersama (kas keluarga, tabungan liburan, dll.) lengkap dengan **kode undangan** dan manajemen peran anggota (`Owner`, `Editor`, `Viewer`).
- **Pencatatan Lengkap**: Catat pemasukan, pengeluaran, dan transfer antar rekening dengan **24 kategori bawaan** + kemampuan menambah kategori kustom.
- **Analisis Grafik Interaktif**: Grafik arus kas 6/12 bulan, rasio tabungan, komposisi pengeluaran & pemasukan per kategori (Donut Chart), dan tren harian.
- **Laporan Bulanan (Tabel + Export Excel)**: Lihat tabel detail transaksi, ringkasan kategori, dan ringkasan rekening langsung di aplikasi, serta unduh laporan berformat **Excel (`.xlsx`)** lengkap dengan rumus `SUM` dan format Rupiah.
- **PWA Ready**: Dapat di-install di HP maupun desktop layaknya aplikasi native.
- **Single Container**: Aplikasi + database SQLite berjalan dalam satu container Docker saja.

## Menjalankan dengan Docker (1 Container)

```bash
docker compose up -d --build
```

Akses aplikasi di `http://localhost:3000`. Database SQLite tersimpan persisten di Docker volume `keepontrack_data` (`/app/data/keepontrack.db`).

## Menjalankan secara Lokal (Development)

```bash
npm install
npx prisma db push
npm run dev
```

Buka `http://localhost:3000`. Anda dapat mendaftar akun baru atau klik **"Coba Akun Demo"** untuk langsung melihat contoh data, grafik, dan laporan Excel.
