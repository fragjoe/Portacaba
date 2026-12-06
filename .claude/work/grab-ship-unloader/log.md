# Log — Grab Ship Unloader, Tahap 3 (fase 3.1–3.3)

## Ringkasan

Mengimplementasikan `buildToyGrabShipUnloader` sesuai struktur file dan dimensi `GSU_SPEC` di `spec.md`
(Gate 2 lulus bersyarat). Semua angka dimensi diambil langsung dari tabel 1.4/Pilar 3 `spec.md`, tanpa
mengubah nilai. Tidak ditemukan kontradiksi matematis baru yang memblokir; satu simplifikasi teknik dicatat
di bawah (bukan perubahan angka, hanya kedalaman render).

## File dibuat

- `sims/port/models/infra/grab-unloader/spec.js` — `PAL`, `GSU_SPEC`, `boomPoint(s,o,theta)`,
  `forestayKnee(A,B,l1,l2)`, `circleTangent(c1,r1,c2,r2,side)`.
- `sims/port/models/infra/grab-unloader/frame.js` — portal berkaki-A (tapering via `legX(y)`), twin box
  girder (panjang tergantung `backreach`), apex A-frame + tiang lampu, rumah mesin + counterweight, hopper,
  menara tangga switchback (`HUMAN.RISE`), kabin + catwalk + pintu (`HUMAN.DOOR`), walkway girder
  (`HUMAN.RAIL`).
- `sims/port/models/infra/grab-unloader/boom.js` — grup boom berpivot di `GSU_SPEC.hinge`; badan twin-chord
  statis (chord bawah datar, chord atas meruncing) + catwalk boom; 3 grup puli anak boom (`tipSheaves`,
  `guSheaves`, `hoistBlock`) + anchor `boomTip`.
- `sims/port/models/infra/grab-unloader/ropes.js` — `ropeSegment` (silinder unit per segmen, Pilar 3: bukan
  `tpl`), `circleTangent`-chain untuk jalur tali F/R, `buildTrolleyRopes` (4 tali, pose default) dan
  `buildForestay` (link 2-batang, pose terkunci lurus θ=0 lewat `forestayKnee`).
- `sims/port/models/infra/grab-unloader/index.js` — `buildToyGrabShipUnloader`: portal, 4 bogie × 4 roda (16
  roda), 4 storm pin, 4 rail clamp, 5 drum (F-hoist/F-close/R-hoist/R-close/boom-hoist), 4 deflektor, 2 puli
  apex, boom + forestay, trolley + grab (`buildClamshellAttachment` di-scale `grabScale=1.35`), tali, anchors
  (`cabEye`, `cctvTrolley`, `grabHook`, `hopperDrop`, `feed`, `boomTip`, `cabDoor`, `houseDoor`,
  `stairFoot`), `state`, dan setter **placeholder** (`setTrolley`, `setHoist`, `setGrab`, `setBoom`,
  `setStormPins`, `setRailClamps`, `roll`, `can`).

## File diubah

- `sims/port/models/infra/grab-unloader.js` (baru, barrel) — `export * from './grab-unloader/index.js'`.
- `sims/port/models/infra.js` — tambah `export * from './infra/grab-unloader.js'`.
- `sims/port/apps/1-build/port-bench/catalog/cranes.js` — entri `grab-ship-unloader` (Quay & Gantry Cranes,
  `cam: {y:24, d:125}`, `build: () => I.buildToyGrabShipUnloader()`, tanpa `animate` — lihat batasan di bawah).
- `sims/port/scale/reference.json` — entri `grab-ship-unloader` persis seperti draf di `spec.md` (bbox real
  `L 18.8 / H 40.0 / W 60.6`, `confidence: low`).

## Build & verifikasi

- `npm run port:build` — sukses.
- `npm run port:check` — `141 files, 626 imports, 0 errors, 0 warnings`.
- `node sims/port/smoke.mjs` — semua 4 sim `ok` (bench termasuk).
- Capture still (`?model=grab-ship-unloader` via `--config`) — merender tanpa `pageerror`; portal, girder,
  boom, apex + forestay (X-cable), rumah mesin, bogie/roda terlihat di posisi yang masuk akal secara relatif.

