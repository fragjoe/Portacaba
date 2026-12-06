# Kandidat OEM: Grab Ship Unloader curah kering (Mode A, belum dikunci)

## Temuan lokal (Langkah 1A)
- `3D/`: tidak ada berkas. `reports/` hanya untuk uji muat (bukan dasar pilih OEM).
- `sims/port/models/infra/bulk-handling.js`: `buildToyLevelLuffingCrane({railGauge=10, outreach=32})` = portal level-luffing 16 CBM, boom hinged, API setSlew/setLuff/setHoist/setGrab; tanpa OEM/@reference. Sudah ada hopper, konveyor, transfer tower, stockpile.
- `infra/mhc-attachments.js`: `buildClamshellAttachment` (grab 4-rope 38 m3, setOpen) dapat dipakai ulang sebagai contoh.
- Belum ada: unloader jembatan (bridge) rope-trolley. Gap ini yang diisi objek baru, berbeda dari LLC yang ada.
- Konteks reports/ (hanya untuk uji nanti): unloader 400 t/jam (FS), Supramax 190x32x11, jari curah dermaga 285 m, kedalaman 12-13 m.

## Kandidat

### A. TAKRAF GSU (rope-trolley, boom angkat) - arsitektur bridge unloader klasik
- Mekanisme: balok jembatan portal rel, trolley grab ditarik kabel (winch di struktur utama), boom waterside dapat diangkat (raise-and-lower) untuk stowed. Grab 4-rope. Portal membuka kaki untuk hopper + konveyor.
- Angka (takraf.com/product/ship-unloaders/): kapasitas 400-2.500 t/jam; gauge 7-28 m; kapal 10.000-350.000 DWT. Varian GVB (winch di trolley) gauge 30-90 m. Halaman lain: boom angkat grab 6-40 t, 250-1.200 t/jam, outreach 8-50 m (ringkasan pencarian, belum diverifikasi).
- Kelebihan: gauge 7-28 m dan 400 t/jam cocok skala port (Supramax, 400 t/jam FS); arsitektur paling "klasik" dan mudah dikenali; gerak jelas (trolley, hoist, grab, boom angkat). Rentang gauge bawah nyaman untuk dermaga.
- Kekurangan: halaman produk hanya rentang, tanpa GA, outreach/lift/berat tidak ada; harus cari proyek referensi atau brosur PDF (perlu unduhan manual).
- Sumber: https://www.takraf.com/product/ship-unloaders/ ; ringkasan pencarian Bedeschi/TAKRAF (boom angkat 6-40 t) belum dikutip dari URL tertentu.

### B. Konecranes AGD (rope-trolley Gantry Grab Unloader)
- Mekanisme: bridge rope-trolley rail-mounted. Menurut brosur AGD, desain tanpa mesin traverse trolley terpisah, tanpa tali traverse dan tanpa trolley kompensasi. Boom waterside dapat diangkat.
- Angka (ringkasan hasil pencarian dari brosur AGD, PDF redirect 301 sehingga tidak terbaca langsung): 3 kelas ukuran, outreach 30-33 m / 37-42 m / 40-50 m; rail span 11-20 m / 16-30 / 16-30 m; backreach 0-20 / 0-30 / 0-40 m.
- Kelebihan: kelas terkecil (outreach 30-33, gauge 11-20) pas untuk Supramax B=32 m (outreach perlu >= lebar kapal + clearance); Konecranes juga punya Portal Harbor Cranes (gauge 10-22 m, clearance 4-8 m, hingga 2.200 t/jam) sehingga ada pembanding kedua.
- Kekurangan: PDF brosur tidak terbaca, hanya angka sekunder; lift height dan grab m3 belum ada; Lapis 1-2 (siluet 4 sisi, detail sendi) perlu cari proyek referensi.
- Sumber: https://lamong.konecranes.com/sites/default/files/2018-11/agdgrabunloader_0.pdf (redirect, angka dari ringkasan pencarian) ; https://konecranes.com/en-gb/node/4401 ; https://www.konecranes.com/port-equipment-services/mobile-harbor-cranes/portal-harbor-cranes (gauge 10-22 m, clearance 4-8 m, <=2.200 t/jam).

### C. Liebherr portal slewing crane LPS 550 (alternatif: Sennebogen 895 pada gantri rel / Liebherr LHM 550) - luffing boom, hinged
- Mekanisme: portal rel (kaki terbuka untuk hopper/truk/konveyor) dengan upper slew dan boom luffing; grab 4-rope; bukan rope-trolley.
- Angka: LPS 550 144 t, jib 54 m, 120 m/menit, berat 439 t (liebherr.com halaman LPS 550). LHM 550: 154 t, 54 m, berat 439 t, pad 5,5 x 1,8 m (mobile). Konecranes portal: gauge 10-22 m, clearance 4-8 m. Sennebogen 895 E: reach hingga 40 m (daftar video, opsi rail gantry); 835 G hybrid reach 19-20 m (cocok kapal kecil).
- Kelebihan: data pabrikan terbaik di antara ketiganya (Liebherr dan Sennebogen publik brosur PDF, ada GA dan load chart); siluet kokoh untuk Lapis 1-2.
- Kekurangan: paling dekat dengan `buildToyLevelLuffingCrane` yang sudah ada (bukan arsitektur baru; hanya pembenaran OEM untuk model yang ada); bukan grab ship unloader sensu stricto; LPS 550 terlalu besar (54 m) untuk Supramax; Sennebogen PDF terenkripsi.
- Sumber: https://liebherr.com/en/cze/products/maritime-cranes/port-equipment/portal-cranes/liebherr-portal-slewing-cranes/details/lps550.html ; https://liebherr.com/en/aus/products/maritime-cranes/port-equipment/mobile-harbour-crane/details/lhm550.html ; https://www.sennebogen.com/fileadmin/8_Downloads/8_1_Umschlagmaschinen/895_R_E-Serie_Hybrid/895_R_EN.pdf (terenkripsi)

## Catatan kualitas data
Tidak satu pun datasheet unloader jembatan terbaca penuh. Bedeschi publik hanya continuous unloader (CSU 800, 800 t/jam, Panamax), bukan grab, jadi tidak diajukan. Kröll/IHI tidak dicari mendalam. Uji kecocokan reports/ belum dikerjakan (menunggu Mode B).

## Rekomendasi
Pilih A (TAKRAF GSU, rope-trolley dengan boom angkat) atau B (Konecranes AGD) untuk bridge unloader yang beda dari LLC yang ada. Jika harus satu: B, karena brosur AGD memberi tiga kelas dengan outreach/gauge/backreach lengkap, sedang A hanya rentang. Syarat Mode B untuk B: cari brosur AGD terbaca (pencarian Konecranes proyek referensi, mis. unduhan manual) dan foto 4 sisi proyek nyata.
