# Spec Tahap 2 — Grab Ship Unloader (Konecranes AGD Kelas 1)

> Masukan: `ref.md` (Gate 1 **belum lulus penuh**: Lapis 1/2/4 sebagian). Blueprint ini menurunkan semua angka yang hilang secara eksplisit.
> Semua perhitungan dijalankan dengan `node` (skrip di scratchpad sesi, hasil dikutip di bawah). Tidak ada kode di `sims/` yang ditulis pada tahap ini.

**Label sumber per angka (wajib diteruskan ke JSDoc builder):**

| Label | Arti |
|---|---|
| `[AGD]` | spesifik Konecranes AGD, sumber sekunder yang saling mengonfirmasi (ringkasan brosur, press release, majalah) |
| `[AGD-foto]` | dibaca kualitatif dari foto Bristol Port (sumber Konecranes), tanpa ukuran |
| `[GEN]` | generik sekelas, bukan AGD (foto TAKRAF GSU, 29 CFR 1917.45, praktik crane rel) |
| `[EST]` | derivasi/estimasi Tahap 2 (rasio terhadap kapal sasaran, `HUMAN`, atau geometri lain), **bukan ukuran pabrikan** |
| `[REPO]` | angka yang sudah ada di repo (`WATER`, Supramax `buildToyBulkCarrier`, `HUMAN`) |

---

## Pilar 1 — Domain, nama, skala, origin, amplop sapuan

### 1.1 Domain & file

- Peran fisik: infrastruktur tetap quay-side yang bergerak di rel (seperti STS) → `sims/port/models/infra/` (AGENTS §3; STS dan level-luffing crane juga di sini).
- **Tidak digabung ke `bulk-handling.js`**: file itu sudah 322 baris; objek ini diperkirakan ±900 baris (portal, boom, solver tali, interlock). Ikut pola `infra/crane.js` → `infra/crane/`:
  - `sims/port/models/infra/grab-unloader/spec.js` — `PAL`, `GSU_SPEC`, fungsi geometri murni (`boomPoint(s, o, θ)`, `forestayKnee(A, B, l1, l2)`), ±110 baris
  - `sims/port/models/infra/grab-unloader/frame.js` — portal, girder, apex, rumah mesin, tangga, kabin, hopper (statis `tpl`), ±320 baris
  - `sims/port/models/infra/grab-unloader/boom.js` — boom statis + grup puli boom, ±170 baris
  - `sims/port/models/infra/grab-unloader/ropes.js` — solver garis singgung lingkaran→lingkaran + mesh segmen tali, ±130 baris
  - `sims/port/models/infra/grab-unloader/index.js` — `buildToyGrabShipUnloader`, trolley, grab, interlock, API, ±260 baris
  - barrel baru `sims/port/models/infra/grab-unloader.js`: `export * from './grab-unloader/index.js';`
  - **barrel yang diubah:** `sims/port/models/infra.js` + `export * from './infra/grab-unloader.js';`
- Nama builder: **`buildToyGrabShipUnloader(options = {})`**.
- Pakai ulang: `buildClamshellAttachment` (`infra/mhc-attachments.js`) untuk grab; `buildToyConveyor` (`infra/bulk-handling.js`) **tidak** di dalam builder (konveyor quay adalah infra tetap terpisah yang dipasang oleh peta, lihat 1.5).

### 1.2 Beda arsitektur dengan `buildToyLevelLuffingCrane` (wajib, bukan duplikasi)

| Aspek | `buildToyLevelLuffingCrane` (sudah ada) | `buildToyGrabShipUnloader` (baru) |
|---|---|---|
| Struktur atas | slewing (`setSlew`), rumah mesin berputar | **tidak ada slew**; girder utama lurus tegak lurus quay |
| Boom | satu boom luffing yang mengangkat beban di ujungnya, sudut kerja 0.25–1.15 rad | boom waterside **horizontal saat kerja** (rel trolley datar), diangkat 0→85° **hanya untuk parkir/badai**, tidak pernah membawa beban saat bergerak |
| Pembawa beban | tali tunggal dari ujung boom | **trolley tali bebas (free-running)** yang berjalan sepanjang girder+boom; 4 tali dari 4 winch identik |
| Gerak horizontal grab | ubah sudut luff | **perpindahan trolley** akibat beda gulung winch depan vs belakang (tanpa motor traverse) |
| Penopang boom | tidak ada | apex segitiga + **forestay lipat 2-batang** + tali boom-hoist 4 part |

### 1.3 Skala & sistem koordinat

- `@scale real` (k = 1, 1 unit = 1 m, manusia 1,75 m), AGENTS §1b. `@reference Konecranes AGD (Advanced Grab Drive) grab unloader, size class 1 (outreach 30–33 m, rail span 11–20 m, backreach 0–20 m); deployed posture from Bristol Port photo (Konecranes case study); front-view proportions from TAKRAF GSU (generic class, not AGD)`.
- **Origin:** tengah bentang rel (x = 0 di tengah portal sepanjang rel, z = 0 di tengah antara dua rel), `y = 0` = kepala rel = permukaan quay.
- **Arah:** mengikuti konvensi crane quay di repo (`infra/crane/spec.js`: outreach −Z, backreach +Z):
  - `+x` = sepanjang quay = arah gantry travel (tidak punya "depan"; `+x` dipilih sebagai arah positif `roll(d)`).
  - `−z` = waterside (boom, kapal), `+z` = landside (backreach, rumah mesin). `y` ke atas.
- Rel waterside di `z = −7.0`, rel landside di `z = +7.0`.

### 1.4 `GSU_SPEC` (konstanta terpusat di `spec.js`)