## Batasan / disengaja ditinggalkan untuk `kinematics` (fase 3.4)

1. **Animasi penuh tidak dikerjakan.** `setTrolley/setHoist/setBoom/setStormPins/setRailClamps/roll` adalah
   **placeholder langsung** (pindah posisi group tanpa interlock I1–I7, tanpa menyinkronkan tali/forestay
   ulang tiap frame). `ropes.rebuild(zT, yHead)` tersedia dan sudah dipakai oleh `setTrolley`/`setHoist`
   untuk menata ulang 4 tali trolley secara statis pada pose baru (bukan animasi kontinu per-frame), tapi
   forestay (`buildForestay`) **tidak** di-re-sync saat `setBoom` dipanggil — itu pekerjaan kinematics
   (re-panggil `forestayKnee` tiap frame dan reposisikan `seg1/seg2` yang sudah dikembalikan di
   `forestays[i]`).
2. **`can(action)` adalah stub** (`() => true`) — interlock I1–I7 di Pilar 4.8 belum diimplementasikan.
3. **Entri bench tanpa `animate`.** Build-only sesuai instruksi; siklus dummy 48 detik di `spec.md` (tabel
   "Siklus dummy rentang penuh") belum ditulis — tugas kinematics.
4. **Simplifikasi render (bukan perubahan angka):** menara tangga switchback, catwalk, dan lattice
   boom/portal digambar dengan jumlah flight/diagonal yang disederhanakan (loop generik, bukan replikasi
   persis tiap landing/stringer di Pilar 5), tetap pada bounding box dan posisi `y`/`x`/`z` yang benar
   sesuai spec. Jalur tali (`ropes.js`) memakai `circleTangent` yang dihitung ulang (bukan nilai tangent di
   tabel 4.3 yang di-hardcode) — hasilnya harus dekat dengan tabel tapi belum diverifikasi sampai desimal;
   jika kinematics agent menemukan selisih berarti saat animasi, periksa pilihan `side` (+1) di
   `tangentChain`/`buildForestay`, yang dipilih secara pragmatis tanpa verifikasi penuh tiap sisi.
5. Tidak ada kontradiksi matematis baru yang ditemukan di luar yang sudah dicatat sebagai "LULUS setelah 4
   perbaikan" di `spec.md` Gate 2; nilai-nilai tersebut dipakai apa adanya.

---

# Log: Tahap 3 fase 3.4 (kinematika)

## Yang dipasang

- `grab-unloader/kinematics.js` (baru, murni tanpa THREE, bisa dijalankan di node): `ropeTangent` (garis singgung
  berarah antar-puli dengan orientasi CW/CCW, menggantikan `circleTangent(side=+1)`), `solveRope` (polyline
  kontinu + busur lilitan, jarak ke ekor per puli, panjang total), `trolleyRopeNodes`, `boomHoistRope` (4 part),
  `forestayPose` (lutut dihitung ulang tiap frame, `FORESTAY_SIDE = -1` terverifikasi), `blockReason` (I1-I7).
- `ropes.js` ditulis ulang: pool mesh tetap (geometri dibagi), `update({theta, zT, yHead})` menata ulang 4 tali
  trolley, 2 tali boom-hoist (lead + 4 fall), dan forestay 2-batang + pin lutut setiap pemanggilan.
- `index.js`: setter nyata `setTrolley/setHoist/setGrab/setBoom/setStormPins/setRailClamps/roll` + `setWind(0|1|2)`,
  `can(action, value)`, `reset()`. Setiap setter lewat `blockReason`; bila ditolak, return `false` dan
  `state.blocked.why`. Setelah gerak diterima: re-solve tali/forestay, putaran puli `rotation.x = -s*m/r`
  (m = jarak tali ke ekor), drum = payout/r (+ `CLOSE_TRAVEL 2.0 * open` untuk drum close).
