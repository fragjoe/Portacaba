# Tahap 3 · Rilis

> **Tahap:** 3 · Rilis · **Untuk:** pemilik rilis · **Diperbarui:** 2026-12-06
> **Baca dulu:** [Tahap 2 · Uji](../2-uji/uji.md) · **Kode:** `sims/port/run.mjs`, `sims/build.mjs`
> **Isi:** apa yang dirilis, bagaimana build rilis bekerja, dan di mana hasilnya.

## Perintah

```
npm run port:release
```

Rilis langsung membangun `port-map` dan `port-film` ke `simulator-out/release/` tanpa gerbang stempel `port:test`.

## Yang terjadi

1. Hapus `simulator-out/release/`, lalu bangun `port-map` dan `port-film` dengan `--release`:
   `port-map` di-obfuscate; `port-bench` tidak pernah di-obfuscate.
2. Tulis `simulator-out/release/manifest.json`: waktu build, hash sumber, dan ukuran tiap halaman.

## Hasil

```
simulator-out/release/dist/port-map.html     peta pelabuhan (obfuscated, satu HTML offline)
simulator-out/release/dist/port-film.html    film operasi terminal
simulator-out/release/manifest.json
```

Output rilis terpisah dari `simulator-out/dist/` (build dev dan uji), jadi halaman rilis tidak mungkin sisa build dev.

## Kapan gagal

| Pesan | Arti | Tindakan |
|---|---|---|
| error build | bundel gagal | baca keluarannya, perbaiki, lalu build ulang |

## Daftar periksa sebelum mengumumkan

- [ ] [Status](../0-gambaran/status.md) diperbarui bila ada hutang teknis yang selesai atau muncul.
- [ ] Perubahan di-commit (`port:release` tidak membuat commit).
