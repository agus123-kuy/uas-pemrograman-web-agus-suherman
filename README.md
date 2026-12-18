# BayarKita — Aplikasi Web Pembayaran Tagihan & Pengisian Pulsa

Aplikasi web **frontend (client-side)** berbasis **HTML5, CSS3, Tailwind CSS (CDN), dan Vanilla JavaScript (ES6+)** yang dirancang dengan pendekatan **mobile-first** (NIM Genap) menggunakan palet warna hijau/teal modern.

## Cara Menjalankan
Cukup ekstrak file ZIP lalu buka file `index.html` langsung di browser (Chrome / Edge / Firefox). Tidak memerlukan server backend atau instalasi paket.

## Fitur Utama
1. **Dashboard / Beranda** — Saldo simulasi (bisa disembunyikan & top-up), tombol akses cepat layanan, promo banner, dan ringkasan 3 transaksi terakhir.
2. **Bayar Tagihan Umum** — Listrik PLN, PDAM, Internet, dan Seminar/Event lengkap dengan validasi input, pengecekan tagihan simulasi, rincian pokok + denda, serta jatuh tempo.
3. **Biaya Kuliah / SPP (Fitur Unggulan)** — Pencarian berdasarkan **NIM (12 digit)** untuk menampilkan daftar cicilan satu semester dan **multi-select checkbox** dengan perhitungan total otomatis, serta pencarian langsung via **Kode Tagihan** (contoh: `986248962486438`).
4. **Isi Pulsa & Paket Data** — Deteksi provider otomatis dari prefix nomor HP (Telkomsel, XL Axiata, Indosat, Tri, Smartfren, Axis), pilihan nominal reguler, nominal custom, dan paket data populer.
5. **3 Metode Pembayaran Realistis** — Virtual Account (BCA/BNI/Mandiri), QRIS (generator `qrcode.js` + timer countdown 5 menit), dan Bayar di Teller/Kasir (kode pembayaran + lokasi simulasi).
6. **Riwayat Transaksi & Struk** — Tersimpan otomatis di `localStorage`, dilengkapi pencarian/filter kategori, hapus riwayat, modal bukti pembayaran, cetak struk (`window.print()`), dan unduh PDF (`jsPDF`).
7. **UI/UX & Aksesibilitas** — Dark/Light mode toggle, navigasi bawah khusus mobile, tab navigasi atas untuk desktop, loading spinner, toast notification, serta atribut ARIA dasar.

## Data Dummy untuk Uji Coba
- **PLN (12 digit):** `123456789012`, `123456789013`, `123456789014`, `123456789015`, `123456789016`
- **PDAM (10 digit):** `8800112233`, `8800112234`, `8800112235`
- **Internet (10 digit):** `1212000991`, `1212000992`, `1212000993`
- **Seminar:** `SEM2026AI`, `EVT2026UX`, `SEM2026DEV`
- **NIM SPP (12 digit):** `231011402716`, `231011400001`, `231011400002`
- **Kode Tagihan SPP:** `986248962486438` (UTS), `986248962486439` (UAS)