- Bench: `catalog/gsu-cycle.js` (baru) + `animate` di `cranes.js`. Siklus 48 s sesuai tabel spec, ditambah angin
  peringatan di u 39.5 dan shutdown di u 40-42 (demonstrasi I5). Animator melangkah lewat setiap batas langkah
  yang dilewati, dan `reset()` bila t mundur/melompat, jadi capture di t mana pun tetap legal.

## Perubahan desain statis (alasan clearance, semua tercatat di komentar kode)

1. Deflektor F/R naik ke y 23.65 / 22.2 (dari 22.35 / 21.2). Tali dari drum yang lebih tinggi turun ke deflektor,
   jadi meninggalkan deflektor dari BAWAH. Dengan angka 3.3 lari datar berada di puncak deflektor, sehingga tali
   memotong dirinya sendiri (tabel singgung di spec 4.3 memakai sisi yang salah).
2. Tali F: lari keluar di |x| 0.50, lari balik di |x| 0.30, puli ujung di 0.40 dimiringkan `tipSkew` 8.8 deg
   terhadap sumbu boom. Tanpa ini, mulai sekitar 53 deg diagonal balik ujung boom ke T_F memotong lari keluar
   G_u ke ujung boom pada bidang yang sama (tidak terdeteksi di spec 4.3). G_u dan deflektor F ikut ke 0.50,
   T_F ke 0.30, titik ikat grab F di ±0.30 (bukan ±0.40).
3. Diagonal lattice boom dipindah ke bidang sisi (x ±2.0). Versi 3.3 menyilang dari x +2 ke -2 dan memotong
   jalur trolley serta bidang tali.
4. Trolley digambar ulang sebagai rangka terbuka. Kotak pejal 3.3 menelan puli T_F/T_R dan semua tali
   menembusnya. Balok atas ujung waterside dipecah (|x| >= 0.5) karena lari balik F masuk di sana dari kemiringan
   datar sampai curam.
5. Ditambah rel trolley underslung (ledge + kepala rel x ±1.3, puncak 21.8) di girder dan boom: roda trolley
   sebelumnya melayang.
6. Rail clamp dipindah ke x ±4.4, di antara dua bogie satu rel. Di x ±8.6 kotaknya berada di dalam rangka bogie.
   Jepit sekarang 2 rahang berputar dan housing terangkat 0.06 saat lepas.
7. Storm pin: pandu + barrel + bracket statis, pin + rod bergerak, y 0.67 (naik) ke 0.05 (masuk). Versi
   placeholder menurunkan pin sampai hampir seluruhnya di bawah tanah.
8. Bug lain yang ikut diperbaiki: kotak girder +x memakai lebar negatif (`P.ext(sx*2.5, sx*1.5)`, mesh terbalik),
   dan kunci tpl `gsu-sheave|r|w` dipakai dua builder berbeda. Sekarang hanya ada satu `sheaveWheel`, dengan
   jari-jari penanda agar putaran puli terlihat.

## Verifikasi numerik (node, skrip di scratchpad sesi)

- Siklus 0-96 s @30 fps: 0 aksi ditolak. 12 lompatan acak (mode capture) juga 0 ditolak. 11 uji negatif
  interlock semuanya terblokir dengan alasan yang benar.
- Travel -3.1 ke -39: dL_F -35.900, dL_R +35.900, jumlah maks 2e-14 (free-running terbukti). Hoist 19.2 ke
  -9.88: kedua grup 29.080. Angkat boom 0 ke 85 deg: dL_F +3.668 (spec 3.72), dL_R 0.
- Singgung: |cos(tali, jari-jari)| dan galat radius busur maks 5e-15 di semua puli dan pose.
- Forestay l1 = l2 = 14.630, |AB| 13.01 sampai 29.26 (rasio 2.249), terkunci lurus hanya di 0 deg. Lutut di
  (29.91, -16.30) pada 0 deg dan (48.87, 3.95) pada 85 deg. Lengan momen tali boom-hoist min 8.87 m. Reel-in
  boom-hoist 64.99 m per sisi.
