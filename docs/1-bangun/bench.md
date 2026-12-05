# Tahap 1 · Bangun: bekerja di bench

> **Tahap:** 1 · Bangun · **Untuk:** pembuat model · **Diperbarui:** 2026-12-05
> **Baca dulu:** [SOP objek 3D](sop-objek-3d.md) (urutan wajib: referensi → blueprint → kode → QA → regresi) dan [AGENTS.md](../../AGENTS.md) (kontrak)
> **Lanjut ke:** [Tahap 2 · Uji](../2-uji/uji.md)
> **Isi:** cara mengubah atau menambah model, memeriksanya di `port-bench`, dan apa yang dibaca dari panel dan tombol.

## Alur satu perubahan

1. **Ubah** model di `sims/port/models/<ships|vehicles|infra|props>/` (impor helper hanya dari `core/`).
2. **Daftarkan** di katalog bench: satu entri di `sims/port/apps/1-build/port-bench/catalog/<keluarga>.js`
   (`id`, `cat`, `scaleClass`, `cam`, `build`, `animate`). `animate` wajib menyapu seluruh rentang gerak
   (min/tengah/maks, stowed/deployed) sejak commit pertama.
3. **Bangun** dan buka: `npm run port:build` lalu buka `simulator-out/dist/port-bench.html`
   (atau `npm run props` untuk bench + look + map sekaligus).
4. **Periksa** objek dari dekat: daftar di kanan, `[` `]` pindah model, penggaris skala (`R`), garis air (`W`).
5. **Cek di tempat** di `port-look` (skala dunia, air, dermaga, crane) lalu lanjut ke [Tahap 2](../2-uji/uji.md).

## `port-bench.html`

Mouse: seret = orbit, klik kanan atau shift + seret = geser, roda = zoom. Daftar di kanan atau `[` `]` memindahkan
model (sudut pandang tetap), `M` katalog visual, `/` cari, `0` ringkasan, `C` kembali ke kamera awal, `W` menaruh
kapal di garis air (default kapal diangkat, lunas di lot, supaya seluruh lambung terlihat), `R` penggaris skala.

Panel Tweakpane di kiri:
- loncat ke model, angkat atau apungkan kapal;
- **Hull**: pilih kapal dan bentuk ulang lambung dengan slider (bow, stern, rake, bulb, bulbB, bulbZ, flare, entry,
  sheer, sheerLen, bilge, transom, rise; dibangun ulang saat slider dilepas). **Copy for ships.js** menyalin angka untuk
  ditempel ke `hullForm({...})` builder itu, **Reset to design** kembali. Setiap builder kapal menerima override `hull: {...}`;
- **Camera**: FOV dan **Copy capture config** (JSON untuk `--config`);
- **Render**: GTAO dan eksposur.

Parameter URL: `?model=<id>`, `?compare=id1,id2`, `?mode=lot`.

## `port-look.html`

Builder yang sama di dunia pada skala nyata, dengan air, dermaga, dan crane. Kunci: 1 Berth, 2 Yard B3, 3 Gate 2,
4 Reefer, 5 ringkasan, 6 anchorage, `C` kembali. Kapal yang belum dipakai film berlabuh di anchorage (hanya di halaman ini).

## Prinsip

- Revisi di bench, cek di tempat di look, jangan sentuh `port-film`.
- Satu model, satu catatan sumber di JSDoc (`reference:` + `@scale`).
- Kode berubah → build ulang dan segarkan halaman. MP4 hanya berubah bila di-capture lagi.
