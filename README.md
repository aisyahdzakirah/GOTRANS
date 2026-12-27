# GOTRANS

Sistem Manajemen Transportasi UNIDA Gontor

![CI](https://github.com/aisyahdzakirah/GOTRANS/actions/workflows/ci.yml/badge.svg)

- Link online: https://gotrans-zeta.vercel.app/
- Repositori: https://github.com/aisyahdzakirah/GOTRANS
- Mata kuliah: Pemrograman Web Lanjut
- Dosen pengampu: Moch. Nasheh Annafii, S.Kom., M.Kom.

## Latar belakang

Di bagian transportasi UNIDA Gontor, pencatatan data harian masih memakai Excel atau ditulis manual. Peminjaman bus dilakukan lewat Google Form, sedangkan peminjaman mobil dan kendaraan lain lewat chat atau datang langsung ke kantor U3. Peminjaman juga membutuhkan beberapa dokumen perizinan, salah satunya izin DKP, sehingga sulit dilacak kalau hanya lewat chat. Selain itu ada 4 driver yang jadwalnya harus diatur supaya tidak bentrok.

GOTRANS dibuat untuk memindahkan proses tersebut ke satu aplikasi web. Pemohon bisa mengajukan peminjaman dan mengunggah dokumen tanpa datang ke kantor, sedangkan staf transportasi bisa memeriksa pengajuan, mengatur kendaraan dan driver, dan menyimpan riwayatnya dalam bentuk data yang rapi.

## Fitur

Untuk mahasiswa (pemohon):

- Masuk dengan email dan kata sandi, atau dengan akun Google
- Melihat daftar tarif kendaraan per tujuan
- Mengisi form pengajuan, dengan estimasi tarif yang dihitung otomatis
- Mengunggah izin DKP (PDF, JPG, atau PNG, maksimal 5 MB)
- Melihat pengingat status pesanan di beranda, apakah masih menunggu, sudah disetujui, atau ditolak
- Membatalkan pengajuan yang belum diproses, melihat riwayat, dan memberi ulasan setelah perjalanan selesai

Untuk staf transportasi:

- Melihat jumlah pesanan yang masuk di beranda
- Memeriksa dokumen, lalu menyetujui atau menolak pengajuan
- Mendapat peringatan kalau ada pesanan lain dengan jenis kendaraan yang sama di waktu yang bertumpuk, lalu menolak dengan alasan yang otomatis terisi
- Memilih kendaraan dan driver. Sistem menolak kalau kendaraan atau driver yang sama dipakai di waktu yang sama
- Membuka WhatsApp driver dengan pesan tugas yang sudah terisi, tinggal ditekan Kirim
- Melihat seluruh riwayat dengan filter, lalu mengunduhnya sebagai file Excel

## Hak akses

Ada empat peran di database: mahasiswa, staf, driver, dan admin. Pada demo hanya mahasiswa dan staf yang dipakai. Driver tidak punya akun karena dihubungi staf lewat WhatsApp. Akun yang baru mendaftar otomatis menjadi mahasiswa, sedangkan peran staf diatur langsung di database.

## Teknologi

- Bahasa: TypeScript, HTML, CSS, dan SQL
- Framework: SvelteKit 3 (Svelte 5) dengan Vite
- Library: @supabase/supabase-js, exceljs, ESLint, Prettier, svelte-check
- Database dan backend: Supabase (PostgreSQL, Auth, Storage)
- Login: Google OAuth2 dan email dengan kata sandi
- CI: GitHub Actions
- Hosting dan CD: Vercel

## Struktur folder

```
src/
  lib/
    layanan/          kode yang mengambil dan mengubah data (query Supabase)
    komponen/         komponen tampilan seperti Navbar, Banner, dan AuthLayout
    format.ts         fungsi bersama untuk tanggal, rupiah, dan label status
    ekspor.ts         pembuatan file Excel
    sesi.svelte.ts    status login dan peran pengguna
    supabase.ts       koneksi ke Supabase
  routes/             halaman: login, daftar, beranda, tarif, pesan, riwayat, profil, staff
supabase/
  migrations/         perubahan database untuk keamanan, integritas data, dan data demo
  seed_simulasi.sql   data simulasi kendaraan dan driver
docs/
  erd.png             diagram basis data
```

Halaman di folder `routes` dibuat hanya untuk menampilkan dan menerima input. Query ke database dipisahkan ke folder `lib/layanan` supaya kodenya lebih rapi dan mudah dicari.

## Rancangan basis data

![Diagram basis data GOTRANS](docs/erd.png)

Hubungan antar tabel:

- Satu pengguna (profiles) bisa mengajukan banyak pemesanan, dan juga menulis banyak ulasan.
- Satu pengguna bisa memiliki paling banyak satu data driver (untuk driver yang punya akun).
- Jenis kendaraan dipakai oleh banyak kendaraan, banyak tarif, dan banyak pemesanan.
- Tujuan dipakai oleh banyak tarif dan banyak pemesanan.
- Satu kendaraan dan satu driver bisa muncul di banyak pemesanan.
- Satu pemesanan punya banyak dokumen dan banyak log harian, serta paling banyak satu ulasan.

Supaya data tetap benar, ada beberapa aturan di database:

- Kendaraan atau driver yang sama tidak boleh dipakai dua pesanan aktif pada waktu yang tumpang tindih. Aturan ini berupa exclusion constraint di PostgreSQL.
- Tanggal kembali tidak boleh lebih awal dari tanggal berangkat.
- Ada index pada kolom yang sering dipakai untuk mencari, yaitu pemohon, status, tanggal berangkat, driver, dokumen per pemesanan, dan tarif per tujuan.

## Keamanan

- Autentikasi memakai Supabase Auth, dengan Google OAuth2 dan email.
- Row Level Security aktif di semua tabel. Mahasiswa hanya bisa melihat pesanannya sendiri, staf bisa melihat dan memproses semua pesanan, dan driver hanya bisa membaca profil pemohon yang sedang ditugaskan kepadanya.
- Peran disimpan di kolom role pada tabel profiles. Sebuah trigger memastikan hanya admin yang bisa mengubah role, jadi pengguna tidak bisa menaikkan perannya sendiri.
- Trigger lain membatasi mahasiswa agar hanya bisa membatalkan pengajuan, tidak bisa mengubah kendaraan, driver, tarif, atau jadwal.
- Izin DKP disimpan di bucket Storage yang privat. Staf membukanya lewat tautan sementara yang berlaku 5 menit.
- Kunci rahasia tidak disimpan di repositori. File .env diabaikan oleh Git.

## CI/CD

Setiap kali kode di-push ke GitHub, GitHub Actions menjalankan npm ci, npm run lint, dan npm run build. Repositori ini juga terhubung ke Vercel, sehingga versi terbaru langsung di-deploy otomatis setelah push ke branch main.

## Menjalankan di komputer sendiri

```
npm install
npm run dev
```

Buat file .env di folder utama, lalu isi dengan nilai dari Supabase (Project Settings, API):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_KEY=...
```

Untuk memeriksa kode: `npm run check` dan `npm run lint`.

## Akun untuk percobaan

- Staf transportasi: staf@gotrans.test (kata sandi diberikan saat presentasi)
- Mahasiswa: daftar sendiri lewat tombol Buat akun, atau masuk dengan akun Google

## Alur pengujian

1. Masuk sebagai mahasiswa, lengkapi profil, lalu buka menu Pengajuan.
2. Isi form dan unggah izin DKP, lalu kirim. Statusnya muncul di beranda sebagai menunggu persetujuan.
3. Masuk sebagai staf di jendela lain. Beranda menampilkan jumlah pesanan masuk.
4. Buka menu Verifikasi, lihat dokumen, lalu setujui dengan memilih kendaraan dan driver. WhatsApp driver terbuka dengan pesan tugas.
5. Kembali ke akun mahasiswa. Statusnya berubah menjadi disetujui, lengkap dengan nama kendaraan dan driver.
6. Ajukan pesanan lain pada jam yang sama dengan jenis kendaraan yang sama. Staf akan melihat peringatan jadwal bertumpuk dan bisa menolaknya.
7. Buka menu Riwayat pada akun staf, lalu unduh datanya sebagai file Excel.

## Catatan dan kekurangan

- Pemindahan halaman berdasarkan peran dijalankan di browser. Perlindungan data yang sebenarnya ada di Row Level Security dan trigger database. Pengecekan peran di sisi server belum dibuat.
- Pesan ke driver belum terkirim sepenuhnya otomatis karena WhatsApp perlu ditekan Kirim oleh staf. Pengiriman otomatis membutuhkan WhatsApp Business API yang berbayar.
- Halaman admin dan driver sudah ada, tetapi belum dipakai pada demo.
- Belum ada pengujian otomatis. Pemeriksaan yang berjalan di CI baru lint dan build.