- Storm pin: L 0.950 ke 1.570 (rasio 1.653 <= 1.8), overlap rod-barrel 0.280 >= 0.25, ujung di soket -0.60,
  tertanam di pandu 0.60.
- Sapuan clearance tiap 0.25 s sepanjang siklus. Celah terkecil (sudah dikurangi radius tali 0.035):
  R vs rangka sisi trolley 0.115; F keluar vs F balik 0.130 (42.5 deg); F balik vs balok atas WS trolley 0.165;
  F vs pelat ujung boom 0.188 (84.6 deg); boom-hoist vs kaki depan apex 0.225, vs bidang sisi boom 0.235;
  forestay vs bidang sisi boom 0.405; bbox grab vs kabin 0.78, vs hopper 2.68. Tidak ada nilai negatif.
- Pengecualian yang disengaja: lead drum (4 tali trolley + boom-hoist) melewati lantai/dinding rumah mesin
  (bukaan tidak dimodelkan); tali di bawah y = 0 hanya saat di atas palka (z <= -12).

## Build

- `npm run port:check`: 143 file, 0 error, 0 peringatan. `npm run port:build`: OK. `smoke.mjs`: 4 sim ok.
- Still samping t = 2/10/16/24/30/36/41/46 dirender tanpa error. Forestay melipat ke atas, boom 85 deg, grab
  turun ke tank top.

## Risiko untuk visual-qa

- Tali boom-hoist keluar lewat dinding waterside rumah mesin di y 28.58, x 2.6, sekitar 1 m di atas pintu
  rumah (x 2.55-3.45, puncak 27.6). Perlu bukaan atau pemindahan drum bila terlihat janggal.
- Celah rapat (0.115-0.19 m) di dalam trolley dan di ujung boom: periksa close-up ujung boom pada 40-85 deg.
- Kemiringan puli ujung 8.8 deg dan pergeseran x tali di busur diinterpolasi linear (aproksimasi 3D kecil).
- `CLOSE_TRAVEL` (2.0 m) hanya memutar drum close. Tali close tetap berakhir di kepala grab, tidak di balok
  bawah grab.
- Travel gantry dummy 4 m/s (dipercepat). Tampak samping tidak menunjukkan gerak x, jadi perlu sudut 3/4.
- Spec 4.3 (tabel singgung, titik ikat F ±0.40) dan Pilar 3 (posisi rail clamp ±8.6) kini berbeda dari kode.
  Angka kode yang berlaku.

---

# Log: visual-qa ronde perbaikan 1/3 (temuan bentuk)

Hanya `frame.js` disentuh (statis, di dalam `tpl`); `kinematics.js`/`ropes.js`/logika link grab tidak diubah.

## 1. Tali boom-hoist menembus dinding rumah mesin + pintu rumah mesin menggantung

- Dihitung ulang titik tembus pakai rumus `ropeTangent` yang sama dengan `kinematics.js boomHoistRope` (drum
  tetap di (z 7.5, y 26.4), apex sheave tetap di (z -3.0, y 36.0), segmen ini tidak tergantung sudut boom):
  titik singgung persis di **x = ±2.6 (boomHoistX), y = 28.58, z = 6.0** — cocok dengan temuan visual-qa.
- Ditambah collar + pipe stub (steel + dark, `P.cyl` radial 0.22/0.14) tembus dinding 0.22 m di titik itu, jadi
  tali tampak masuk lewat fairlead, bukan bidang polos.
- Ditambah tangga kecil 5 anak tangga (`HUMAN.RISE` persis mengisi gap 0.9 m: girderTop+0.1 → girderTop+1.0)
  + handrail di depan pintu rumah mesin (z 5.55→6.0, x 2.6-3.4).

## 2. Tangga tanpa stringer + balok pengikat kaki menembus tapak

- `stairTower()`: tambah 2 stringer (`P.bar`) di x0 dan x1 tiap flight, dari (x, y_awal, zA) ke (x, y_awal+dy,
  zB) — menopang tapak dan bordes secara visual (bordes sudah berada tepat di ujung stringer).