| Kunci | Nilai | Label | Catatan |
|---|---|---|---|
| `railSpan` | 14.0 | `[EST]` dari `[AGD]` 11–20 | dipilih di ujung bawah-tengah agar portal muat dermaga tunggal (ref.md). **Tidak** dijadikan opsi: clearance tangga/kabin/hopper hanya diverifikasi pada 14 m |
| `outreach` | 32.0 (opsi, clamp 30–33) | `[EST]` dari `[AGD]` 30–33 | dari rel waterside ke sumbu grab terjauh |
| `backreach` | 10.0 (opsi, clamp 10–20) | `[EST]` dari `[AGD]` 0–20 | dari rel landside ke ujung girder; ≥ 10 agar rumah mesin muat |
| `zWR`, `zLR` | −7.0, +7.0 | `[EST]` | rel waterside / landside |
| `legBaseX`, `legTopX` | ±7.0, ±4.2 | `[EST]`+`[GEN]` | kaki-A menyempit dalam x (tampak depan TAKRAF Bangladesh); `legX(y) = 7.0 − 2.8·y/21.6`, tebal kaki ±0.45 |
| `girderBot`, `girderTop` | 21.6, 24.6 | `[EST]` | twin box girder di x = ±2.0 (lebar 1.0; muka dalam ±1.5), z = −7.4 … +17.0 |
| `trolleyRailY` | 21.8 | `[EST]` | rel trolley di ledge flens bawah sisi dalam (x = ±1.35); trolley **underslung** sesuai `[AGD-foto]` "rel trolley di sisi bawah boom" |
| `hinge` | (y 24.8, z −7.6) | `[EST]` | pin boom di atas chord atas (lihat Pilar 4.1 alasan) |
| `boomLen`, `tipSheaveS` | 36.0, 35.0 | `[EST]` | = outreach + 4.0 / + 3.0 |
| `boomDepth` | 3.0 (akar) → 1.8 (ujung) | `[EST]` | chord bawah datar di y = 21.6 (rel trolley level), chord atas meruncing |
| `boomStowDeg` | 85 | `[EST]` | **tidak ada foto AGD posisi stowed**; dipilih dari clearance kapal (Pilar 4.1) |
| `apex` | (y 36.0, z −3.0), x = ±2.0 | `[EST]`+`[AGD-foto]` "segitiga kecil di puncak portal" | kepala apex + tiang lampu sampai y = 40.0 `[AGD-foto]` tiang ramping |
| `forestayS` | 22.0 dari pin, di chord atas | `[EST]` | ≈ 0.61·boomLen |
| `ropeX` | depan (F) ±0.40, belakang (R) ±0.85 | `[EST]` | 4 tali, `[AGD]` 4 winch identik |
| `sheave` | trolley R 0.50 (pusat y 21.2), ujung boom R 0.65 (pusat y 22.35), deflektor F R 0.65 / R R 0.50 di z = +8.0, drum R 0.60 | `[EST]` | |
| `zHopper`, `zRaisePark` | −3.1, −5.6 | `[EST]` | posisi trolley di atas hopper / posisi parkir untuk angkat boom |
| `ztMin` | −39.0 | turunan | `zWR − outreach` |
| `headMax`, `headMin` | 19.2, −9.88 | `[EST]` | tinggi kepala grab (lihat 1.6) |
| `headTravelMin` | 18.0 | `[EST]` | kepala grab minimal saat trolley berjalan di luar zona hopper |
| `grabScale` | 1.35 | `[EST]` | lihat Pilar 4.5 |
| `wheel` | Ø 0.63, 4 per sudut, pitch 1.2 m | `[EST]` | 16 roda total |

### 1.5 Penempatan terhadap quay & kapal (uji muat, `[REPO]` + `[EST]`)

- Tepi quay: 3.0 m waterside dari rel waterside → lokal `z = −10.0` `[EST]`. Fender standoff 2.0 m → sisi kapal dekat `z = −12.0`, sisi jauh `z = −44.0` (B = 32 `[REPO]`).
- Hatch Supramax (`ow = 0.54·B ≈ 17.3 m`, terpusat) → dari rel waterside 12.35 … 29.65 m. Outreach 32 m mencakup coaming jauh dengan sisa **2.35 m** ✓.
- Konveyor quay sepanjang x di bawah hopper (`z = −3.1`), `buildToyConveyor({height: 1.6, covered: false})` dipasang oleh `world/portmap`, bukan oleh builder. Outlet chute hopper di y = 2.8; puncak sabuk ≈ 1.97 → celah 0.8 m. Versi `covered` (tudung sampai ≈ 3.1) **tidak** boleh dipakai di bawah chute.

### 1.6 Tinggi angkat (Lapis 3 gap, dihitung) — semua `[EST]`

Asumsi: `WATER = −4.2` `[REPO]`; Supramax T = 11, F = 6.6 → D = 17.6 `[REPO]`; draft ballast 6.0 `[EST]`; pasang tertinggi +1.5, surut −1.0 terhadap `WATER` `[EST]`; double bottom 1.8 `[EST]`; coaming+hatch terbuka = dek + 3.0 (dari `yBase = F + 2.0` + daun 0.97 di `bulk-carrier.js`) `[REPO]`.

| Besaran | Hasil |
|---|---|
| dek saat ballast | y = 7.40 |
| puncak coaming terbuka, ballast + pasang | y = 11.90 |
| dasar grab minimal saat lewat coaming (+1.5 clearance) | y = 13.40 |
| kepala grab maks = sheave trolley 21.2 − headroom 2.0 | **y = 19.20** → dasar grab 14.68, sisa **1.28 m** ✓ |
| tank top, draft penuh + surut | y = −14.40 |
| kepala grab min (dasar grab di tank top) | **y = −9.88** |
| langkah hoist kepala grab | 29.08 m |
| lift di atas rel / di bawah rel | **14.7 m / 14.4 m** |
| dasar grab di atas puncak hopper (12.0) saat kepala maks | 2.68 m ✓ |
| rumah kapal + tiang radar, ballast + pasang | y = 29.80 |
| chord bawah boom kerja (21.6) vs rumah kapal | **−8.2 m** → boom wajib diangkat sebelum gantry melewati rumah kapal (interlock I4) |

