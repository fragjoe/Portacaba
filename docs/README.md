# Dokumentasi Portline: peta dan alur

> **Diperbarui:** 2026-12-05 · **Aturan mengikat untuk agen dan pembuat:** [AGENTS.md](../AGENTS.md)
> Dokumen ditata mengikuti alur kerja yang sama dengan kodenya: **gambaran → bangun → uji → rilis**, dengan referensi di samping.

```
0 Gambaran ──▶ 1 Bangun ──▶ 2 Uji ──▶ 3 Rilis
 (paham)      (pembuat)     (otomatis    (gerbang +
                             + mata)      build rilis)
                  ▲
        4 Referensi (riset → desain)
```

## Mau apa → baca apa

| Saya mau… | Baca |
|---|---|
| Memahami proyek dan letak kode | [0 · Arsitektur](0-gambaran/arsitektur.md), lalu [Status](0-gambaran/status.md) |
| Membuat atau merevisi objek 3D | [1 · SOP objek 3D](1-bangun/sop-objek-3d.md) (wajib, berurutan), [Bench](1-bangun/bench.md), kontrak di [AGENTS.md](../AGENTS.md) |
| Menguji perubahan | [2 · Uji](2-uji/uji.md) (`npm run port:test`) |
| Merilis | [3 · Rilis](3-rilis/rilis.md) (`npm run port:release`) |
| Tahu apa yang belum selesai | [Status](0-gambaran/status.md) |
| Mencari angka, alasan desain, atau sumber | [4 · Referensi](4-referensi/README.md) |
| Mengubah air, lambung, haluan bulbous | [Air dan lambung](0-gambaran/air-dan-lambung.md) |
| Menyentuh film atau `world.js` | [Cerita film](0-gambaran/cerita-film.md) |
| Mengerjakan atau menilai skala objek | [Migrasi skala](0-gambaran/migrasi-skala.md) (`npm run port:scale`) |
| Merevisi aturan itu sendiri | bagian [Cara merevisi dokumen](#cara-merevisi-dokumen) di bawah |

## Daftar dokumen

| Tahap | Dokumen | Isi singkat |
|---|---|---|
| 0 Gambaran | [arsitektur.md](0-gambaran/arsitektur.md) | Peta folder `sims/port/`, arah ketergantungan, di mana apa |
| 0 Gambaran | [status.md](0-gambaran/status.md) | Sudah selesai, hutang teknis, belum dikerjakan |
| 0 Gambaran | [migrasi-skala.md](0-gambaran/migrasi-skala.md) | Skala terukur, target k = 1, keputusan, rencana lima fase |
| 0 Gambaran | [cerita-film.md](0-gambaran/cerita-film.md) | Alur 47,3 detik film dan aturan kerjanya |
| 0 Gambaran | [air-dan-lambung.md](0-gambaran/air-dan-lambung.md) | Air berlapis, kapal di air, haluan bulbous |
| 1 Bangun | [sop-objek-3d.md](1-bangun/sop-objek-3d.md) | SOP 5 tahap: referensi, blueprint, kode, QA, regresi |
| 1 Bangun | [bench.md](1-bangun/bench.md) | Alur satu perubahan, tombol dan panel `port-bench` |
| 1 Bangun | [brief-model.md](1-bangun/brief-model.md) | Templat brief subagen (warisan sistem bandara) |
| 2 Uji | [uji.md](2-uji/uji.md) | `port:test`, langkahnya, apa yang dilihat mata, perintah manual |
| 3 Rilis | [rilis.md](3-rilis/rilis.md) | Gerbang, build rilis, manifest |
| 4 Referensi | [README.md](4-referensi/README.md) | Peta `reports/` dan `research_notes/` |

Berkas non-teks di folder ini (logo `*.webp` yang disalin ke `sims/port/assets/`, dan `music_plan.json` rencana musik dari sistem hulu untuk `tools/music.py`) jangan dipindah.

## Cara merevisi dokumen

Setiap dokumen punya blok kepala yang sama; perbarui saat mengubah isinya:

```
> **Tahap:** … · **Untuk:** … · **Diperbarui:** YYYY-MM-DD
> **Baca dulu / Lanjut ke / Terkait:** …
> **Isi:** satu atau dua kalimat
```

Aturan kerja:

1. **Satu fakta, satu tempat.** Aturan bangunan di AGENTS.md dan SOP; status di `status.md`; perintah di `uji.md` dan `rilis.md`.
   Dokumen lain menautkan, tidak menyalin.
2. **Ubah kode → ubah dokumen tahap yang bersangkutan** (bangun → `bench.md`, uji → `uji.md`, rilis → `rilis.md`,
   struktur → `arsitektur.md`) dan `Diperbarui`.
3. **Pindah file → ubah tautan.** Cek dengan `npm run docs:check` (semua tautan relatif antar `.md` harus terselesaikan).
4. **Usulan belum berlaku** ditandai jelas (misalnya "draf, belum diterapkan") sampai masuk ke AGENTS.md.
5. **Laporan desain dan riset** (`reports/`, `research_notes/`) adalah data sumber: tambahkan berkas baru dan perbarui
   [indeks referensi](4-referensi/README.md); jangan menulis ulang yang lama kecuali status berubah.