- Balok pengikat kaki y=12 (lattice tie) yang tadinya satu batang lurus zWR→zLR (lewat x ≈ 5.6-5.9 di z 3-5,
  persis tapak tangga x 2.8-9.2): dipecah jadi 2 segmen yang berhenti di z = 2.5 dan mulai lagi di z = 5.5,
  jadi tidak ada batang yang melewati jendela z 2.5-5.5 sama sekali (lebih sederhana daripada memindah tangga
  atau legX).

## 3. Hopper kotak pejal melayang

- Diganti jadi corong bertingkat (5 level `P.ext` menyempit linear dari x ±4.0/z ±3.0 di y=12 ke x ±0.8/z ±0.8
  di y=2.8 — footprint atas persis sama dengan box lama sehingga clearance spec.md 4.7 tidak berubah, makin
  sempit ke bawah jadi clearance di y=6 justru membesar) + chute outlet sempit y 2.0-2.8.
- Ditambah 4 kaki diagonal (`P.bar`, dark) dari dekat sudut atas corong turun ke dek kuay (y=0), mengisi gap
  ~2 m yang dilaporkan.

## 4. Kabin melayang / kaca tak terlihat

- Cangkang padat (`rb` box) diganti jadi lantai + atap tipis (`P.sharp`) + 4 tiang sudut (`P.bar`), dengan kaca
  `M.glass` mengisi bukaan sebenarnya di 4 sisi (depan waterside menghadap kapal — cocok arah `cabEye` —, dua
  sisi, dan belakang di kedua sisi pintu), tiap panel kaca menonjol 0.01-0.02 m dari permukaan cangkang supaya
  benar-benar terlihat dari luar (bukan tertanam di dalam box pejal seperti sebelumnya).
- Pintu kabin digeser dari z -7.82..-7.78 (membelah tepat bidang cangkang -7.8) ke z -7.86..-7.82 (di luar
  bidang lantai/atap, tidak coplanar dengan panel manapun).
- Ditambah 2 brace diagonal (`P.bar`, dark) dari sudut bawah-depan kabin (sisi waterside yang menjorok ~2.4 m
  di luar catwalk) turun-balik ke zona catwalk (z -7.9), supaya overhang depan tidak terlihat mengambang.

## Verifikasi

- `npm run port:check`: 143 file, 630 import, 0 error, 0 peringatan.
- `npm run port:build`: sukses (`port-bench.html` 1167 KB).
- Tidak ada angka di `spec.md`/`GSU_SPEC`/`kinematics.js` yang diubah; hanya geometri statis `frame.js`
  (footprint hopper atas, posisi pintu/jendela kabin, posisi pintu rumah mesin) yang disesuaikan untuk
  memperbaiki bentuk. Belum ada capture still baru dirender oleh agen ini — serahkan ke visual-qa ronde 2
  untuk verifikasi visual di bench.

## Ronde perbaikan 1/3 — temuan gerak: lengan grab tidak menyambung ke cangkang (kinematics)

- **Akar masalah** ada di `buildClamshellAttachment` (`sims/port/models/infra/mhc-attachments.js`), bukan di pemanggilan grab-unloader (`setGrab` -> `clamshell.setOpen(open)` sudah benar, tidak ada lengan duplikat):
  1. Profil cangkang memakai `rotateY(+PI/2)` yang memetakan shape +x ke **-z**: cangkang jaw `sign=+1` tergambar di sisi -z, padahal bibir baja, pin lengan dan arah rotasi buka mengasumsikan +z. Akibatnya saat buka kedua cangkang berayun ke dalam dan saling menembus, sementara pin lengan (+z) menggantung di udara; saat tutup ujung lengan masuk ke cangkang pasangannya, bukan cangkangnya sendiri.
  2. Lengan bukan link kaku: hinge turun dengan hukum linear tetap (-1.35 - 0.35 t), sehingga panjang lengan berubah 1.860 -> 1.376 (lengan di-scale), bukan 4-bar.
