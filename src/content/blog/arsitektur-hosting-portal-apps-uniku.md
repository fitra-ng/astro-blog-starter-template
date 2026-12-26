---
title: "Arsitektur Hosting Portal Apps UNIKU"
description: "Bagaimana kode mahasiswa di GitHub di-build via Coolify Railpack, diisolasi per container, dan diterbitkan lewat Cloudflare Tunnel."
pubDate: 2026-12-25
category: "Infrastruktur"
readTime: "5 mnt baca"
---

Setiap aplikasi yang disetujui di `apps.uniku.ac.id` tidak dijalankan di server yang sama dengan portal utama. Pemisahan ini mengikuti prinsip **least privilege** dan **blast-radius containment**.

## Alur Deployment

1. **Otentikasi SSO Kampus**: Mahasiswa masuk dengan akun Google `@uniku.ac.id` (dengan `prompt=select_account` dan validasi domain `hd`).
2. **Validasi & Persetujuan Admin**: Slug diperiksa terhadap daftar reserved/blacklist, lalu admin menyetujui dan menentukan `start_command` bila diperlukan.
3. **Provisioning Otomatis**: Portal memanggil Coolify API untuk membuat aplikasi di server mahasiswa (`sv9-vm91`) dengan batas CPU `0.5` dan RAM `512M`, lalu mendaftarkan ingress Cloudflare Tunnel + CNAME DNS `<slug>-apps.uniku.ac.id`.
4. **Auto-Deploy via Webhook**: Push ke branch utama GitHub memicu webhook yang diverifikasi dengan tanda tangan **HMAC-SHA256** (`X-Hub-Signature-256`).

## Isolasi Jaringan

- Container mahasiswa tidak diberi akses ke jaringan internal kampus maupun database portal utama.
- Hanya trafik HTTP publik yang masuk melalui Cloudflare Tunnel — tidak ada port database atau panel admin yang diekspos ke internet.
- Audit keamanan di portal bersifat **pasif** (hanya membaca metadata GitHub publik, OSV.dev, header HTTP, dan uji eksposur `/.env` & `/.git/config`).
