# Tahap 2 · Uji

> **Tahap:** 2 · Uji · **Untuk:** pembuat dan peninjau · **Diperbarui:** 2026-12-05
> **Baca dulu:** [Tahap 1 · Bangun](../1-bangun/bench.md) · **Lanjut ke:** [Tahap 3 · Rilis](../3-rilis/rilis.md)
> **Detail QA per objek:** [SOP objek 3D](../1-bangun/sop-objek-3d.md) Tahap 4–5 (4 close-up wajib, gerbang selesai)
> **Isi:** satu perintah untuk semua pengujian otomatis, dan cara memeriksa hal yang harus dilihat mata.

## Satu perintah

```
npm run port:test
```

| Langkah | Alat | Gagal jika |
|---|---|---|
| 0. Dokumen | `tools/docs-check.mjs` (`npm run docs:check`) | tautan relatif antar `.md` putus, anchor hilang, atau panduan di `docs/<tahap>/` tanpa blok kepala |
| 1. Pengecekan statis | `sims/port/check.mjs` | ada import ke `airport-*`, import tidak terselesaikan, identifier tidak terdefinisi, sintaks salah, literal ukuran peti di `world/` (3,4 / 3,6 / 5,1 / 16,0 tanpa `// box-ok`), atau warna luas `TOY` (bg/ground/road/green/wall/roof/trunk) dipakai di model (peringatan untuk file > ~500 baris) |
| 1b. Self-test helper | `core/parts/linkage.selftest.mjs` | `ropeTangent`, `spanBetween`, `ramStrokeCheck` menyimpang dari nilai hitung tangan |
| 2. Build semua sim | `sims/build.mjs` | salah satu dari lima sim gagal dibangun |
| 3. Smoke langsung | `sims/port/smoke.mjs` | halaman melempar error, error console, atau macet di layar loading > 40 detik. Menekan tombol seperti pengguna (bench: `m` `]` `r`; map: `l` `]` `0`; look: `2` `5`) |
| 3b. Audit skala | `sims/port/scale/measure-scale.mjs --check` (`npm run port:scale -- --check`) | model berreferensi menyimpang > ±15 % dari ukuran nyata (`scale/reference.json`) |
| 4. Uji tabrakan | `sims/run-collide.mjs port-collide` | keluarannya bukan `no collisions` |
| 5. Still QA | `sims/capture.mjs` | gagal merender; gambar ada di `simulator-out/qa/` |

Jika semua lulus, sumber diberi cap di `simulator-out/port-test.json`; cap itu syarat [rilis](../3-rilis/rilis.md).
`npm run port:check` menjalankan langkah 1 saja.

## Yang harus dilihat mata

Pengujian otomatis tidak menilai tampilan. Buka `simulator-out/qa/*.png` dan:

- bandingkan dengan referensi bila ada; tidak ada permukaan luas yang jenuh tanpa alasan (AGENTS.md §2);
- untuk objek baru, ambil 4 close-up: gambar penuh multi-waktu, sendi/kabin/boom, kolong stowed vs deployed,
  muatan min vs maks (SOP Tahap 4);
- manusia berskala (`buildToyPerson`) harus muat di pintu, pagar, tangga, dan kursi.

## Perintah manual

```
node sims/build.mjs port-film port-look port-collide
node sims/run-collide.mjs port-collide                          # harus mencetak "no collisions"
node sims/capture.mjs port-film --size 1600x900 --dpr 1 --still 33 --out simulator-out/s.png
node sims/capture.mjs port-look --size 1600x900 --dpr 1 --still 34.4 --config sims/port/apps/2-test/capture/rs-pm.json --out simulator-out/c.png
node sims/capture.mjs port-film --size 1600x900 --dpr 1.2 --out simulator-out/portline-film.mp4   # ±2,5 menit
node sims/port/smoke.mjs port-bench                             # smoke satu halaman
```

Buka `simulator-out/dist/port-film.html` atau `port-look.html` di browser untuk animasi langsung: seret orbit,
klik kanan geser, roda zoom; spasi jeda, ←/→ cari waktu.

## Catatan

- Uji tabrakan memakai kotak seluruh badan; kabin tinggi di atas sasis rendah bisa menghasilkan sentuhan palsu.
  Periksa lewat close-up sebelum menambah ke daftar yang diizinkan.
- Setelah mengubah kode: build ulang dan segarkan. Cap uji tidak berlaku lagi bila sumber di `sims/port/`, `sims/kit/`,
  `build.mjs`, `find-sim.mjs`, atau `package-lock.json` berubah.