- **Perbaikan:** `rotateY(-PI/2)` (kunci tpl jaw -> `v3`); lengan kaku `ARM_L` = panjang pada pose tertutup, dan tinggi hinge/balok bawah diselesaikan tiap frame dari kendala |top - shoulder| = ARM_L (`pivotFor(ang)`, diekspor bersama `armLength`). Batang pemandu teleskopik ditambahkan pada balok bawah (kunci `lower-beam-v2`) karena hinge kini turun sampai -2.36 lokal, di bawah ujung kolom kepala (-1.65); batang tetap masuk kolom 0.39 m pada bukaan penuh.
- **Verifikasi numerik (lokal grab, skala 1):** panjang 4 lengan = 1.8599 pada open 0/0.25/0.5/1 (konstan); pin di koordinat cangkang (1.280, -0.780) selalu di dalam profil, 0.120 dari tepi profil dan 0.092 dari pelat ujung (> jari-jari batang 0.07, ujung batang terbenam). Hinge: -1.350 / -1.546 / -1.780 / -2.362. Cangkang tertutup z ±1.53, dasar -3.09; terbuka penuh z ±2.31, dasar -3.65.
- **Dampak ke grab-unloader (skala 1.35):** grab terbuka penuh 0.76 m lebih tinggi daripada tertutup (dulu lebih pendek). Di kepala maks 19.2, dasar grab terbuka = 14.27, masih 2.27 m di atas hopper 12.0 (spec 1.6 menyebut 2.68 untuk pose tertutup). Lebar terbuka x tetap ±1.82, z ±3.12 (sepanjang trolley). Builder MHC dan cradle ikut terbaiki karena memakai fungsi yang sama.
- `npm run port:check`: 0 errors, 0 warnings. `npm run port:build`: OK (port-bench 1167 KB). frame.js tidak disentuh.

---

## Ronde perbaikan 2/3 (temuan bentuk, termasuk 2 temuan baru)

Hanya `frame.js` disentuh. `kinematics.js`/`ropes.js`/`mhc-attachments.js` tidak disentuh (grab sudah lulus QA).

### 1. Tangga kecil di depan pintu rumah mesin: tanpa stringer, tapak ~0.09 m

