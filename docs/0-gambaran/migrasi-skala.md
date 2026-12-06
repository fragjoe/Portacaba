# Migrasi skala: semua objek ke skala nyata (k = 1)

> **Tahap:** gambaran (pekerjaan lintas tahap) · **Untuk:** pembuat model dan pemilik keputusan · **Diperbarui:** 2026-12-05
> **Status:** Fase 0–4 selesai. Aturan di AGENTS.md sudah satu skala nyata. Tersisa hutang kecil (§6) dan retime film (D5).
> **Terkait:** [Status](status.md), [AGENTS.md](../../AGENTS.md) §1 dan §1b, [Aturan kapal §5](../../reports/Aturan%20kapal%2C%20dermaga%2C%20dan%20alat.md), [Uji](../2-uji/uji.md)
> **Isi:** apa yang membesar sekarang, target, rencana per fase, kriteria selesai, dan keputusan yang masih terbuka.

## 1. Keadaan sekarang (diukur, bukan diklaim)

Alat ukur: `npm run port:scale` membangun semua model katalog, mengukur kotak batas sebenarnya, dan membandingkannya dengan
`sims/port/scale/reference.json`. Angka beku sebelum migrasi ada di `sims/port/scale/baseline.json` (2026-12-05).

| Kelompok | Jumlah (dari 56 entri katalog) | Skala terukur | Catatan |
|---|---|---|---|
| Nyata | 33 | ≈ 1,0 | semua kapal, bangunan, dermaga, pohon, tug, MHC |
| Membesar | ±9 | 1,3–1,5 | peti dan sasis, traktor, reach stacker, straddle, forklift, mobil patroli |
| Berlabel `terminal` tetapi nyaris nyata | ±12 | 0,9–1,2 | RTG, ekskavator, loader, dump truck, tiang lampu, reefer rack |
| Bercampur | 4 | 0,55–1,0 | STS: outreach nyata, tetapi gauge rel 20 m (nyata 30,48 m) dan tinggi lebih rendah |

Konstanta `BOX` (peti 40 ft): kode 16,0 × 3,6 × 3,4 vs ISO 668 12,192 × 2,591 × 2,438, jadi k = 1,31 / 1,39 / 1,39.
Sebab kapal sudah nyata, kapal Panamax 32 m hanya memuat ±9 baris peti (nyata 13).

Koreksi atas dokumen lama: label `@scale terminal` tidak menunjukkan skala sebenarnya (hanya ±9 dari 22 yang membesar),
dan AGENTS.md §1b menyebut mobil `real` padahal mobil patroli terukur 1,44–1,49×.

Keterbatasan data: nilai nyata di `reference.json` bertanda `confidence`. Hanya ISO 668 dan lebar Panamax berstatus
`high`; sisanya `medium` atau `low` dan **harus diganti referensi terkunci (SOP Tahap 1) sebelum objek itu dikonversi**.

## 2. Keputusan (Fase 0)

| # | Keputusan | Status |
|---|---|---|
| D1 | **Target: satu skala nyata (k = 1)**; kelas `terminal` dan `gse` dihapus, manusia 1,75 m | disetujui (arah) |
| D2 | Yang diubah hanya kelompok yang terbukti membesar; kapal, bangunan, dermaga, pohon, RTG, alat berat tidak disentuh | disetujui (arah) |
| D3 | Struktur crane tetap; hanya fitur manusia dan gauge rel yang diturunkan ke nilai nyata | usulan |
| D4 | **Kebijakan tata letak:** footprint dermaga, jalan, dan zona **tetap** (denah v3 sudah dalam meter nyata); yard diisi **lebih padat** dengan peti nyata, jadi jumlah slot dan TEU naik | **disetujui 2026-12-05** |
| D5 | **Film:** film family (`port-film`, `port-look`, `port-collide`) **dibekukan di skala lama** lewat `useLegacyScale()` (`core/scale.js`) sampai jadwal film disetel ulang; `port-map` dan `port-bench` memakai skala nyata | diterapkan secara teknis (usulan awal dijalankan); retime film tetap terbuka |
| D6 | Aturan di AGENTS.md (MUST skala, §1b) **belum diubah**; diubah di akhir Fase 2 agar aturan tidak bertentangan dengan kode di tengah migrasi | disetujui |

D4 sudah diputuskan. Sampai D5 (film) diputuskan, jadwal film tidak boleh disentuh; Fase 3 untuk `port-map` bisa jalan lebih dulu. Fase 1–2 tidak bergantung pada D5.

Akibat D4 untuk Fase 3: lebar lajur, jarak antar-baris RTG, dan jarak crane dihitung ulang dari peti nyata di dalam footprint yang sama; jumlah bay dan slot di `pb-layout.js` naik (kira-kira × 1,3 per baris dan × 1,3 per bay); angka kapasitas yang tampil di UI mengikuti hitungan baru.

## 3. Rencana

