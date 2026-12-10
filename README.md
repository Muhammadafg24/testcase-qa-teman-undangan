# Tracker Test Case QA — Web Undangan Teman Undangan

> **PROYEK KONSEP — bukan klien berbayar.** Proyek ini dibuat berdasarkan brief Portolabs
> ["Pembuatan Manual Testcase QA - Web aplikasi Teman Undangan"](https://portolabs.id/app/brief/pembuatan-manual-testcase-qa-web-aplikasi-teman-undangan)
> oleh **Made Supardi** (published 28 Apr 2026). Isi brief aslinya cuma satu baris:
> *"Membuat test case manual yang terstruktur sesuai format spreadsheet agar mudah
> dieksekusi, ditrack, dan dianalisis oleh QA, Dev, dan stakeholder."* — tidak ada
> dataset, stack, atau daftar deliverable, jadi scope di sini adalah interpretasi
> saya atas brief itu, seperti proyek konsep Portolabs sebelumnya. Teman Undangan
> bukan klien saya, tidak ada testimoni, dan tidak ada angka hasil nyata.

## Yang dibangun

Web app tracker test-case + file kasus uji format spreadsheet, untuk modul-modul
demo web undangan (countdown, jadwal akad/resepsi, galeri, RSVP/buku tamu,
link generator, tema) — alur yang saya kuasai dari demo web undangan yang
sudah saya bangun sebelumnya.

### `testcases.csv` — 30 kasus uji format spreadsheet

Kolom: `id, modul, skenario, langkah, hasil_yang_diharapkan, prioritas, status_awal`

| Modul | Jumlah | Contoh |
|---|---|---|
| Countdown | 4 | Hitung mundur jalan, tanggal lewat tampil 00, zona WIB, tampil di HP |
| Jadwal akad/resepsi | 4 | Tanggal & jam tampil, lokasi tampil, tambah ke kalender |
| Galeri | 4 | Semua gambar tampil, klik membesar, next/prev, fallback gambar rusak |
| RSVP / buku tamu | 6 | Submit tersimpan, validasi nama/ucapan kosong, karakter khusus, label data contoh |
| Link generator | 4 | Link unik per nama, spasi ter-encode, salin link, buka link tampil nama tamu |
| Tema | 4 | Ganti tema adat/general, tema bertahan setelah refresh, 200 tema terdaftar |
| Umum | 4 | Layar HP 360px, tanpa scroll horizontal, loading < 3 detik, tanpa error console |

Tiap kasus uji punya langkah konkret dan hasil yang diharapkan yang bisa dicek
ya/tidak — bukan sekadar "cek apakah bagus".

### `index.html` + `app.js` + `styles.css` — dashboard tracker

- Muat `testcases.csv` (fetch + parser CSV sendiri, tanpa library) dan tampilkan sebagai tabel.
- Filter per modul dan per status (Semua / Belum dites / Lulus / Gagal), plus kolom cari.
- Klik status untuk mengubahnya: Belum dites → Lulus → Gagal → Belum dites.
  Status tersimpan di `localStorage`, ada tombol reset.
- Hitung progres: total kasus, % lulus/gagal/belum dites, plus progres per modul.
- Tombol **Export CSV**: unduh status terbaru sebagai CSV (format spreadsheet yang sama).
- HTML/CSS/JS tanpa framework, responsif, SEO friendly (meta/OG/JSON-LD/robots/sitemap).

## Cara jalanin

```bash
# dari folder project ini
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

> Jangan dibuka langsung sebagai `file://` — `fetch("testcases.csv")` diblokir
> browser kalau dibuka tanpa server, tabel akan kosong.

## Cara pakai tracker

1. Buka halaman, tabel terisi 30 kasus uji dari `testcases.csv`.
2. Klik status di baris mana pun untuk menandai Lulus/Gagal.
3. Pakai filter modul/status atau kolom cari untuk menemukan kasus tertentu.
4. Klik **Export CSV** untuk mengunduh `testcases-status-terbaru.csv`.

## Catatan jujur

- Status Lulus/Gagal di demo adalah **contoh**, bukan hasil pengujian klien nyata.
- Data contoh (nama tamu "Budi Contoh", ucapan, tanggal acara) dibuat sendiri
  dan jelas dilabeli contoh — bukan data asli.
- Modul yang dites adalah modul demo web undangan, bukan produk komersial.

## Tes lokal

Lihat `test_tracker.py` — 18 tes (struktur CSV, sebaran per modul, elemen
wajib di `index.html`, render lokal HTTP 200, logika parser & progres).
Jalankan: `python3 test_tracker.py`

## File

| File | Isi |
|---|---|
| `index.html` | Dashboard tracker (SEO: meta/OG/JSON-LD) |
| `styles.css` | Gaya dashboard, responsif |
| `app.js` | Muat CSV, filter, ubah status, progres, export |
| `testcases.csv` | 30 kasus uji format spreadsheet |
| `test_tracker.py` | 18 tes lokal |
| `robots.txt`, `sitemap.xml` | SEO |
| `README.md` | Dokumen ini |
