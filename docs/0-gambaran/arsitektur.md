# Arsitektur kode Portline

> **Tahap:** gambaran · **Untuk:** siapa pun yang baru masuk atau mau merevisi struktur · **Diperbarui:** 2026-12-05
> **Aturan mengikat:** [AGENTS.md](../../AGENTS.md) (kontrak builder, warna, skala) · **Terkait:** [Status](status.md), [Bangun](../1-bangun/bench.md), [Uji](../2-uji/uji.md), [Rilis](../3-rilis/rilis.md)
> **Isi:** di mana setiap jenis file berada, arah ketergantungan antar folder, dan alat build.

## Peta folder

Seluruh kode port ada di `sims/port/`. Satu folder, satu peran, searah dengan alur kerja **bangun → uji → rilis**.

```
sims/port/
  core/      kit bersama semua model: style (TOY, PORT, SCALE_CLASS, toyMat, rbox, createToyStage), parts (barrel),
             stage, UI (ui, select, thumbs, avatar), loading, logos
  models/    pembuat objek menurut peran fisik: ships/  vehicles/  infra/  props/   (+ barrel ships.js dst.)
  world/     penempatan dan skenario: portmap/ (peta pelabuhan, sections/), world.js (skenario film), paths.js
  apps/
    1-build/    port-bench                       ← PEMBUAT: satu objek, animasi rentang penuh, penggaris skala
    2-test/     port-look, port-collide, capture/ ← UJI: di tempat, tabrakan, kamera QA tersimpan
    3-release/  port-map, port-film               ← RILIS: peta pelabuhan dan film
  assets/    logo Koneksea (salinan dari docs/)
  check.mjs  smoke.mjs  run.mjs                  alat tahap uji dan rilis
```

Nama sim (`port-bench`, `port-map`, …) adalah nama foldernya dan nama halaman build-nya (`simulator-out/dist/<nama>.html`).
`sims/find-sim.mjs` mencarinya di folder bertingkat.

## Arah ketergantungan

```
apps/*  →  world/  →  models/  →  core/        (tidak pernah ke arah sebaliknya)
semua   →  sims/kit/ (mesin netral: runtime, HUD, director)      tidak ada import ke airport-*
```

- `models/` mengimpor hanya dari `core/` (lewat barrel `core/parts.js` dan `core/style.js`).
- `world/` boleh mengimpor `models/`; `models/` tidak boleh mengimpor `world/`.
- Modul besar dipecah menjadi folder di samping barrel bernama sama (`core/parts.js` → `core/parts/`,
  `models/infra/crane.js` → `crane/`, `world/portmap/index.js` → `portmap/sections/`); impor dari barrel.
- Dipaksa oleh `npm run port:check` (tidak ada import ke `airport-*`, import terselesaikan, tidak ada identifier hilang).

## Di mana apa

| Cari | Lokasi |
|---|---|
| Palet warna, material toy, kelas skala | `core/style.js` |
| Helper geometri, `tpl`, `Parts`, tekstur, roda | `core/parts.js` → `core/parts/*` |
| Logo Koneksea (`logoPlate()`) | `core/logos.js` + `assets/` |
| Kapal (satu bentuk lambung berloft: haluan raked, bulbous, bilge, transom) | `models/ships/` |
| Crane tambat STS, MHC, gerbang, dermaga, air, pagar, pohon | `models/infra/` |
| Truk, traktor terminal, reach stacker, straddle, RTG, forklift | `models/vehicles/` |
| Peti 20/40 ft, reefer, orang berskala | `models/props/` |
| Peta pelabuhan 3D (tanjung, tiga dermaga jari, teluk kota, depo kereta) | `world/portmap/` |
| Jadwal dan jalur film, `pose(t)`, benda untuk uji tabrakan | `world/world.js` |
| Kamera, klik, UI produk film | `apps/3-release/port-film/film.js` |
| Daftar model bench, panel, UI katalog | `apps/1-build/port-bench/` |
| Konfigurasi kamera tersimpan untuk still (`--config`) | `apps/2-test/capture/*.json` (`truck-*.json` menyorot kabin merah di `port-bench`) |
| Build halaman, capture video, uji tabrakan headless | `sims/build.mjs`, `sims/capture.mjs`, `sims/run-collide.mjs` |

Lampiran: sistem hulu dari kerangka `simulator` (Rampline, Plantline, Buildline, Stockline) hidup di
`sims/airport-*`, `plant-*`, `site-*`, `warehouse-*` dan tidak dipakai Portline.

## Gaya visual

Gaya toy dari kit (bevel, matte, pastel) tetap dasar proyek, dengan aturan luas di AGENTS.md §2: makin luas
permukaan, makin tenang warnanya. `core/select.js` menggambar pita rute dua sisi (dulu terpotong dari atas).

## Pasang di mesin baru

```
npm install && npx playwright install chromium
```

Node.js 20+. Untuk video: `ffmpeg` di PATH (Windows: `winget install Gyan.FFmpeg`, lalu buka terminal baru).
Python 3 hanya untuk skrip suara (belum dipakai Portline).