### 1.7 Amplop sapuan (dihitung)

Tidak ada slew → `R_tail`/`R_sweep` slew tidak berlaku; yang berlaku adalah sapuan angkat boom (bidang yz) dan travel gantry (x).

| Besaran | Nilai |
|---|---|
| `R_tail` (landside, dari origin) | 17.0 m (ujung girder + counterweight, `zLR + backreach`) |
| `R_max_outreach` (waterside, dari origin) | 43.6 m (ujung boom kerja); grab di 39.0 m (= 32 m dari rel WS) |
| `R_boom` (sapuan angkat, pin → sudut boom terjauh) | 36.14 m, seperempat lingkaran di bidang yz, dari 0° ke 85° |
| Panjang sepanjang rel (x), stowed = deployed | 18.8 m (buffer bogie ±9.4); rumah mesin ±4.0, kabin x 2.6…5.0, tangga x 2.8…9.2 |
| Lebar melintang quay (z) **deployed** | −43.6 … +17.0 = **60.6 m** |
| Lebar melintang quay (z) **stowed 85°** | −13.93 … +17.0 = **30.9 m** (boom stowed tetap 1.93 m melewati sisi kapal dekat, tapi di y ≥ 38.4, lihat 4.1) |
| Tinggi deployed / stowed | 40.0 (puncak tiang lampu apex) / 60.54 (ujung boom 85°) |
| Bench (travel dummy ±6 m) | footprint x ±15.4, z −43.6…+17.0, y 0…60.6 |
| Jarak antar-unit sepanjang rel (peta) | ≥ 18.8 + 1.0 = 19.8 m (dua unit berdampingan seperti foto Bristol) |

---

## Pilar 2 — Palet & material

```js
const PAL = {
  body: '#8e4a3f',            // structure: portal, kaki, girder, boom, apex (merah oksida diredam dari livery AGD Bristol; S 39 % L 40 %)
  house: '#c8c6bf',           // structure: rumah mesin & dinding kabin (S 8 % L 77 %)
  steel: PORT.structure.steel,     // structure: catwalk, stringer tangga, pipi puli, hopper (S 11 % L 37 %)
  dark: PORT.structure.steelDark,  // structure: bogie, rangka roda, interior hopper, drum (S 12 % L 24 %)
  wire: PORT.structure.wire,       // structure: tali baja
  rubber: PORT.ground.rubber,      // structure: buffer bogie
  rail: PORT.signal.work,          // signal: handrail & toe-board (area kecil)
  cope: PORT.signal.cope,          // signal: strip buffer, storm-pin flag, penanda pin
  beacon: PORT.signal.beacon,      // signal: lampu aviasi apex & ujung boom
  grab: '#d6a22c',                 // signal: grab (default buildClamshellAttachment; duplikat dikenal 'work yellow' -> kandidat PORT)
};
```

- **Rule of Area:** struktur besar (≥ 5 % overview) = `body`, `house`, `steel`, `dark`, semuanya di tier *structure* (saturasi ≤ 39 %). `body` dipilih **diredam** dari merah Bristol `[AGD-foto]` agar tetap di "low–mid saturation" AGENTS §2; opsi `color` boleh mengganti (mis. `'#7c4a43'` S 30 % untuk lebih tenang, atau abu `#d2d2cc` seperti STS). Kuning/merah/oranye jenuh hanya pada handrail, buffer, lampu, grab (area kecil).
- Material: `toyMat(c, {paint: true, rough: 0.55})` untuk cat; baja/tali `metal ≤ 0.4`; kaca kabin `M.glass` (gelap opak); lampu `emissive`.
- Detail FREE: pelat nomor unit di girder (`P.text`, offset +0.02 m), garis las panel girder lewat `canvasTex` ≤ 512 px.

---

## Pilar 3 — Pohon `Group`, pivot, cache key

Notasi pivot: **lokal** (terhadap parent) / **dunia** (terhadap origin builder, `y = 0` = rel), pada pose default (boom 0°, trolley di hopper).

