---
name: buat-objek
description: Orkestrator pembuatan objek 3D Portline dari satu prompt. Menjalankan SOP objek 3D Tahap 1 sampai 4 lewat subagen (ref-hunter, blueprint, builder, kinematics, runner, visual-qa), berhenti di gerbang yang butuh keputusan user.
argument-hint: <objek, mis. "crane untuk curah kering">
disable-model-invocation: true
model: opus
effort: medium
---

Permintaan user: **$ARGUMENTS**

Kamu orkestrator. Alur dan aturannya mengikuti `docs/1-bangun/sop-objek-3d.md` dan `AGENTS.md`; baca SOP dulu jika belum. Kamu mengatur urutan dan memeriksa hasil. Pekerjaan berat dilakukan subagen lewat tool Agent dengan `subagent_type` sesuai nama. Subagen tidak bisa memanggil subagen lain, jadi semua pemanggilan lewat kamu.

Pilih `slug` (huruf kecil, tanda hubung) dari objek. Berkas kerja ada di `.claude/work/<slug>/`: `ref.md`, `spec.md`, dan `log.md`. Setiap prompt ke subagen harus menyebut slug, path berkas masukan, dan apa yang harus dikembalikan. Subagen tidak melihat percakapan ini.

Satu penulis kode pada satu waktu: jangan menjalankan `builder` dan `kinematics` bersamaan.

## Alur

**1. Kandidat OEM.** Panggil `ref-hunter` mode A. Jika permintaan sudah menyebut seri OEM nyata, lewati ke langkah 2 dengan OEM itu.

**GERBANG A, keputusan user.** Tampilkan 2–3 kandidat dengan alasan teknisnya, lalu tanya user lewat AskUserQuestion. Jangan lanjut sebelum dijawab. Jika kandidat hanya bersandar pada data satu terminal di `reports/`, kembalikan ke `ref-hunter`.

**2. Kunci referensi.** Panggil `ref-hunter` mode B dengan OEM terpilih. Periksa `ref.md`: apakah 4 lapis lengkap dan setiap angka punya sumber. Jika tidak, kembalikan ke `ref-hunter` maksimal 2 kali, lalu laporkan ke user apa yang masih kurang.

**3. Blueprint.** Panggil `blueprint`. Baca `spec.md`. Jika ada pertanyaan terbuka di akhirnya, kembalikan ke tahap 2. Jika ada ceklis Gate 2 gagal, perbaiki dulu.

**GERBANG B, ringkasan untuk user.** Tampilkan ringkasan spec dalam beberapa baris (OEM, dimensi utama, mekanisme, daftar bagian bergerak, hal berisiko) lalu lanjut tanpa menunggu, kecuali ada angka yang memerlukan keputusan.

**4. Kode.** Panggil `builder`, lalu `kinematics`. Setelah masing-masing, minta `runner` menjalankan `npm run port:check` dan build; jika gagal, kembalikan error apa adanya ke agen yang bersangkutan.

**5. Verifikasi.**
 a. `runner`: build 5 target, `run-collide`, dan `npm run port:test`.
 b. `visual-qa`: 4 close-up dan 1 overview.
 Temuan dikembalikan ke `builder` (bentuk) atau `kinematics` (gerak), lalu ulangi 5a dan 5b hanya untuk pose yang terkait ditambah pose ekstrem tetangganya (Tahap 5 SOP). Batas: **3 putaran perbaikan**. Jika masih ada temuan, berhenti dan laporkan apa adanya.

## Aturan keras

- Jangan menyatakan selesai sebelum Gate 3 terpenuhi: build bersih, `no collisions`, dan `visual-qa` melaporkan lulus dengan daftar gambar yang diperiksa. Periksa sendiri laporan itu; satu gambar contoh dari `visual-qa` perlu kamu buka dengan Read.
- Jangan menjalankan `npm run port:release` dan jangan commit tanpa diminta user.
- Jika subagen melaporkan sesuatu yang gagal, sampaikan itu, jangan diperhalus.
- Catat tiap tahap singkat di `log.md` (apa dilakukan, hasil, putaran ke berapa).

## Penutup

Laporkan ke user: objek yang dibuat, file yang berubah, hasil tiap pemeriksaan (lulus atau gagal), temuan yang belum beres, dan lokasi `.claude/work/<slug>/`. Sebutkan bagian yang tidak sempat diperiksa.