| Fase | Isi | Selesai bila |
|---|---|---|
| **0 · Keputusan dan beku** | cabang, alat ukur, baseline angka dan render, dokumen ini | `port:scale` jalan; `baseline.json` ada; render baseline disimpan |
| **1 · Satu sumber ukuran** | **selesai.** Angka turunan peti memakai konstanta (`BOX_ON_CHASSIS`, `DECK_Y`, `ROW_PITCH`, `EMPTY_HANDLER_CARRY`); `port:check` menolak literal ukuran peti di `world/`. **Nilai `BOX` belum dibalik ke ISO** (lihat catatan eksekusi) | `grep` literal di `world/` kosong; `port:check` hijau; nilai dan render tidak berubah (terbukti) |
| **2 · Konversi objek** (hulu → hilir) | **balik `BOX` ke ISO bersama sasis dan trailer, di langkah yang sama** (satu baris di `containers.js`) → props (peti) → sasis dan trailer → traktor → reach stacker, straddle, empty handler → forklift, mobil patroli → fitur manusia crane dan gerbang → rel STS 30,48 m; kapal tidak diubah, baris peti di kapal dihitung dari `B / BOX.W` | `port:scale --check` hijau untuk semua yang punya referensi; penggaris manusia 1,75 m cocok |
| **3 · Tata letak dan film** | `pb-layout`, `pier-b-yard`, `world.js`: lajur, bay, slot (lebih padat di footprint tetap, D4), lebar jalan, span RTG; jadwal film (D5) | `port-collide` bersih; QA 4 close-up lolos |
| **4 · Verifikasi dan aturan** | ubah AGENTS.md §1 dan §1b menjadi satu skala; hapus `SCALE_CLASS` selain `real`; perbarui SOP dan dokumen | `port:test` dan `port:release` lulus; dokumen sinkron |

Urutan Fase 2 mengikuti ketergantungan: peti dulu karena semua alat angkat dihitung dari ukurannya.

## 3b. Catatan eksekusi Fase 1

- Dari ±136 angka yang cocok dengan 3,6 / 3,4 / 16,0 / 5,1 di `models/` dan `world/`, hampir semuanya kebetulan (kapal, geometri alat, detik). Yang benar-benar turunan peti hanya segelintir; 46 pemakaian `BOX` sudah simbolik.
- Yang diganti: `5,1` (peti di atas sasis) → `BOX_ON_CHASSIS`; `1,5` (dek) → `DECK_Y`; pitch baris `3,4` → `ROW_PITCH` (`pb-layout`, slot reefer, baris kapal gearless); offset handler `5,1` → `EMPTY_HANDLER_CARRY`.
- **Temuan:** membalik `BOX` ke ISO sendirian membuat `port-collide` gagal (peti hero dan peti di crane berbenturan: tinggi peti, sasis, dan tumpukan saling terkait). Balikan dibatalkan; ia harus dilakukan **bersama** konversi sasis, trailer, dan alat angkat di Fase 2, lalu tata letak di Fase 3. Selama Fase 2–3 `port:test` bisa merah di uji tabrakan; itu gejala yang dilacak, bukan kegagalan.

## 3c. Kemajuan Fase 2

**Sakelar skala.** Setiap halaman adalah bundel sendiri dan memilih skalanya sekali di entry-nya (`core/scale.js`): nyata (default) atau lama (`useLegacyScale()`). `BOX` membaca sakelar itu (getter), sehingga film family tetap persis seperti sebelumnya (uji tabrakan hijau, render sama) sementara peta dan bench sudah nyata. Ini membuat migrasi tidak merusak film dan memberi jalan kembali.

| Objek | Status | Cara |
|---|---|---|
| Peti 20/40 ft (`BOX`) | selesai | ISO 668; batang kunci pintu, ujung reefer, dan teks pintu ikut `BOX.W` |
| Sasis terminal, trailer rangka | selesai | dibangun ulang horizontal (12,8 / 13,1 m, lebar 2,5 m); tinggi dek dan roda tetap |
| Traktor terminal, prime mover, kabin merah | selesai | `rescale` 0,78 / 0,78 / 0,72; `fifth` ikut |
| Forklift, follow-me | selesai | `rescale` 0,75 |
| Mobil patroli | selesai | `scale` default 1 (sudah dibangun nyata) |
| Spreader (reach stacker, straddle, EH, RTG) | selesai | lebar end-beam dan twistlock mengikuti `BOX.W` |
| Spreader STS | selesai | mode 20/40/45 ft memakai jarak twistlock ISO (±2,93 / 5,99 / 6,70 m); lebar kontak mengikuti `BOX.W` |
| Straddle carrier | selesai | rangka 15,6 m (13,2 m antar-kaki untuk peti 12,19 m), lebar 4,9 m, tinggi tetap (1-over-4) |
| Reach stacker, empty handler | **dibiarkan, perlu referensi terkunci** | badan terukur ±1,0–1,2× (reach stacker 10,6 × 3,7 × 4,45 m hampir nyata; EH ±1,2×); spreader sudah ISO. Mengecilkannya tanpa referensi terkunci hanya menebak |
| Fitur manusia crane STS (handrail 1,05 m, pintu 2,0 m, rung 0,3 m, tangga 0,18 m) | selesai | `HUMAN` di `core/scale.js` menggantikan `H_TERM` / `RAIL_H`; semua file STS dan `crane/frame.js` memakainya; jumlah anak tangga mengikuti rise |
| Gerbang | selesai (vertikal) | kanopi, kiosk, portal OCR, dan palang diturunkan (×0,75) ke kelonggaran truk nyata; lebar lajur tetap karena itu tata letak |
| Rel STS | selesai | default 30,48 m; pier B di peta memakai `PB.gauge` (rel air tetap di x 146, rel darat di 115,5; crane di tengah, lajur kerja 4 m ke darat). Koordinat rel, garis aman, dan lajur di bawah crane semua turun dari `PB.rail` |