```
group                                   lokal (0,0,0)                       dunia (0,0,0)
├─ frame  [tpl gsu-frame|{color}|{backreach}]   statis
│    balok sill (x, di z=±7), 4 kaki-A, balok kepala kaki dipecah (WS: x∈±[1.5,4.65], tengah |x|<1.5 bebas untuk tali/grab;
│    LS: menerus), twin girder z −7.4…7+backreach, dek girder + walkway sisi +x, lug pin boom, apex A-frame (kaki depan dari
│    (y 24.6, z −6.6), kaki belakang dari (y 24.6, z +5.0), x = ±2.0, TANPA silang antar kaki apex di |x|<1.5 di bawah y 34),
│    tiang lampu apex y 36→40, rumah mesin x ±4.0 z 6…16 y 24.6…30.6, counterweight z 15…17 y 19.6…24.6, menara tangga,
│    catwalk kabin, kabin (+M.glass), hopper + chute, pipi deflektor & pipi apex (pipi saja; roda puli animasi)
├─ bogies[4]  [tpl gsu-bogie|{color}]   lokal (±7.0, 0, ±7.0)               dunia sama
│    └─ wheels[4] (spin, rotation.z = −d/0.315)  lokal (±0.6|±1.8, 0.315, 0)   dunia (±7.0±0.6|±1.8, 0.315, ±7.0)
├─ stormPins[4] (translate y)            lokal (±7.0, y_pin, ±7.0 ∓ 1.0 ke dalam)  y_pin: 0.6 (diangkat) → 0.0 (masuk soket, ujung −0.6)
├─ railClamps[4] (jaw rotate)            lokal (±8.6, 0.35, ±7.0)
├─ drums[5] (spin)                       F-hoist/F-close (∓0.65… lebar 1.2, 26.4, 13.0); R-hoist/R-close (∓0.95 lebar 1.6, 26.4, 14.6);
│                                        boom-hoist (0, 26.4, 7.5) lebar ±2.8      lokal = dunia
├─ deflectors[4] (spin)                  F (±0.40, 22.35, 8.0) R 0.65; R (±0.85, 21.2, 8.0) R 0.50     lokal = dunia
├─ apexSheaves[2] (spin)                 (±2.6, 36.0, −3.0) R 0.6                                      lokal = dunia
├─ boom  [pivot]                         lokal (0, 24.8, −7.6) rotation.x = +θ (θ>0 mengangkat ujung)   dunia sama
│   ├─ static [tpl gsu-boom|{color}|{outreach}]  koordinat boom-lokal: s = −z (jarak dari pin), o = y − 24.8
│   │    twin chord x=±2.0, chord bawah o = −3.2 (datar), chord atas o = −0.2 → −1.4, lattice, rel trolley o = −3.0,
│   │    catwalk boom sisi +x (x 2.5…3.4, dek o = −3.2), kepala ujung, lug forestay & boom-hoist di s = 22
│   ├─ tipSheaves[2] (spin)              lokal (±0.40, −2.45, −35.0)        dunia θ0 (±0.40, 22.35, −42.6)
│   ├─ guSheaves[2] (spin)               lokal (±0.40, −1.30, −0.6)          dunia θ0 (±0.40, 23.50, −8.2)
│   ├─ hoistBlock[2] (spin)              lokal (±2.6, −0.99, −22.0)          dunia θ0 (±2.6, 23.81, −29.6)
│   └─ anchors: boomTip                  lokal (0, −3.2, −36.0)              dunia θ0 (0, 21.6, −43.6)
├─ forestay[2] (x = ±2.0) — link1 A→K, link2 K→B: mesh di ruang `group`, dihitung tiap frame (Aturan 9), BUKAN anak `boom`
├─ trolley  [tpl gsu-trolley|{color}]    lokal (0, 21.8, z_t)               dunia sama (anak `group`, BUKAN `boom`: rel level saat θ=0;
│   │                                     saat boom naik trolley wajib di girder, z_t = −5.6)
│   │    badan y lokal −1.2…+0.4 (dunia 20.6…22.2), x ±1.1, z ±1.6; roda x ±1.35
│   ├─ T_F[2] (spin)                     lokal (±0.40, −0.6, −0.9)           dunia (±0.40, 21.2, z_t−0.9)
│   ├─ T_R[2] (spin)                     lokal (±0.85, −0.6, +0.9)           dunia (±0.85, 21.2, z_t+0.9)
│   └─ anchors: cctv                     lokal (0, −1.2, 0) arah −y
├─ grabRig                               lokal (0, y_head, z_t)             dunia sama
│   └─ clamshell.group (buildClamshellAttachment, scale 1.35)  titik ikat tali lokal (±0.40, 0, −0.4) F, (±0.85, 0, +0.4) R
├─ ropes — mesh silinder unit (`cylG(r,r,1)`), di-scale per segmen tiap frame (bukan tpl):
│     4 tali trolley (F-hoist, F-close, R-hoist, R-close) × 3–6 segmen; 2 tali boom-hoist × (drum→apex + 4 part apex↔blok)
└─ anchors (Object3D) — lihat Pilar 5
```

**Cache key (AGENTS §5.3):** opsi yang mengubah geometri/warna = `color`, `outreach`, `backreach`.
- `gsu-frame|${color}|${backreach}` (girder, counterweight, rumah mesin tergantung `backreach`)
- `gsu-boom|${color}|${outreach}` (panjang boom = outreach + 4)
- `gsu-bogie|${color}`, `gsu-trolley|${color}`, `gsu-sheave|${r}|${w}` (roda puli per jari-jari/lebar), `gsu-drum|${len}`
- `gsu-stay|${color}|${l1}` untuk mesh link forestay (panjang link tergantung `outreach` lewat B → kunci pakai `l1.toFixed(3)`)
- Grab: kunci milik `buildClamshellAttachment` (`…|${color}`) sudah lengkap; `grabScale` adalah transform, bukan geometri.
- `railSpan` sengaja **bukan** opsi (lihat 1.4).

**Nilai balik:** `{group, railSpan, outreach, backreach, liftAbove: 14.68, liftBelow: 14.40, boomStowDeg: 85, anchors, state, setTrolley(z), setHoist(yHead), setGrab(open), setBoom(t), setStormPins(t), setRailClamps(t), roll(d), can(action)}`.

---

## Pilar 4 — Invarian kinematika (dihitung)

### 4.1 Pin boom & angkat boom (0° → 85°)

- **Konflik yang ditemukan & diperbaiki di spec:** pin awalnya di y = 24.3 (dalam tinggi girder). Saat θ = 80°, sudut atas akar boom berputar ke z = −7.34 dan masuk ke ujung girder (muka z = −7.4) sedalam 0.06 m. **Perbaikan:** pin dinaikkan ke y = 24.8 (lug di atas chord atas), sehingga seluruh penampang boom berada di bawah pin (`o ≤ −0.2`). Hasil: z maks sudut akar boom selama 0…80° = **−7.80** (< −7.4 ✓, celah 0.40).
- Rumus: `u(θ) = (y sinθ, z −cosθ)`, `n(θ) = (y cosθ, z sinθ)`, titik boom `P = H + s·u + o·n`.

