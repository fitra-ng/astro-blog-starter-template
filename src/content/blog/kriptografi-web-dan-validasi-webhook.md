---
title: "Kriptografi Web dan Validasi Webhook HMAC-SHA256"
description: "Memanfaatkan Web Crypto API bawaan browser untuk CSPRNG, inspeksi JWT yang aman, dan verifikasi webhook GitHub."
pubDate: 2026-12-23
category: "Kriptografi"
readTime: "5 mnt baca"
---

Browser modern menyediakan **Web Crypto API** (`crypto.getRandomValues` dan `crypto.subtle`) yang aman secara kriptografis tanpa perlu library eksternal tambahan.

## Kenapa `Math.random()` Tidak Boleh untuk Secret?

`Math.random()` adalah generator angka semu (PRNG) yang tidak dirancang untuk keamanan. Untuk membuat token, session ID, atau webhook secret, selalu gunakan **CSPRNG**:

```js
const bytes = new Uint8Array(32); // 256-bit
crypto.getRandomValues(bytes);
const secret = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
```

Anda bisa mencoba generator CSPRNG siap pakai di [Security Workbench](/tools#secrets).

## Validasi Webhook GitHub dengan HMAC-SHA256

Saat GitHub mengirim event `push` ke server Anda, GitHub menyertakan header:

```text
X-Hub-Signature-256: sha256=<digest_hmac>
```

Server harus menghitung ulang HMAC-SHA256 dari body mentah menggunakan secret yang disimpan di environment variable, lalu membandingkannya dengan perbandingan **constant-time** (`hash_equals` di PHP atau `crypto.timingSafeEqual` di Node.js) untuk mencegah timing attack.

Coba simulasikan sendiri tanda tangan webhook dan inspeksi klaim JWT secara offline di [Inspektor JWT & HMAC-SHA256](/tools#crypto).
