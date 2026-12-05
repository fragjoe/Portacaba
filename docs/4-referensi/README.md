# Referensi desain dan riset

> **Tahap:** referensi (dipakai di Tahap 1 · Bangun, langkah pencarian referensi) · **Diperbarui:** 2026-12-05
> **Untuk:** perencana tata letak dan pembuat model yang butuh angka dan alasan · **Terkait:** [SOP objek 3D](../1-bangun/sop-objek-3d.md) Tahap 1
> **Isi:** peta semua laporan desain dan catatan riset: apa isinya, mana yang induk, mana yang turunan, dan statusnya.
> `reports/` dan `research_notes/` **tidak dipindah** karena kode dan SOP merujuk pathnya; indeks ini yang menjadi pintu masuk.

## Cara membaca (urutan yang disarankan)

```
research_notes/  (data mentah, bersumber)         →  reports/  (keputusan desain)         →  kode & AGENTS.md
catatan riset per topik, dengan sitasi                laporan induk → aturan → rencana v4         builder, portmap, aturan
```

1. Mulai dari **laporan induk** untuk logika ruang pelabuhan.
2. Lanjut ke **Aturan kapal, dermaga, dan alat** untuk angka (kelas kapal, rumus dermaga, skala).
3. **Rencana v4** adalah rencana kerja terkini; baca terakhir untuk urutan pekerjaan.
4. Buka `research_notes/` hanya bila perlu sumber atau angka mentah.

## Laporan desain (`reports/`)

| Dokumen | Peran | Status | Bergantung pada |
|---|---|---|---|
| [Rancangan pelabuhan multi terminal](../../reports/Rancangan%20pelabuhan%20multi%20terminal.md) | **Induk.** Logika tata ruang, tiap jenis terminal (peti kemas, multipurpose, curah kering, curah cair, gas, Ro-Ro/cruise), denah v3 | Denah v3; usulan "Pulau Energi" dan peta 3,4 × 2,6 km sudah digantikan | `research_notes/` |
| [Aturan kapal, dermaga, dan alat](../../reports/Aturan%20kapal%2C%20dermaga%2C%20dan%20alat.md) | Kelas ukuran kapal, rumus dermaga, jembatan skala `real` vs `terminal`, matriks kapal→dermaga→alat→props, analisis 15 infografis | Aturan §9 (usulan untuk AGENTS.md) **belum diterapkan** | laporan induk |
| [Panduan Material & Tipe Kapal Jari A dan C](../../reports/Panduan%20Material%20%26%20Tipe%20Kapal%20Jari%20A%20dan%20C.md) | Ringkasan operasional material dan kapal untuk Jari A dan Jari C | Aktif; dipakai `portmap/berths.js` | Aturan kapal |
| [Rencana Pengembangan & Integrasi (v4)](../../reports/Rencana%20Pengembangan%20%26%20Integrasi%20Multi-Terminal%20%28v4%29.md) | Rencana induk lanjutan: zona terkunci, aturan perkapalan Indonesia (PM 57/2015), protokol perubahan, roadmap bertahap | **Terkini**; Tahap 0 (pecah `portmap`) selesai | induk + aturan kapal |

`reports/img/` (gambar denah, tidak ikut git) dan `reports/pdf/` (sumber PDF, tidak ikut git) mendukung laporan di atas;
`sims/port/world/portmap/` menggambar ulang `reports/img/denah_v3.svg` dan `denah_darat_rel.svg`.

## Catatan riset (`research_notes/Rancangan pelabuhan multi terminal/`)

Setiap berkas berpola sama: **Takeaway → Cited Findings (bersumber) → Inferences (turunan, bertanda `[BG]` bila pengetahuan umum) → Gaps**.

| Berkas | Topik |
|---|---|
| [container_breakbulk.md](../../research_notes/Rancangan%20pelabuhan%20multi%20terminal/container_breakbulk.md) | Terminal peti kemas dan break bulk/multipurpose: dermaga, dimensi STS, sistem yard, bangunan |
| [bulk_liquid_gas.md](../../research_notes/Rancangan%20pelabuhan%20multi%20terminal/bulk_liquid_gas.md) | Curah kering, curah cair, LNG/LPG; jarak aman dan zonasi |
| [roro_ferry_cruise.md](../../research_notes/Rancangan%20pelabuhan%20multi%20terminal/roro_ferry_cruise.md) | Ro-Ro (PCTC), Ro-Pax, cruise, ponton feri kecil |
| [port_layout_support.md](../../research_notes/Rancangan%20pelabuhan%20multi%20terminal/port_layout_support.md) | Geometri perairan, alat bantu navigasi, zonasi, layanan marine dan darat |
| [case_ports.md](../../research_notes/Rancangan%20pelabuhan%20multi%20terminal/case_ports.md) | Studi kasus: Tanjung Priok, Rotterdam, Singapura, Busan, Koper |

Tanggal riset: 2026-11-23. Kualitas sumber tercatat di bagian awal tiap berkas.

## Referensi lain

| Dokumen | Isi |
|---|---|
| [`sfx/samples/SOURCES.md`](../../sfx/samples/SOURCES.md) | Sumber sampel suara (sistem hulu) |
| [`THIRD_PARTY_NOTICES.md`](../../THIRD_PARTY_NOTICES.md) | Lisensi pihak ketiga |
| [Brief model (templat hulu)](../1-bangun/brief-model.md) | Templat brief subagen dari sistem bandara |
