# Jasdor by Gina — Web Jasa Order Online Fore Coffee

Aplikasi web pemesanan mandiri (*self-pickup*) khusus **Fore Coffee** bergaya **Retro Modern** untuk **Jasdor by Gina**.

## Fitur Utama

1. **Khusus Fore Coffee (79 Menu Lengkap dalam 13 Kategori)**
   - Mencakup seluruh kategori resmi: *Cheesy Blast, Favorite Choice, Fore Signature, Coffee, Americano Series, Non Coffee, Fore Junior, FOREveryone 1L, Fore Deli, Ice Blended, Refresher, Tea,* dan *Others*.
   - Menampilkan harga diskon Gina berdampingan dengan harga resmi outlet yang dicoret beserta nominal penghematannya.
2. **Racikan Minuman Lengkap Ala Aplikasi Fore**
   - Pilihan suhu (*Iced / Hot*), ukuran cup (*Regular / Large*), tingkat manis (*Normal / Less Sweet*), takaran es (*Normal, Less, More, Es Pisah, No Ice*), tambahan *Espresso Shot*, ganti susu (*Soy, Oat, Almond*), tambahan sirup, serta *topping*.
3. **Pemilihan Cabang Fore Se-Indonesia + GPS Terdekat**
   - Dilengkapi koordinat puluhan cabang Fore di berbagai kota besar Indonesia dengan pengurutan jarak terdekat otomatis (GPS), filter kota, kolom pencarian, serta fitur **Ketik Cabang Manual** yang mendukung seluruh 420+ cabang Fore di Indonesia.
4. **Bon Pesanan Interaktif + Promo & Diskon Pesan Banyak**
   - Hitung otomatis potongan bertingkat (*Hemat pesan banyak* mulai 3 item & 5 item), kode voucher promo (`GINAHEMAT`, `NGOPIBARENG`), opsi tas belanja kain, serta kartu *stamp* loyalitas berbasis nomor WhatsApp.
5. **Halaman Kode Pesanan, QRIS & Bukti Bayar (`/pesanan/:kode`)**
   - Menghasilkan format pesan WhatsApp otomatis ke nomor Gina, menampilkan QRIS, unggah bukti bayar langsung di web, pantau 4 tahap status pesanan (*Pesanan terkirim, Diproses Gina, Siap diambil di Fore, Selesai*), cetak struk, serta fitur **Ubah/Ganti Pesanan**.
6. **Dapur Admin Gina (`/admin`)**
   - Kata sandi awal: `gina123` (dapat diganti di menu Pengaturan).
   - Saklar 1-klik **Buka / Tutup Toko**, kelola status pesanan masuk & nama/kode pickup Fore, balas cepat ke WhatsApp pembeli, edit harga/stok 79 menu Fore (termasuk setel diskon massal %), unggah gambar QRIS asli Gina, dan kelola kode voucher.

## Cara Menjalankan di Komputer Lokal

Pastikan **Node.js** (versi 18 ke atas) sudah terpasang, lalu jalankan:

```powershell
npm start
```

Buka di browser:
- **Halaman Pelanggan:** `http://localhost:3456`
- **Halaman Admin Gina:** `http://localhost:3456/admin` (Sandi awal: `gina123`)