## 3d. Hasil Fase 3 (tata letak pier B, footprint tetap, yard lebih padat)

| Aspek | Sebelum | Sesudah |
|---|---|---|
| Bay (sepanjang z) | 17 m (peti 16 + 1) | 13,2 m (peti 12,19 + 1) |
| Baris per blok RTG | 5, pitch 3,4 m | 6, pitch 2,74 m (peti 2,44 + 0,3), rapat ke lajur truk |
| Slot standar per blok | 5 × 7 bay (bagian 0) | 6 × 9 bay: kira-kira ×1,5 |
| Depot kosong | pitch 8,6 m (20 ft) | 6,7 m; baris berpasangan 2,74 m |
| Baris straddle | 6,5 m | 4,2 m (kaki straddle dari `straddleHalfWidth()`) |
| Rack reefer | bay 17 m | bay 13,2 m; baris di sekeliling rack |
| Jarak peti di belakang traktor | 9,8 / 9,9 m (literal) | `boxOffset(kind)` dari data kopling builder (±7,5 m) |
| Rel crane | 20 m, literal 126 / 146 di 4 file | 30,48 m, satu sumber `PB.rail` |

`port:check` kini menolak literal 3,4 / 3,6 / 5,1 / 9,8 / 9,9 / 16,0 di `world/` kecuali bertanda `// box-ok`.

Belum: tinggi rack reefer (dirancang untuk peti 3,6 m), apron loop yang kini rapat dengan kaki darat crane, dan film (D5).

## 3e. Hasil Fase 4 (aturan dan penutupan)

- AGENTS.md §1 dan §1b ditulis ulang: satu skala nyata, tanpa kelas; ukuran peti ISO; `HUMAN` untuk fitur manusia; pengecualian legacy (film family) dan daftar "pending review" dinyatakan terang-terangan.
- Tag `@scale terminal` / `gse` di kode menjadi `@scale real`; semua entri katalog bench `scaleClass: 'real'` (penggaris manusia kini 1,75 m untuk semuanya).
- `SCALE_CLASS.terminal` dan `gse` tinggal untuk film family (`core/scale.js`); `real` satu-satunya kelas untuk kode baru.
- **Penjaga:** `npm run port:scale -- --check` kini bagian dari `port:test`: model yang punya referensi tidak boleh menyimpang lebih dari ±15 % dari ukuran nyata. Forklift disetel ke 0,73 agar ketiga sumbunya masuk toleransi; referensi kapal pandu (rendah keyakinannya) dilepas.

## 4. Cara memeriksa

```
npm run port:scale                 # tabel terukur vs referensi, k per sumbu
npm run port:scale -- --check      # gagal bila ada entri berreferensi di luar 1,00 ± 0,15
```

Render baseline sebelum migrasi ada di `simulator-out/baseline-scale/` (tidak ikut git): bench untuk traktor terminal,
prime mover, reach stacker, straddle, forklift, RTG, STS Panamax dan mobil patroli; juga `port-look`, `port-map` dan
`port-film` (t = 20 dan 40). Bandingkan dengan `node sims/capture.mjs <sim> --still <t> --config <cfg>`.

## 5. Risiko

- Referensi masih sedikit (4 entri; hanya ISO dan lebar Panamax berkeyakinan tinggi). Penjaga skala baru sekuat daftar referensinya: tambahkan entri saat mengunci referensi sebuah model.
- Film family masih di skala lama; dua kode skala hidup berdampingan sampai film disetel ulang.

## 6. Hutang yang tersisa

| Hal | Catatan |
|---|---|
| Reach stacker, empty handler | badan ±1,0–1,2×; butuh referensi terkunci |
| `vehicles/gc-vehicles.js` (Mafi, SPMT) | masih ukuran lama |
| Rack reefer (`infra/reefer.js`) | tinggi digambar untuk peti 3,6 m |
| Apron loop pier B | rapat dengan kaki darat crane; periksa di peta |
| Retime film (D5) | menghapus `useLegacyScale()` dan `SCALE_CLASS.terminal/gse` |
