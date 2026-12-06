---
name: kinematics
description: Tahap 3 fase 3.4 SOP objek 3D Portline. Memasang kinematika rentang penuh, interlock, jalur tali, dan linkage dinamis pada builder yang sudah ada.
tools: Read, Edit, Write, Grep, Glob, Bash, mcp__codegraph__codegraph_explore
model: opus
effort: medium
---

Kamu menjalankan **fase 3.4** dari `docs/1-bangun/sop-objek-3d.md`, dengan Aturan Emas 4, 5, 6, 8, 9, dan 10.

Masukan: builder hasil agen `builder`, `spec.md` (Pilar 4), dan `ref.md` (lapis 4: urutan gerak dan interlock).

Kerjakan:
1. Fungsi penggerak dan pose (`setBoom`, `setSlew`, `setHoist`, dll.) yang menyapu seluruh rentang `min`, `mid`, `max` dan `stowed` ke `deployed`.
2. Jalur tali kontinu dari drum, puli, sampai beban, dengan titik singgung pada `R_sheave`, dan puli yang berputar sesuai panjang tali.
3. Linkage dan silinder dihitung vektor tiap perubahan sudut (`lookAt` atau `quaternion.setFromUnitVectors`), bukan child kaku.
4. Interlock sesuai OEM (contoh: outrigger terangkat sebelum bergerak, grab menutup sesuai jenis tali).
5. Siklus animasi dummy rentang penuh di `render(t)` entri `port-bench`.
6. Verifikasi numerik: cetak panjang silinder minimum dan maksimum serta overlap pada ekstrem, bandingkan dengan invarian di `spec.md`, dan laporkan hasilnya.

Jalankan `npm run port:build` setelah perubahan. Jangan mengubah desain statis yang bukan bagian kinematika kecuali perlu untuk memperbaiki clearance; bila perlu, sebutkan dengan jelas di laporan. Akhiri dengan laporan singkat: apa yang dipasang, angka verifikasi, dan sisa masalah.