| θ | pusat puli ujung (y, z) | ujung boom chord bawah | chord bawah akar |
|---|---|---|---|
| 0° | (22.35, −42.60) | (21.60, −43.60) | (21.60, −7.80) |
| 80° | (58.84, −16.09) | (59.70, −17.00) | (24.44, −10.79) |
| 85° | (59.45, −13.09) | — | — |

- **Sudut stowed (konflik kedua, diperbaiki):** pada 80°, chord bawah boom melintasi sisi kapal (z = −12) di y = 31.33, hanya **1.53 m** di atas rumah+tiang kapal (29.80, ballast+pasang). 82° → 3.31 m; **85° → 8.58 m ✓** → `boomStowDeg = 85` `[EST]`.
- Titik terendah boom selama sapuan = 21.60 (θ = 0), selalu di atas puncak kabin 20.57 (celah ≥ 1.03 ✓).

### 4.2 Forestay lipat 2-batang (linkage 2-titik, Aturan 9)

- A (apex) = (y 36.0, z −3.0); B (lug boom, s = 22, chord atas o = −0.99) bergerak dengan boom. `|AB|₀ = 29.237` → `l1 = l2 = 14.618` (lurus terkunci saat θ = 0, sudut forestay 24.5° di atas horizontal).
- Lutut K = perpotongan lingkaran (A, l1) dan (B, l2), dipilih sisi atas-landside; mesh link diupdate tiap frame (`quaternion.setFromUnitVectors`), bukan anak `boom`.

| θ | B (y, z) | \|AB\| | K (y, z) | lengan momen tali terhadap pin | jarak K dari sumbu boom | bayar tali boom-hoist (4 part) |
|---|---|---|---|---|---|---|
| 0° | (23.87, −29.60) | 29.24 | (29.93, −16.30) lurus | 8.28 | 5.13 | 0.00 |
| 10° | (27.70, −29.43) | 27.70 | (36.31, −17.61) | 9.31 | 9.60 | 6.15 |
| 40° | (38.23, −25.05) | 22.17 | (46.60, −13.07) | 11.61 | 13.18 | 28.29 |
| 60° | (43.39, −19.41) | 17.99 | (50.20, −6.47) | 12.10 | 13.67 | 44.97 |
| 85° | (46.63, −10.45) | 12.98 | (48.83, +4.01) | 10.19 | 13.66 | 65.01 |

- Lengan momen ≥ 8.28 m di seluruh rentang → tidak pernah titik mati ✓. Lutut selalu ≥ 5 m di sisi atas boom (tidak menembus boom) dan tidak pernah menyentuh rumah mesin (z 6…16, puncak 30.6): pada θ kecil K berada di z ≈ −16…−17 (jauh waterside dari rumah), dan saat K masuk ke z > 0 (θ ≳ 75°) tingginya sudah ≈ 49 m ✓.
- Tali boom-hoist A↔B (x = ±2.6) **bukan silinder**: rasio \|AB\| maks/min = 2.25 dipenuhi oleh reeving 4 part, bayar 65.0 m. Forestay di x = ±2.0, tali di x = ±2.6 → terpisah 0.6 m dalam x.
- **Silinder hidrolik utama: tidak ada** (semua gerak utama tali/winch). Satu-satunya aktuator linear: storm pin (4.6).

### 4.3 Jalur tali trolley (free-running, 4 winch) — interpretasi teknik `[EST]` dari `[AGD]` "4 winch identik, tanpa tali traverse, tanpa trolley kompensasi"

Reeving yang dipakai (tidak ada diagram AGD; ditandai asumsi di JSDoc):
- **Grup R (belakang, x = ±0.85):** drum R (z 14.6, y 26.4) → deflektor R (z 8.0, pusat y 21.2) → horizontal di **y = 21.70** → atas T_R → turun vertikal di `z_t + 0.4` → grab.
- **Grup F (depan, x = ±0.40):** drum F (z 13.0, y 26.4) → deflektor F (z 8.0, pusat y 22.35) → horizontal di **y = 23.00** (di atas badan trolley 22.2, celah 0.8) → bawah G_u (akar boom) → puli ujung boom (lilit 180°) → kembali di **y = 21.70** → atas T_F → turun vertikal di `z_t − 0.4` → grab.
- Masing-masing grup punya 1 tali hoist + 1 tali close → 4 winch identik `[AGD]`.

Titik singgung (dihitung, singgung luar drum→deflektor):

| Segmen | Titik singgung deflektor (z, y) | Titik singgung drum (z, y) | Panjang |
|---|---|---|---|
| F | (7.59, 22.86) | (12.63, 26.87) | 6.43 |
| R | (7.69, 21.59) | (14.22, 26.87) | 8.40 |

Kesetaraan level singgung (wajib persis, agar segmen horizontal benar-benar horizontal):
- puncak deflektor F 22.35 + 0.65 = **23.00** = puncak puli ujung 22.35 + 0.65 ✓
- dasar puli ujung 22.35 − 0.65 = **21.70** = puncak T_F/T_R 21.2 + 0.5 ✓; puncak deflektor R 21.2 + 0.5 = 21.70 ✓
- puncak puli ujung 23.00 < chord atas boom di s = 35 (23.43) ✓; dasar 21.70 > chord bawah 21.6 ✓
- G_u: pusat o = −1.30 (y 23.50), R 0.5 → dasar 23.00 = level tali F ✓; dasar G_u vs puncak trolley 22.2 → 0.80 ✓

