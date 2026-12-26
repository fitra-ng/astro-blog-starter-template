---
title: "Panduan Meraih Security Grade A+ di Portal Apps UNIKU"
description: "Langkah praktis memenuhi 11 kontrol keamanan pasif (100/100) untuk aplikasi Astro, Laravel, Node.js, dan Python."
pubDate: 2026-12-26
category: "Audit & Standar"
readTime: "4 mnt baca"
---

Portal Aplikasi Mahasiswa Universitas Kuningan (`apps.uniku.ac.id`) menjalankan audit keamanan pasif setiap kali aplikasi Anda dipindai atau secara berkala setiap hari. Skor maksimal adalah **100/100 (Grade A+)**.

## Ringkasan Bobot Audit (100 Poin)

| Kategori | Kontrol | Poin |
| --- | --- | --- |
| Repo Hygiene | Tidak ada file sensitif (`.env`, `.key`, `.sql`) | 20 (kritis) |
| Repo Hygiene | `.gitignore` di root repository | 10 |
| Dependensi | 0 CVE pada lockfile via OSV.dev | 15 |
| HTTP Headers | `Content-Security-Policy` | 10 |
| HTTP Headers | `X-Content-Type-Options: nosniff` | 7 |
| HTTP Headers | `X-Frame-Options` / `frame-ancestors` | 7 |
| HTTP Headers | `Referrer-Policy` | 6 |
| HTTP Headers | `Permissions-Policy` | 5 |
| Information Leak | Tidak membocorkan `X-Powered-By` | 5 |
| Exposure | `/.env` mengembalikan 404 | 10 (kritis) |
| Exposure | `/.git/config` mengembalikan 404 | 5 (kritis) |

> Apabila salah satu kontrol **kritis** gagal, skor otomatis dibatasi maksimum **55/100** meskipun seluruh header HTTP sudah benar.

## Langkah Cepat untuk Situs Statis / Astro

1. Simpan `public/serve.json` berisi header keamanan (bisa Anda salin langsung dari [Security Workbench](/tools#headers)).
2. Pastikan tidak ada script inline (`is:inline`) sehingga `script-src 'self'` berjalan tanpa error.
3. Jalankan `npm audit` dan pastikan `package-lock.json` selalu terbaru.
4. Uji estimasi skor Anda di [Simulator Scorecard](/tools#scorecard) sebelum mendaftarkan aplikasi.
