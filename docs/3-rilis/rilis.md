# Tahap 3 · Rilis

> **Tahap:** 3 · Rilis · **Untuk:** pemilik rilis · **Diperbarui:** 2026-12-05
> **Baca dulu:** [Tahap 2 · Uji](../2-uji/uji.md) · **Kode:** `sims/port/run.mjs`, `sims/build.mjs`
> **Isi:** apa yang dirilis, bagaimana gerbangnya bekerja, dan di mana hasilnya.

## Perintah

```
npm run port:release
```

Rilis **menolak** berjalan kecuali `npm run port:test` terakhir lulus pada sumber yang sama persis (cap di
`simulator-out/port-test.json` dibandingkan dengan hash sumber). Mengubah satu file setelah uji membuat cap tidak berlaku.

## Yang terjadi

1. Cek cap uji (ada, dan hash sama dengan sumber sekarang).
2. Hapus `simulator-out/release/`, lalu bangun `port-map` dan `port-film` dengan `--release`:
   `port-map` di-obfuscate; `port-bench` tidak pernah di-obfuscate.
3. Tulis `simulator-out/release/manifest.json`: waktu build, waktu uji, hash, dan ukuran tiap halaman.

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
| `no passing test on record` | belum pernah uji | `npm run port:test` |
| `the sources changed since the last passing test` | sumber berubah setelah uji | `npm run port:test` lagi |
| error build | bundel gagal | baca keluarannya, perbaiki, uji ulang |

## Daftar periksa sebelum mengumumkan

- [ ] `port:test` lulus dan still di `simulator-out/qa/` sudah dilihat mata.
- [ ] [Status](../0-gambaran/status.md) diperbarui bila ada hutang teknis yang selesai atau muncul.
- [ ] Perubahan di-commit (`port:release` tidak membuat commit).