Persamaan panjang variabel (bukti "free-running"):
`L_F = (z_t − 0.9 − z_tip) + (21.2 − y_head) + C_F`, `L_R = (8.0 − z_t − 0.9) + (21.2 − y_head) + C_R`
- hoist murni: kedua grup bayar sama besar; travel murni: `ΔL_F + ΔL_R = 0.00` (dihitung) ✓ → trolley bergerak hanya dari beda gulung winch F vs R.
- Rentang variabel: L_F 4.70 … 69.78 m, L_R 12.10 … 77.18 m (drum R 0.6 → ±18.6 lilitan untuk 70 m).
- Rotasi puli tiap frame: `rotation.x = −ΔL_segmen / R_sheave` (Aturan 8); drum `−ΔL/0.6`.

Batas trolley:
- `z_t ∈ [−39.0, −3.1]` (langkah 35.9 m). Saat `z_t = −39.0`, ujung depan trolley z = −40.6 vs tepi landside puli ujung −41.95 → celah **1.35 m** ✓.
- Celah rel di sambungan pin: ujung girder −7.4, akar boom −7.8 (0.4 m, dijembatani roda trolley pitch ≥ 1.2) — rel menyambung hanya saat θ = 0.

Saat boom 85° (trolley parkir z_t = −5.6):
- Tali F naik lewat G_u sepanjang boom; tali balik F menjadi diagonal ujung boom → T_F. Panjang variabel F naik ≈ **3.72 m** (winch F wajib bayar saat angkat boom; interlock I3).
- Diagonal tali balik vs kaki depan apex (bidang yz): parkir di −3.1 → jarak **0.01 m** ✗; **perbaikan: parkir angkat di z_t = −5.6 → 0.99 m ✓** (ditambah pemisahan x: tali |x| ≤ 0.85, muka dalam kaki apex |x| ≥ 1.65). Karena itu kaki apex dilarang punya silang di |x| < 1.5 di bawah y = 34.
- Semua tali berada di celah antar-twin-girder (|x| ≤ 0.85 < muka dalam 1.5); balok kepala kaki waterside dipecah (tengah |x| < 1.5 kosong) agar tali vertikal & grab lewat saat trolley melintasi z ≈ −7 ✓ (konflik ketiga, diperbaiki di Pilar 3).

### 4.4 Teleskopik

- Tidak ada lengan teleskopik. Storm pin di pandunya: panjang pin 1.30, masuk soket 0.60 → tertanam di pandu **0.60 m ≥ 0.30** ✓.

### 4.5 Grab (reuse `buildClamshellAttachment`)

- **Temuan risiko:** label "38 m³" di `mhc-attachments.js` tidak cocok dengan geometrinya. Luas penampang cangkang (shoelace pada profil `makeShellGeo`) → kapasitas tertutup ≈ **10.5 m³** pada skala 1.
- Skala 1.35 → **25.9 m³**, tinggi 4.52 m, lebar 3.65 m (x ±1.82). Batu bara 0.85 t/m³ → muatan 22.0 t + bobot grab ≈ 23.3 t → SWL ≈ 45 t, di dalam `[AGD]` 16–65 t ✓. `grabScale` = transform group; linkage 4-bar internal tetap dihitung dinamis oleh `setOpen` (Aturan 9 sudah dipenuhi builder asal) ✓.
- `ropeMode: 4` cocok dengan 4 tali. Titik ikat tali di pelat adaptor (±1.215 setelah skala): F ±0.40, R ±0.85 ✓ di dalam pelat.

### 4.6 Storm pin (aktuator linear kecil)

- Silinder: `L_min` 0.95, stroke 0.60 → `L_max` 1.55; `L_max/L_min = 1.632 ≤ 1.80` ✓. Barrel 0.90 + rod 0.95 − L_max = **0.30 ≥ 0.25** ✓ (barrel dinaikkan dari 0.85 → 0.90 setelah hitungan pertama memberi 0.25 tepat di batas).

### 4.7 Clearance statis (dihitung)

| Pasangan | Celah |
|---|---|
| hopper (x ±4.0) vs muka dalam kaki di y = 12 / y = 6 | 0.99 / 1.77 ✓ |
| hopper (z −6.1…−0.1) vs muka dalam kaki WS (z −6.55) | 0.45 ✓ |
| catwalk kabin (x ≤ 3.7) vs muka dalam kaki di y = 17.57 (4.27) | 0.57 ✓ |
| grab (x ±1.82) vs catwalk kabin (x ≥ 2.8) | 0.98 ✓ |
| kabin (z ≤ −7.8) vs muka kaki WS (−7.45) | 0.35 ✓ |
| puncak kabin 20.57 vs chord bawah boom 21.6 / dek catwalk boom 21.45 | 1.03 / 0.88 ✓ |
| kepala grab maks 19.2 vs dasar balok kepala kaki WS 20.4 / dasar trolley 20.6 | 1.2 / 1.4 ✓ |
| boom stowed 85° di atas rumah kapal (pada z = −12) | 8.58 ✓ |

### 4.8 Interlock (Lapis 4) — dipasang di `can(action)` dan dipatuhi animasi bench

| ID | Aturan | Label |
|---|---|---|
| I1 | `setTrolley` ke z < −7.4 (di boom) hanya bila θ = 0 dan forestay terkunci lurus | `[EST]` (praktik umum) |
| I2 | trolley berjalan di luar zona hopper hanya bila `y_head ≥ 18.0`; di zona hopper `y_head ≥ 17.02` (dasar grab ≥ hopper + 0.5) | `[EST]` (geometri 1.6) |
| I3 | `setBoom(t>0)` hanya bila trolley di `z_t = −5.6`, `y_head = 19.2`, grab tertutup ≤ 0.3; winch F membayar ΔL selama angkat | `[EST]` |
| I4 | `roll(d)` hanya bila storm pin terangkat (t = 0), rail clamp lepas, dan θ = 85° (boom terangkat) — asumsi operasional harian | `[EST]` **asumsi teknik, tidak ditemukan di sumber** |
| I5 | Badai: peringatan angin → stop travel → boom menjauh dari kapal (angkat ke 85°) → rail clamp + storm pin masuk | `[GEN]` 29 CFR 1917.45(g)(3)–(4) |
| I6 | storm pin diinterlock dengan travel (travel hanya saat pin lepas); rail clamp = rem parkir, storm pin = pengaman badai | `[GEN]` sumber sekunder |
| I7 | Mode AGD: grab diturunkan & dibuka tepat di atas hopper; pola buka sama tiap siklus | `[AGD]` verbal — animasi buka hanya di `z_t = −3.1` |

