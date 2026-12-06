# Status proyek, hutang teknis, dan langkah berikut

> **Tahap:** gambaran · **Untuk:** perencana dan peninjau · **Diperbarui:** 2026-12-05
> **Terkait:** [Arsitektur](arsitektur.md), [Rencana Denah v4](../../reports/Rencana%20Pengembangan%20%26%20Integrasi%20Multi-Terminal%20%28v4%29.md)
> **Cara pakai:** satu-satunya tempat untuk "apa yang sudah, apa yang belum". Ubah di sini saat status berubah.

## Sudah selesai

| Hal | Keterangan |
|---|---|
| Sistem hulu dihapus | `sims/airport-*`, `plant-*`, `site-*`, `warehouse-*`, gif demo hulu, dan `SKILL.md` hulu dihapus; `port:check` tetap menolak import `airport-*` agar tidak ada yang menyalinnya kembali |
| Lepas dari kit airport | Tidak ada import dari `sims/port/` ke `airport-*`; kode yang dipakai disalin ke `core/` dan `models/` |
| Struktur `sims/port/` | `core`, `models`, `world`, tiga tahap di `apps/` |
| Tahap kerja | `npm run port:build`, `port:test`, `port:release` dengan gerbang (lihat [Rilis](../3-rilis/rilis.md)) |
| File besar dipecah | Semua file di bawah ~500 baris (terbesar `world.js` 495); `portmap/index.js` jadi `portmap/sections/*` |
| Uji | Pengecekan dokumen dan statis, smoke langsung, uji tabrakan, still QA |
| Bebas dari gaya toy | AGENTS.md §1 "Fidelity": tepi tajam (`rb(...,0)`, `P.sharp`, `box`), finish matte/satin/coat, stage `look: 'neutral'` untuk bench, `setShadowSpan`, `near` kamera; warna luas wajib dari `PORT` (ditegakkan `port:check`) |
| Penjaga cache | `tpl` memperingatkan bila satu key dipakai dua builder berbeda |

## Hutang teknis yang diketahui

- `portmap/sections/*` menerima banyak argumen (hasil pemecahan mekanis); bisa dikelompokkan jadi satu objek konteks.
- **Skala:** migrasi selesai (Fase 0–4): aturan satu skala nyata di AGENTS.md §1b, penjaga `port:scale --check` di `port:test`. Film family masih di skala lama lewat `core/scale.js` (D5). Hutang tersisa: reach stacker dan empty handler, `gc-vehicles.js`, rack reefer, apron pier B, retime film. Lihat [Migrasi skala](migrasi-skala.md) §6.
- `TOY.blue` (48 pemakaian), `orange` (20), `white`, `yellow`, `teal` masih dipakai langsung di model. Dibolehkan untuk livery dan sinyal (area kecil), tetapi belum diaudit satu per satu apakah ada yang menjadi area luas.
- `M.glass` default masih berlapis clearcoat (`M.glassMatte` sudah tersedia); cat `paint: true` default masih clearcoat 0,35 (bisa diubah per material lewat `clearcoat`). Model lama belum dipindah ke finish yang lebih matte.
- `look: 'world'` (latar lavender untuk peta dan film) dipertahankan karena UI film dirancang di atasnya; `port-look` memakainya juga.
- `models/infra/cfs-city/` membawa helper dan teks default "AURORA CARGO" dari kit lama (ditimpa pemanggil).
- Helper linkage dan tali–puli kini ada (`core/parts/linkage.js`: `ropeTangent`, `spanBetween`, `ramStrokeCheck`) tetapi builder yang sudah ada belum dimigrasikan ke sana.
- `port-film` belum di-obfuscate pada rilis (hanya `port-map`).

## Belum dikerjakan

- MP4 terakhir lebih tua dari penggantian kabin merah: capture ulang.
- Belum ada suara untuk Portline (butuh Python 3 dan `score.py` seperti sistem lain).
- Pass proporsi berbasis referensi (spesifikasi STS, reach stacker, RTG) dan denah Tanjung Priok
  (satu terminal rinci, sisanya latar sederhana) pernah dibahas, belum dikerjakan.
- Roadmap objek per terminal ada di [Rencana v4 §6](../../reports/Rencana%20Pengembangan%20%26%20Integrasi%20Multi-Terminal%20%28v4%29.md);
  usulan §9 di [Aturan kapal, dermaga, dan alat](../../reports/Aturan%20kapal%2C%20dermaga%2C%20dan%20alat.md) belum diterapkan ke AGENTS.md.

## Peringatan uji tabrakan

Uji tabrakan memakai kotak seluruh badan: kabin tinggi di atas sasis rendah bisa melaporkan sentuhan yang tidak ada.
Periksa pasangan seperti itu lewat close-up (`port-look` + konfigurasi capture) sebelum menambahnya ke daftar yang diizinkan.