- Diganti: 5 tapak tetap (`doorSteps = 5`, naik total 0.9 m persis gap lama), tapi run digeser ke `z = zEnd -
  doorSteps*doorTread` dengan `doorTread = 0.3` (jadi z 4.5 -> 6.0, bukan 5.55 -> 6.0) supaya tapak jadi 0.3 m
  dalam (sebelumnya 0.09 m). Ditambah 2 stringer (`P.bar`) di x = 2.6 dan 3.4 dari kaki ke puncak run,
  menopang tapak seperti `stairTower()`. Handrail dipanggil dengan `y0/y1` baru (lihat #3) jadi ikut miring.

### 2. TEMUAN BARU — `stairTower()` (tangga utama) dibangun di sumbu tertukar (lebar 6.4 m, tapak 0.10 m dalam, ~60 deg)

- `stairTower(P, steel, rail, x0, x1, z0, z1, topY)` diganti jadi `stairTower(P, steel, rail, x0, x1, zC, width,
  topY)`: `x0..x1` (tetap 2.8..9.2, 6.4 m) sekarang jadi RUN per flight (tiap tapak diinterpolasi di `xA..xB`,
  bukan lagi direntang penuh sebagai lebar); lebar tangga sekarang `width` (tetap konstan di `zA = zC -
  width/2`, `zB = zC + width/2`), dipanggil dengan `zC = 4.0, width = 0.9` (lebar walkway standar §1b) di
  tempat panggilan `buildFrame`. Dengan `topY = girderTop = 24.6`, `HUMAN.RISE`: `flights = 8`, `dy = 3.075`,
  `steps = 18`, tapak run = 6.4/18 ≈ 0.356 m (dalam target 0.32-0.36 m, kemiringan ≈ atan(0.171/0.356) ≈ 26
  deg, dekat 29 deg yang diminta). Stringer dan landasan (`P.ext`) diupdate memakai sumbu baru.
- **Penyesuaian posisi, dicatat sesuai instruksi:** jumlah flight genap (8) membuat flight terakhir berakhir di
  `x = x0 = 2.8` (bukan `x1`), karena `atX0` mulai `true` dan toggle tiap flight. Tidak ada kode lain yang
  menjangkar ke titik puncak tangga ini (diverifikasi: tidak ada referensi `stairTower`/`stairs` dari file
  lain), jadi tidak perlu penyesuaian lanjutan; `zC = 4.0` tetap di dalam jendela z 2.5-5.5 yang sudah
  dikosongkan dari brace mid-height leg (komentar baris atas), jadi tidak ada tabrakan baru.

### 3. TEMUAN BARU — handrail tangga melayang (offset y konstan di atas flight yang miring)

- `handrail(P, mat, x0, z0, x1, z1, y)` diubah jadi `handrail(P, mat, x0, z0, x1, z1, y0, y1 = y0)`: setiap
  post sekarang di `y = y0 + (y1-y0)*t` (interpolasi linear sepanjang flight), top rail dari `(x0, y0+RAIL,
  z0)` ke `(x1, y1+RAIL, z1)` - ikut kemiringan, bukan datar. `y1` default ke `y0` jadi semua pemanggilan lama
  (girder walkway, catwalk kabin, tangga kecil pintu rumah mesin) tetap flat tanpa perlu diubah. Dalam
  `stairTower()`, panggilan diubah ke `handrail(P, rail, xA, zA, xB, zB, y, y + dy)` (y di awal, y+dy di akhir
  flight).

### 4. Kaki hopper menembus dinding corong

- Titik atas kaki dipindah dari `sx*topXHalf*0.85` ke `sx*topXHalf` persis (sudut luar level teratas, bukan
  persentase lebar) pada `y = yTop = 12.0`. Titik bawah dipindah dari `sx*botXHalf*1.6` ke `sx*topXHalf*1.15`
  pada `y = 0` - kaki sekarang mengular dari sudut TERLEBAR (level teratas) sedikit melebar lagi ke bawah,
  bukan menyempit mengikuti corong. Karena tiap level di bawah level teratas selalu *lebih* sempit dari level
  teratas (`topXHalf=4.0 >= xH(i)` untuk semua `i`), garis lurus yang melebar dari titik terlebar otomatis
  berada di luar SEMUA level (diverifikasi manual level 0-4: `xH` 4.0/3.36/2.72/2.08/1.44, `zH`
  3.0/2.56/2.12/1.68/1.24, semuanya <= titik atas kaki) - tidak lagi bergantung pada taper box bertingkat yang
  membuat garis lurus ke dalam pasti menembus (lihat catatan matematis di komentar kode).

### 5. Kabin tidak tersambung ke girder; 2 brace diagonal melayang

- 2 brace diagonal lama (dari sudut lantai waterside kabin ke `z = -7.9`, tidak menyentuh catwalk - x-range
  catwalk cuma 2.8-3.7, lebih sempit dari `cbX1 = 5.0`) dihapus.
- Diganti 2 tiang vertikal (hampir vertikal, sedikit miring) dari sudut atap INBOARD kabin (`cbX0 = 2.6`,
  `cbY1 = 20.57`, di kedua `cbZ0`/`cbZ1`) naik ke muka luar girder (`S.girderOuterX = 2.5`, `S.girderBot =
  21.6`) - jarak x cuma 0.1 m jadi hampir lurus vertikal, benar-benar menyentuh girder. Sudut OUTBOARD
  (`cbX1 = 5.0`, overhang) sengaja dibiarkan tanpa penyangga dari bawah (opsi yang disebutkan di instruksi:
  kabin digantung dari girder, overhang kantilever seperti kabin GSU asli).

### Verifikasi

- `npm run port:check`: 143 file, 630 import, 0 error, 0 peringatan.
- `npm run port:build`: sukses (`port-bench.html` 1167 KB).
- Tidak ada angka di `spec.md`/`GSU_SPEC`/`kinematics.js` yang diubah; hanya geometri statis `frame.js`.
  Belum ada capture still baru dirender oleh agen ini - serahkan ke visual-qa ronde 3 untuk verifikasi visual.