---

## Pilar 5 — Human walkthrough & anchor

Dimensi dari `HUMAN` (`core/scale.js`): `RAIL` 1.05, `DOOR` 2.0, `RISE` 0.18, `RUNG` 0.3; walkway 0.5 H ≈ 0.9.

| # | Segmen | Geometri | Cek |
|---|---|---|---|
| 0 | quay `y = 0` | pintu masuk menara tangga di sisi +x landside, x 8.3…9.2, z 3.0…3.9; pagar dasar punya entry gap 0.75 | di antara rel, tidak di jalur bogie (bogie z 7 ± 0.65) ✓ |
| 1 | menara tangga switchback | footprint x 2.8…9.2, z 3.0…5.0; 7 flight × 20 riser, **rise 0.1757** (`HUMAN.RISE` −2.4 %), tread 0.242 (2R+T = 0.59), 2 stringer + 2 handrail miring 1.05 + tiang ujung per flight (Aturan 7) | menara di luar girder (x ≥ 2.8 > 2.5); terpisah dari kaki LS (z 6.55) 1.55 m; tidak melintasi balok kepala kaki (balok hanya di z = ±7) ✓ |
| 2 | landing | y = 3.51, 7.03, 10.54, 14.06, **17.57**, 21.09, **24.60**; landing ganjil di ujung x-rendah (x 2.8…3.7) | |
| 3 | catwalk kabin | dari landing 5 (y 17.57) sepanjang −z, x 2.8…3.7 (0.9), z +3.0 → −7.8 (10.8 m), handrail 1.05 dua sisi | headroom ke balok kepala kaki WS 20.4: 2.83 ≥ 2.0 ✓; ke girder 21.6: 4.03 ✓; di atas hopper 5.57 ✓ |
| 4 | **pintu kabin** | kabin x 2.6…5.0, z −10.2…−7.8, lantai 17.57, tinggi 3.0; pintu di dinding landside (z −7.8), x 2.8…3.7, tinggi `HUMAN.DOOR` 2.0 | catwalk berakhir tepat di pintu ✓; mata operator y = 17.57 + 0.85 H ≈ 19.06 |
| 5 | walkway girder | landing 7 (y 24.6) → walkway sisi +x girder x 2.5…3.4, z −7.4…+17, handrail 1.05 | |
| 6 | **pintu rumah mesin** | dinding waterside rumah (z 6.0), x 2.55…3.45, tinggi 2.0 | ✓ |
| 7 | catwalk boom | tangga vertikal di muka ujung girder (x 3.0, z −7.2) dari 24.6 turun ke 21.6: 10 anak tangga @ `HUMAN.RUNG` 0.3, bersangkar; catwalk boom x 2.5…3.4 dek o = −3.2 sepanjang boom `[AGD-foto]` | akses hanya saat θ = 0 (gerbang interlock) |
| 8 | apex | tangga vertikal bersangkar di kaki belakang apex 24.6 → 36.0 (38 anak tangga @ 0.3, rest platform tiap ≤ 9 m) ke platform puli apex | sangkar mengikuti kaki miring dengan `halfW(y)`/offset (Aturan 3) |

**Anchor (`THREE.Object3D`, dikembalikan di `anchors`):**
- `cabEye` (3.8, 19.06, −9.6) melihat ke −z/−y — kamera operator.
- `cctvTrolley` (anak trolley, lokal (0, −1.2, 0), arah −y) — kamera kerja grab.
- `grabHook` (anak `grabRig`, titik ikat tali) + `grabState` (lampu indikator di kepala grab: *closed / open / landed*).
- `hopperDrop` (0, 12.0, −3.1) — target buka grab; `feed` (0, 2.8, −3.1) — outlet chute ke konveyor quay.
- `boomTip` (anak `boom`) — lampu aviasi/ujung.
- `wheelContact[16]` (y = 0, di bawah tiap roda) dan `stormPinSocket[4]` (y = 0, di quay) + `railClampJaw[4]`.
- `cabDoor` (3.25, 17.57, −7.8), `houseDoor` (3.0, 24.6, 6.0), `stairFoot` (8.75, 0, 3.45) — untuk QA walkthrough.

---

## Rencana entri `port-bench`

File: `sims/port/apps/1-build/port-bench/catalog/cranes.js` (keluarga crane quay).

```js
{
  id: 'grab-ship-unloader',
  cat: 'Quay & Gantry Cranes',
  name: 'Grab Ship Unloader (Konecranes AGD class 1)',
  scaleClass: 'real',
  tags: ['grab', 'unloader', 'bulk', 'rope trolley', 'agd', 'gantry'],
  cam: {y: 24, d: 125},
  build: () => I.buildToyGrabShipUnloader(),
  animate: (gsu, t) => { /* siklus 48 s, lihat tabel */ },
}
```

Siklus dummy rentang penuh (periode 48 s, `u = t % 48`), mematuhi I1–I7:

