---
title: "Mencegah XSS dan Kebocoran Secret di Aplikasi Web"
description: "Kebiasaan sederhana menghindari innerHTML, eval(), serta commit .env yang paling sering menjatuhkan skor keamanan."
pubDate: 2026-12-24
category: "AppSec"
readTime: "4 mnt baca"
---

Dua kerentanan paling umum pada proyek mahasiswa adalah **Cross-Site Scripting (XSS)** dan **kebocoran kredensial (`.env`, API key, atau dump `.sql`)** di repository GitHub publik.

## 1. Hindari DOM Sink Berbahaya

Jangan pernah merangkai HTML dari input pengguna lalu memasukkannya lewat `innerHTML`, `outerHTML`, atau `document.write()`. Gunakan API yang aman secara default:

```js
// Hindari
el.innerHTML = `<p>${userInput}</p>`;

// Gunakan
const p = document.createElement("p");
p.textContent = userInput;
el.replaceChildren(p);
```

Padukan praktik ini dengan header `Content-Security-Policy: script-src 'self'` agar browser ikut memblokir eksekusi script inline yang tidak diizinkan.

## 2. Jangan Pernah Commit File `.env`

Selalu periksa `.gitignore` sebelum `git push` pertama:

```text
.env
.env.*
!.env.example
node_modules/
vendor/
*.pem
*.key
*.sql
```

Jika sebuah secret terlanjur ter-push ke repository publik, menghapus file di commit baru **tidak cukup** karena riwayat git masih menyimpannya. Segera **rotasi (ganti)** secret/password tersebut di layanan terkait, lalu bersihkan riwayat git bila perlu.
