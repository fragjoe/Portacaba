# Cerita film Portline

> **Tahap:** gambaran · **Untuk:** siapa pun yang menyentuh `port-film` atau `world.js` · **Diperbarui:** 2026-12-05
> **Kode:** `sims/port/world/world.js` (tata letak dan jadwal `T`), `sims/port/apps/3-release/port-film/` (kamera, klik, UI) · **Terkait:** [Arsitektur](arsitektur.md), [Status](status.md)
> **Isi:** satu peti 40 ft, `AURU 482113 9`, dari dek kapal sampai jalan kota dalam 47,3 detik di Northbay Container Terminal (fiktif).

Film ini adalah skenario pertama Portline. Peta pelabuhan besar (`port-map`) berdiri terpisah dan tidak memakai jadwal ini.

## Alur waktu

| Waktu | Yang terjadi |
|---|---|
| 0–7,9 s | QC-02 membongkar peti dari AURORA MERIDIAN ke sasis TT-07 |
| 8,2–16,2 s | TT-07 membawanya ke Blok B3 (kamera ikut berjalan) |
| 17,4–23,8 s | Reach stacker RS-04 menumpuknya di B3-07-01-2 |
| 21–30 s | Bea cukai melepasnya; truk jalan TRK-8812 (kabin merah) masuk lewat Gate 2 |
| 30,4–35,6 s | RS-04 memuatnya ke trailer rangka TRK-8812 |
| 35,4–44 s | TRK-8812 menuju Gate 2: OCR, jembatan timbang, palang naik, keluar |
| 44,6–47,3 s | Pulang melihat seluruh terminal |

## Aturan kerja

- Revisi model di `port-bench`, cek di tempat di `port-look`. **Jangan ubah `port-film`** selama ceritanya ditahan.
- Film dan `port-look` memakai `world.js`. Perubahan jalur atau jejak terminal wajib diikuti `port-collide`
  (lihat [Uji](../2-uji/uji.md)).
- Kapal yang belum dipakai film hanya berlabuh di anchorage `port-look` (tombol 6).