| u (s) | Gerak | Rentang yang disapu |
|---|---|---|
| 0–3 | grab buka di atas hopper (`z_t` −3.1, head 19.2) | open 0 → 1 |
| 3–8 | trolley ke outreach penuh | `z_t` −3.1 → **−39.0** |
| 8–12 | turun ke tank top | head 19.2 → **−9.88** |
| 12–14 | tutup grab | open 1 → **0** |
| 14–18 | hoist | head −9.88 → **19.2** |
| 18–22 | trolley kembali | −39.0 → −3.1 |
| 22–24 | buka di atas hopper (I7) | 0 → 1 → 0.3 |
| 24–26 | trolley ke parkir angkat | −3.1 → **−5.6** |
| 26–32 | angkat boom (forestay melipat, winch F bayar) | θ 0 → **85°** |
| 32–33 | rail clamp lepas | clamp 1 → 0 |
| 33–39 | gantry travel ±6 m (roda berputar, `roll`) | x 0 → +6 → −6 → 0 |
| 39–40 | rail clamp pasang | 0 → 1 |
| 40–42 | storm pin masuk (urutan badai I5) | pin 0 → **1** |
| 42–43 | storm pin keluar | 1 → 0 |
| 43–47 | turunkan boom (forestay terkunci lurus di 0°) | 85° → **0** |
| 47–48 | trolley ke hopper | −5.6 → −3.1 |

Lot bench: objek tunggal; `R_max` = 43.6 (−z) / 17.0 (+z), x ±15.4 dengan travel; figur `buildToyPerson` diletakkan bench di `box.max.x + 2.2` (otomatis). Saran stills QA: `u` = 2, 10, 16, 30 (stowed), 41 (pin masuk).

---

## Entri `sims/port/scale/reference.json`

Bbox diukur dari `build()` pose default (boom 0°, trolley di hopper, grab di 19.2):

```json
"grab-ship-unloader": {
  "real": {"L": 18.8, "H": 40.0, "W": 60.6},
  "group": "real",
  "confidence": "low",
  "source": "Konecranes AGD class 1: outreach 32 (30-33), rail span 14 (11-20), backreach 10 (0-20) from secondary brochure summaries; L = gantry bogie length, H = apex light pole, both estimated (no AGD GA drawing); W = boom tip -43.6 to backreach end +17.0"
}
```

Catatan: `H` dan `L` adalah estimasi (tiang lampu apex & panjang bogie), sehingga `confidence: low`.

---

## Gate 2 — ceklis

| Butir | Status | Alasan |
|---|---|---|
| Konstanta dimensi utama terangkum di objek spesifikasi terpusat (`GSU_SPEC` di `grab-unloader/spec.js`) | **LULUS** | tabel 1.4 lengkap dengan label sumber per angka |
| Pohon grup statis vs animasi, pivot lokal/dunia | **LULUS** | Pilar 3; trolley & forestay sengaja bukan anak `boom` |
| Rasio silinder & overlap | **LULUS** | satu-satunya silinder (storm pin) 1.632 / 0.30 m; gerak utama tali |
| Overlap teleskopik | **LULUS** (n/a + storm pin 0.60 m) | tidak ada teleskopik |
| Jalur tali kontinu & titik singgung puli | **LULUS** | 4.3; level singgung disamakan persis, ΔL travel = 0 |
| Linkage 2-titik | **LULUS** | forestay 4.2 (lengan momen ≥ 8.28), 4-bar grab dari builder asal |
| Konflik matematis | **LULUS setelah 4 perbaikan** | pin 24.3→24.8; stow 80°→85°; parkir angkat −3.1→−5.6; balok kepala kaki WS dipecah; (+ barrel storm pin 0.85→0.90) |
| Human walkthrough `y = 0` → pintu kabin & rumah mesin | **LULUS** | Pilar 5, rise 0.1757, headroom ≥ 2.83 |
| JSDoc memuat `@scale`, `@reference`, dimensi, origin & arah, kontrak `{group, ...}` | **LULUS (draf di spec)** | ditulis di Tahap 3; wajib memuat label `[EST]/[GEN]` + 4 kalimat penanda dari ref.md Gate 1 (a)–(d) |
| Ketergantungan Gate 1 | **BERSYARAT** | Gate 1 belum lulus penuh; semua celah dijadikan `[EST]` eksplisit, tidak ada yang memblokir hitungan |

**Kesimpulan Gate 2: LULUS bersyarat** — blueprint konsisten secara matematis dan siap Tahap 3, dengan catatan bahwa sudut stowed, tinggi apex, reeving, posisi kabin, dan pasang surut adalah estimasi.

---

## Pertanyaan terbuka untuk orkestrator (bisa dikembalikan ke Tahap 1, tidak memblokir Tahap 3)

1. **Sudut boom stowed AGD** (dipakai 85° `[EST]`) dan **tinggi apex** (36 m + tiang 40 m `[EST]`): adakah foto AGD posisi parkir / tampak samping murni?
2. **Diagram reeving AGD**: apakah benar 2 tali lewat ujung boom + 2 tali langsung (interpretasi spec ini)? Jumlah tali hoist vs close per grup?
3. **Posisi kabin operator AGD**: tetap di portal (spec ini) atau ikut trolley seperti STS?
4. **Posisi hopper**: di dalam portal dekat kaki waterside (spec ini, z −6.1…−0.1) atau menjorok di luar rel waterside?
5. **Lokasi**: rentang pasang surut dan draft ballast kapal sasaran (dipakai +1.5 / −1.0 m, ballast 6.0 m) — menentukan `headMax` dan `liftBelow`.
6. **Warna**: tetap merah oksida diredam (`#8e4a3f`) mengikuti Bristol, atau abu terang seperti STS di peta?
7. **Repo**: label "38 m³" pada `buildClamshellAttachment` vs volume geometri ≈ 10.5 m³ — perbaiki labelnya (Tahap 5 objek MHC) atau biarkan?
