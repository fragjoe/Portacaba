# spec.md: truk gandum curah, Scania P 410 B8x4HZ + bak tipping Hyva FE169-4 + terpal Hyva slideKAP (Tahap 2)

Masukan: `ref.md` (Gate 1 belum lulus penuh), `log.md` (keputusan user 2026-12-06). Semua hitungan dikerjakan dengan `node` (skrip di scratchpad `calc/k1.js` s/d `k6.js`); hasilnya dicantumkan di bawah.

## 0. Legenda status angka
- `[P]` pabrikan terbaca (Scania/Hyva). `[S]` sibling Scania G440 XT 8x4. `[D]` dealer/agregator. `[B]` pabrikan bodi lain (analog). `[U]` keputusan user (mengikat).
- `[T]` **turunan** (rasio/aritmetika/geometri di spec ini). Bukan angka pabrikan; user menerimanya sebagai titik awal. Setiap `[T]` masuk JSDoc sebagai turunan dan model masuk `scale/reference.json` dengan `confidence: low`.
- Koordinat: `u` = meter ke belakang dari as 1 (alat bantu hitung). Dunia `x = 2.875 - u` (origin = titik tengah as 1 dan as 4, di tanah, di sumbu tengah). `y` naik, `+x` depan, `+z` kanan.

### Konvensi jarak as (wajib dibaca)
- **Wheelbase 4.300 m `[U]/[P]` diukur dari as 1 ke as 3 (as belakang berpenggerak pertama).** Alasan: dokumen yang sama (spec presales Scania DE) mengukur `Rahmenueberhang 2470` dari as belakang berpenggerak pertama, jadi dua angka itu memakai titik acuan as 3 yang sama. Konvensi alternatif (as 1 ke tengah bogie, pola G440 `[S]`) memberi as2-as3 1.585 m dan menggeser semua bagian belakang 0.725 m ke depan; ditolak tetapi dicatat (pertanyaan terbuka 2).
- as1-as2 = 1.990 `[S]` (G440); as3-as4 (bogie) = 1.450 `[S]` (G440). as2-as3 = 4.300 - 1.990 = **2.310** `[T]`.
- Tengah bogie (pusat belok Ackermann): u = 4.300 + 0.725 = 5.025 `[T]`.

---

## Pilar 1: domain, skala, origin, amplop sapuan

### 1.1 Berkas dan barrel
- Domain: `sims/port/models/vehicles/` (bergerak di darat, AGENTS.md §3).
- Builder: `buildToyGrainTipper(options = {})`.
- Perkiraan ukuran: kabin ~120 baris, sasis+roda ~90, bak+tailgate ~80, terpal ~70, silinder ~50, API+interlock ~60, PAL/SPEC/JSDoc ~50 = **~520 baris > 450**. Jadi pecah semantik sejak awal:
  - `sims/port/models/vehicles/grain-tipper/index.js`: `GRAIN_TIPPER_SPEC`, `PAL`, `buildToyGrainTipper` (perakitan grup, kinematika, interlock, API).
  - `sims/port/models/vehicles/grain-tipper/parts.js`: isi `tpl` statis (kabin CP14, sasis+subframe+tangki+fender+tangga, bak, tailgate, busur dan panel terpal, tabung silinder).
  - Barrel `sims/port/models/vehicles.js`: tambah `export * from './vehicles/grain-tipper/index.js';` (satu baris; `parts.js` tidak diekspor). Komentar kepala barrel itu masih menyebut "toy metres / 16.0 box" (usang); jangan disalin, boleh diperbaiki saat menyentuh berkas.
- Jangan sentuh `buildToyDumpTruck` (Pier A, baseline skala).

### 1.2 Skala dan JSDoc
- `@scale real` (k = 1, 1 unit = 1 m). Tidak ada `pick(real, legacy)`: truk ini tidak dipakai film family. Satu-satunya nilai legacy yang bisa ikut masuk lewat `HUMAN` (getter); itu sudah benar dengan sendirinya.
- `@reference Scania P 410 B8x4HZ (CP14, presales DE: WB 4300, Rahmenueberhang 2470, sasis 9892 kg); Hyva FE A169-4-04320; Hyva slideKAP; layout as G440 XT 8x4 SpecSheet_Heavy_Tipper (sibling)`.

### 1.3 Dimensi utama (`GRAIN_TIPPER_SPEC`)

| Besaran | Nilai | Status | Catatan |
|---|---|---|---|
| x as1 / as2 / as3 / as4 | 2.875 / 0.885 / -1.425 / -2.875 | [U]+[S]+[T] | u = 0 / 1.99 / 4.30 / 5.75 |
| Wheelbase (as1-as3) | 4.300 | [U]/[P] | konvensi di §0 |
| Overhang depan (as1 ke muka bumper) | 1.570 → x bumper 4.445 | [S] | G440 XT; bumper protrusion 150 mm [P] sudah termasuk |
| Ujung rangka (as3 + 2.470) | u 6.770 → x -3.895 | [P] | Rahmenueberhang |
| Ban 315/80 R22.5 | D 1.0755, r 0.5378, lebar 0.315 | [P]/[T] | D = 2·0.80·315 + 22.5·25.4 mm |
| Track depan | 2.050 (pusat roda z ±1.025) | [T] | luar ban ±1.1825 |
| Track belakang (tengah ganda) | 1.830 (z ±0.915), jarak ganda 0.350 | [T] | ban di z ±0.740 / ±1.090; luar ±1.2475 (lebar 2.495) |
| Rangka F958 | rel z pusat ±0.385, tinggi web 0.310, y 0.840–1.150 | [T] | high chassis [P]; angka tinggi [T] |
| Subframe | y 1.150–1.310, u 1.50–6.80 | [T] | |
| Kabin CP14 | muka u -1.30 (x 4.175), dinding belakang u 0.55 (x 2.325), lebar 2.30, lantai y 1.44, atap y 3.00 | [T] | atap low roof 2.920 [P] tanpa bidang acuan; 3.00 dipakai |
| Spion | z ±1.45 (bentang 2.90), y 2.30–2.85, x ≈ 3.95 | [T] | |
| Bak: lebar luar / dalam | 2.55 / 2.43 (dinding 0.06) | [D] | listing bekas |
| Bak: tinggi dinding dalam | 1.60 (lantai y 1.45 → atas dinding y 3.05) | [D] | |
| Bak: panjang dalam atas | 5.63 (muka atas luar u 1.17 → x 1.705; belakang luar u 6.98 → x -4.105) | [D] | |
| Headboard miring | β = 20° (atas condong ke depan); kaki luar u 1.803 → x 1.072 | [T] | wajib agar silinder FE muat (Pilar 4) |
| Lantai bak luar | 5.177 (dalam ≈ 5.00) | [T] | |
| Volume bak (rata) | (5.63 + 5.00)/2 · 2.43 · 1.60 ≈ **20.7 m³** | [T] | cocok dengan 20 m³ [D cardekho] |
| Bawah balok bak / lantai atas | y 1.31 / 1.45 | [T] | [T] ref.md 1.45 |
| Poros tipper (engsel bak) | u 6.80 → **x -3.925, y 1.27**, z 0 (dua bracket z ±0.385) | [T] | 0.03 di belakang ujung rangka |
| Tailgate | engsel atas u 7.03 → x -4.155, y 3.08; panel u 6.99–7.07, tinggi 1.72 (bawah y 1.36) | [T]+[B] | engsel atas, ayun gravitasi (analog Meiller) |
| slideKAP | rel atas dinding y 3.05–3.11; tinggi busur **0.40** (puncak y 3.51); 6 busur | [P] opsi 300/400/500/600; pilihan 400 [T] | |
| Silinder Hyva FE A169-4 | stroke 4.320, 4 tingkat × 1.080 | [P] | |
| Silinder: pin-ke-pin tertutup C | **1.720** | [T] | dari panjang tabung 1.50 (Pilar 4) |
| Silinder: tumpu bawah B (sasis) | x 1.245, y 1.13, z 0 | [T] | dihitung |
| Silinder: tumpu atas T (bak) | dunia stowed x 1.905, y 2.72; lokal-bak (5.830, 1.450) | [T] | dihitung |
| Sudut tipping maks | 49° | [S] | |
| Panjang total stowed | 8.64 (x -4.195 … 4.445) | [T] | dealer 9.10 [D] (WB 4.35), k = 0.95 |
| Tinggi total stowed | 3.51 (puncak busur terpal) | [T] | dealer 3.40–3.60 [D] |
| Lebar | 2.55 badan [D]; 2.90 dengan spion [T] | | |

### 1.4 Amplop sapuan (dihitung, `calc/k6.js`)
Rotasi bak terhadap poros (x -3.925, y 1.27) dengan `bed.rotation.z = +θ`. Dalam koordinat u (du ke belakang dari poros): du' = du·cosθ + dy·sinθ, dy' = -du·sinθ + dy·cosθ.

| Titik | 0° (x, y) | 25° | 49° |
|---|---|---|---|
| Muka atas bak | (1.705, 3.05) | (0.425, 5.263) | (-1.575, 6.687) |
| Puncak tumpukan terpal terbuka (depan) | (1.625, 3.51) | (0.158, 5.646) | **(-1.974, 6.928)** = y maks |
| Kaki headboard | (1.072, 1.31) | (0.587, 3.418) | (-0.677, 5.067) |
| Ambang bawah belakang | (-4.105, 1.31) | (-4.105, 1.23) | (-4.073, **1.16**) |
| Bibir lantai belakang (titik curah) | (-4.005, 1.45) | (-4.074, 1.399) | (-4.113, 1.328) |
| Engsel tailgate | (-4.155, 3.08) | (-4.898, 2.813) | (-5.442, 2.284) |
| Bawah tailgate, tegak (gravitasi) | (-4.155, 1.36) | (-4.898, 1.093) | (-5.442, **0.564**) |
| Bawah tailgate, tegak + 25° dorongan curah | (-4.882, 1.521) | (-5.625, 1.254) | **(-6.169, 0.725)**; muka luar -6.209 |

Ringkasan:
- **Stowed:** x -4.195 … 4.445, y 0 … 3.51, z ±1.45 (spion).
- **Tipping 49°:** x **-6.21** … 4.445, y 0 … **6.93**, z ±1.45. Pertumbuhan belakang **2.02 m**, pertumbuhan tinggi **3.42 m**. Depan tidak bergerak.
- `R_tail` (putar) = 0: tidak ada struktur slewing. Ganti dengan "tonjolan belakang saat tipping" = 2.02 m.
- `R_max_outreach` (titik terjauh dari origin) = 6.21 m ke belakang pada 49°.
- `R_sweep` belok (Ackermann, as1 tengah 32°, lihat §4.5): radius kerb ban luar 10.51 m (cocok 10.46 [D]), radius dinding pojok bumper luar **11.41 m**, radius pojok belakang luar 9.52 m, radius ban belakang dalam 6.79 m.
- Lebar stowed = lebar deployed = 2.55 badan / 2.90 spion (tipping tidak melebar).
- Clearance tanah saat 49°: bawah tailgate 0.564 m, ambang belakang 1.16 m: lulus (> 0).
- Bench, mode lot: jarak antar-kotak 14 m (`main.js` baris 256) > pertumbuhan belakang 2.02 m + tetangga statis: lulus. Mode single: figur skala di `box.max.x + 2.2` (sisi depan, tidak tersapu). Map (Pier A transit shed) belum dalam lingkup; saat dipasang, sisakan ≥ 2.1 m di belakang dan ≥ 7.0 m ruang atas (clear height) di titik curah.

---

## Pilar 2: PAL dan Rule of Area

```js
// PORT dari core/style.js. CATATAN: PORT.signal.yellow dan PORT.structure.steelMid TIDAK ADA
// (bulk-vehicles.js memakainya, hasilnya undefined); jangan disalin.
const PAL = {
  body: PORT.structure.steel,      // structure: sisi bak, headboard, tailgate (permukaan terbesar, ~45 % tampak samping)
  bodyInner: '#4a525c',            // structure: dalam bak (aus), sedikit lebih gelap dari body
  tarp: '#3b4046',                 // structure: PVC slideKAP 680 g/m2, abu gelap rendah saturasi (atap, area besar)
  bow: PORT.structure.wire,        // structure: busur dan rel aluminium
  chassis: PORT.structure.steelDark, // structure: rangka "Sub Grey" [P], subframe, bracket engsel
  trim: '#2a2d31',                 // structure: grille XT charcoal [P], bumper, rangka tangga, fender
  cab: '#e9eaec',                  // livery: kabin putih (~10 % tampak samping, saturasi ~0)
  accent: '#2f5d8a',               // livery (aksen unik FREE): garis tipis kabin
  tyre: PORT.ground.rubber,        // ground: karet
  rim: '#aeb4bd',                  // structure: pelek baja (kecil)
  cylBarrel: '#2b2f35',            // structure: tabung Hyva hitam
  cylRod: '#c3c8cf',               // structure: tingkat krom (metal 0.5, rough 0.35 sesuai toyMat doc baja)
  grain: '#c9a96a',                // cargo: gandum (hanya terlihat saat terpal terbuka)
  tail: PORT.signal.beacon,        // signal: lampu belakang (emissive saat jalan)
  amber: PORT.signal.work,         // signal: beacon atap, marker sisi, lampu "body up"
  chevron: PORT.signal.cope,       // signal: strip underrun belakang (kecil)
};
```
- Material: `toyMat(c, {rough >= 0.5})` untuk cat; baja `metal <= 0.5`; kaca `M.glass` (gelap buram); lampu `emissive`.
- Rule of Area: permukaan besar (bak, terpal, sasis) di baris Structure (abu rendah saturasi). Putih kabin bersaturasi nol (livery, area sedang). Saturasi tinggi hanya pada lampu, beacon, chevron, garis aksen (< 2 % area). Tidak ada kunci `TOY` area besar.

---

## Pilar 3: pohon Group, pivot lokal/dunia, cache key

### 3.1 Opsi dan cache key
Opsi: `{cab = PAL.cab, accent = PAL.accent, body = PAL.body, tarp = PAL.tarp, bowHeight = 0.40, drive = 'rhd', cargo = true}`.
- `bowHeight` divalidasi ke {0.30, 0.40, 0.50, 0.60} (opsi slideKAP [P]).
- `drive`: `'rhd'` default (lalu lintas kiri Indonesia, kemudi di +z) atau `'lhd'`. Mengubah geometri dasbor dan posisi anchor mata.

| tpl key | Isi | Parent |
|---|---|---|
| `port-grain-tipper-chassis|${drive}|${cab}|${accent}` | rangka, subframe, bracket B dan engsel, kabin CP14 (kaca, grille, visor, roof rail, spion, beacon), bumper + tangga + pegangan, fender as1/as2 + mudguard belakang, tangki BBM kanan, baterai+SCR kiri, lampu belakang, underrun | root |
| `port-grain-tipper-wheel|single` / `|dual` | ban + pelek (makeWheel tidak dipakai bila tak cocok warna; geometri r 0.5378, w 0.315) | grup roda |
| `port-grain-tipper-bed|${body}|${bowHeight}|${cargo}` | dinding, headboard miring, lantai, balok bawah, bracket engsel bak, bracket T, rel slideKAP, kait kunci tailgate, isi gandum | `bed` |
| `port-grain-tipper-tailgate|${body}` | panel + rangka + engsel | `tailgate` |
| `port-grain-tipper-bow|${bowHeight}|${tarp}` | satu busur + sepatu slider | tiap `bow[i]` |
| `port-grain-tipper-tarp-panel|${bowHeight}|${tarp}` | panel kain busur panjang 1 m (diskalakan x) | tiap `panel[i]` |
| `port-grain-tipper-rollcover|${bowHeight}|${tarp}` | rol pegas + kain penutup belakang (tinggi 1 m, diskalakan y) | `rollCover` |
| `port-grain-tipper-cyl|${i}` (i = 0..4) | tabung i (barrel dan 4 tingkat, panjang tetap 1.50, tanpa skala) + mata | `cylinder` |

Semua opsi yang mengubah geometri atau warna ada di key. `bowHeight` di key bed (rel/ujung busur depan), bow, panel, roll cover.

### 3.2 Pohon grup dan pivot

| Grup | Statis/animasi | Parent | Pivot lokal (thd parent) | Pivot dunia stowed | Gerak |
|---|---|---|---|---|---|
| `group` (root) | - | - | (0,0,0) | (0,0,0) | - |
| tpl chassis | statis | root | (0,0,0) | (0,0,0) | - |
| `steer[as1 L/R]` | animasi | root | (2.875, 0.5378, ∓1.025) | sama | `rotation.y` Ackermann |
| `steer[as2 L/R]` | animasi | root | (0.885, 0.5378, ∓1.025) | sama | `rotation.y` Ackermann |
| `wheel[as1/as2]` | animasi | steer | (0,0,0) | = steer | `rotation.z = -dist/0.5378` |
| `wheel[as3/as4 L/R]` (ganda) | animasi | root | (-1.425 / -2.875, 0.5378, ∓0.915); ban di z lokal ±0.175 | sama | `rotation.z` |
| `bed` | animasi | root | (-3.925, 1.27, 0) | (-3.925, 1.27, 0) | `rotation.z = +θ` (0 → 49°) |
| `tailgate` | animasi | bed | (-0.230, 1.810, 0) | (-4.155, 3.08, 0) | `rotation.z = -(gravity + flow)` |
| `bow[i]`, i = 0..5 | animasi | bed | x lokal tertutup `5.54 - i·1.124` (u 1.26 + i·1.124; i = 5 → u 6.88, lokal -0.08), y 1.84 | x dunia 1.615 … -4.005 | x lokal → `5.54 - i·0.12` saat terbuka (tumpuk 0.60 m di depan); bow 0 tetap |
| `panel[i]`, i = 0..4 | animasi | bed | di antara bow i dan i+1, `scale.x = gap` | - | ikut bow |
| `rollCover` | animasi | bow[5] | (0, 0.40 + 0.04, 0) (rol di puncak busur) | (-4.005, 3.55) | `scale.y` kain 1 → 0 (digulung) |
| `cylinder` | animasi (linkage 2 titik) | **root** (bukan bed) | (1.245, 1.13, 0) = B | sama | quaternion dari B → T dunia tiap frame |
| `cyl stage[0..4]` | animasi | cylinder | sepanjang y lokal: barrel 0.12–1.62; tingkat k alas `0.12 + Σ_{j≤k} e_j` | - | translasi y saja |
| anchor `eye` | Object3D | root | (3.425, 2.67, +0.55) rhd / z -0.55 lhd | sama | - |
| anchor `workCam` | Object3D | root | (2.30, 3.05, 0) menghadap -x | sama | - |
| anchor `loadTop` | Object3D | bed | (2.735, 1.78, 0) (pusat bukaan atas bak) | (-1.19, 3.05, 0) | ikut bak |
| anchor `discharge` | Object3D | bed | (-0.08, 0.18, 0) (bibir lantai belakang) | (-4.005, 1.45, 0) | ikut bak; 49° → (-4.113, 1.328) |
| anchor `contacts[8]` | Object3D | root | (x_as, 0, ±1.025 depan / ±0.915 belakang) | sama | tidak berputar dengan roda |
| anchor `tLocal` | Object3D | bed | (5.830, 1.450, 0) | (1.905, 2.72, 0) | sumber T untuk linkage |

Cek `pos_lokal = pos_dunia - pos_parent`: tailgate (-4.155+3.925, 3.08-1.27) = (-0.230, 1.810); T (1.905+3.925, 2.72-1.27) = (5.830, 1.450); loadTop (-1.19+3.925, 3.05-1.27) = (2.735, 1.78); discharge (-4.005+3.925, 1.45-1.27) = (-0.08, 0.18); bow i: x_dunia 1.615 - i·1.124 → lokal 5.54 - i·1.124 (bow 5 = -0.08 = u 6.88).

Bed-lokal penting lain: headboard atas luar (5.63, 1.78), kaki luar (4.997, 0.04); lantai atas y 0.18; dinding atas 1.78; rel atas 1.84; puncak busur 2.24 (bowHeight 0.40).

---

## Pilar 4: invarian kinematika (dihitung)

### 4.1 Silinder Hyva FE169-4 dan cara menerapkan invarian pada silinder bertingkat
Rumus Pilar 4 `L_max/L_min <= 1.8` berlaku untuk **satu pasangan tabung-batang**. Silinder 4 tingkat secara keseluruhan pasti melampaui 1.8 (keseluruhan: L49/L0 = 6.009/1.722 = **3.49**; nominal 6.04/1.72 = 3.51); itu sifat teleskopik, bukan cacat. Maka invarian diterapkan **per sambungan tingkat** (barrel→tingkat 1, 1→2, 2→3, 3→4), masing-masing diperlakukan sebagai satu silinder:
- Panjang tabung tiap tingkat ℓ = **1.50** `[T]`, langkah per tingkat e = 4.320/4 = **1.080** `[P]/[T]`.
- Per tingkat: L_min = ℓ = 1.50, L_max = ℓ + e = 2.58, **rasio 1.72 ≤ 1.80: lulus**.
- Overlap per tingkat (rumus Pilar 4): ℓ_luar + ℓ_dalam - L_max = 1.50 + 1.50 - 2.58 = **0.42 ≥ 0.25: lulus**.
- Aturan Emas 4 (tertanam saat terjulur penuh): ℓ ≥ e + 0.30 → 1.50 ≥ 1.38: **lulus** (tertanam 0.42 ≥ 0.30).
- ℓ minimum yang lolos AE4 = 1.38; dipilih 1.50 untuk margin (hasil `calc/k2.js`: ℓ yang lebih panjang juga sedikit mengurangi kemiringan silinder).
- Pin-ke-pin tertutup C = mata dasar 0.12 + ℓ 1.50 + mata atas 0.10 = **1.72** `[T]` (Hyva tidak mempublikasikan; ref.md menebak 1.33, yang memberi overlap 0 di ujung langkah dan melanggar AE4, jadi ditolak). L_max nominal = 1.72 + 4.32 = 6.04.
- Diameter tingkat (penamaan Hyva: 169 = tingkat terbesar) `[T]`: barrel OD 0.200, tingkat 1–4 OD 0.169 / 0.149 / 0.129 / 0.109.
- Urutan julur: tingkat terbesar dulu (single acting, luas terbesar bergerak dulu): `e_k = clamp(ΔL - (k-1)·1.08, 0, 1.08)`.
- Di kode: `ramStrokeCheck('grain-tipper stage', {Lmin: 1.50, Lmax: 2.58, barrel: 1.50, rod: 1.50})` (per tingkat, sekali). **Jangan** memanggilnya dengan panjang keseluruhan (akan memberi peringatan palsu).

### 4.2 Titik tumpu (disesuaikan; stroke tetap 4.32)
Percobaan pertama (silinder tegak, T di headboard tegak u 0.97): L49 = 6.345 > 6.04 (ΔL 4.73 > stroke 4.32): **gagal** (`calc/k1.js`). Batas segitiga: ΔL ≥ tali-busur T(0°)→T(49°) - 2C, jadi ΔL hanya turun bila B berada "di depan" arah gerak T, yaitu silinder **condong ke depan** saat tertutup. Itu yang dilakukan Hyva dengan headboard miring ("headboard miring" pada FE A169-4 [P]). Pencarian grid (`calc/k4.js`, `k5.js`) atas β headboard, standoff bracket T, tinggi T dan B dengan syarat L0 = C, cadangan stroke 0.03–0.20 m di 49°, dan jarak bebas silinder–headboard maksimum:

| β headboard | jarak bebas min silinder–headboard |
|---|---|
| 10°–17° | negatif (tembus) |
| 18° | 0.007 |
| 19° | 0.031 |
| **20°** | **0.061 (dipilih, ≥ 0.05)** |
| 22° | 0.117 (lantai bak makin pendek) |

Dipilih: β = 20°, standoff normal bracket T 0.30, **B = (x 1.245, y 1.13)** (bracket depan subframe, 0.18 di depan kaki headboard, di antara rel), **T0 = (x 1.905, y 2.72)** (lokal-bak 5.830, 1.450).

Sapuan (`calc/k6.js`):

| θ | L (m) | ΔL | julur tingkat 1/2/3/4 | cadangan stroke | condong silinder dari tegak | bebas ke headboard | bebas ke kabin | T dunia (x, y) |
|---|---|---|---|---|---|---|---|---|
| 0° | 1.722 | 0 | 0/0/0/0 | 4.318 | 22.5° ke depan | 0.129 | 0.320 | (1.905, 2.720) |
| 3° | 1.979 | 0.257 | 0.26/0/0/0 | 4.061 | 16.9° depan | 0.201 | 0.404 | (1.821, 3.023) |
| 10° | 2.600 | 0.879 | 0.88/0/0/0 | 3.440 | 7.1° depan | 0.214 | 0.742 | (1.565, 3.710) |
| 20° | 3.502 | 1.780 | 1.08/0.70/0/0 | 2.538 | 3.1° belakang | 0.214 | 0.982 | (1.057, 4.627) |
| 25° | 3.950 | 2.228 | 1.08/1.08/0.07/0 | 2.090 | 7.3° belakang | 0.211 | 0.982 | (0.746, 5.048) |
| 30° | 4.393 | 2.671 | 1.08/1.08/0.51/0 | 1.647 | 11.1° belakang | 0.206 | 0.982 | (0.399, 5.441) |
| 40° | 5.259 | 3.538 | 1.08/1.08/1.08/0.30 | 0.781 | 18.1° belakang | 0.148 | 0.982 | (-0.391, 6.128) |
| 49° | **6.009** | **4.287** | 1.08/1.08/1.08/1.05 | **0.031** | 24.0° belakang | **0.058** | 0.982 | (-1.195, 6.621) |

- L_min = 1.722 (≥ C 1.72; sisa 2 mm, tidak tertekan di bawah tertutup): lulus.
- L_max = 6.009 ≤ 6.04: lulus, cadangan 31 mm. Sudut 49° dibatasi katup/kabel batas tipping sebelum ujung langkah (praktik umum; [T], bukan dari dokumen Hyva).
- Jarak bebas = jarak sumbu ke garis muka headboard dikurangi jari-jari barrel 0.10 (0.25 m teratas dekat mata T dikecualikan karena itu bracket). Minimum 0.058 m di 49°: lulus tipis; **wajib dicek close-up di Tahap 4** (kamera 2).
- Bebas ke dinding belakang kabin (u 0.55, y 1.2–3.0) ≥ 0.32: lulus.

### 4.3 Bak, ambang, dan sasis
- Poros di belakang ban as4 (ban as4 belakang u 6.29 < poros 6.80): semua titik bak di depan poros naik saat tipping; tidak ada tabrakan dengan ban/mudguard (mudguard atas y ≤ 1.25 < balok bak 1.31, sisa 0.06 stowed).
- Ambang belakang turun ke y 1.16 pada 49° di x -4.07: semua komponen sasis di belakang poros (x < -3.925; lampu, underrun) wajib atas **y ≤ 0.95** (sisa 0.21). Underrun y 0.45–0.60.
- Lintasan bawah tailgate 0°→49°: y 1.36 → 0.56, x -4.16 → -6.21, tidak pernah menyentuh underrun (sisa ≥ 0.49 di 0°–25°) atau tanah (0.564).

### 4.4 Tailgate (engsel tunggal, child of bed)
- Engsel tunggal (pivot di bed) bukan linkage 2 titik; boleh child statis bak.
- `gravity = θ · smoothstep(3°, 6°, θ)`; `flow = 25° · smoothstep(20°, 40°, θ)`; `tailgate.rotation.z = -(gravity + flow)` saat terkunci dilepas; `0` saat θ < 3° (terkunci, kait di ambang bawah).
- Relatif terhadap bak maksimum 49° + 25° = 74°.

### 4.5 Kemudi as 1-2 (Ackermann, `calc/k6.js`)
- Pusat belok pada garis tengah bogie (u 5.025). Jarak ke pusat bogie: as1 a1 = 5.025, as2 a2 = 3.035.
- Untuk sudut tengah as1 δ: `Zc = -a1 / tan δ`; tiap roda `δw = atan2(a_i, z_w - Zc)` (δ > 0 = belok kiri, `rotation.y` positif). Rasio tangen as2/as1 = 3.035/5.025 = **0.604**.
- δ maks tengah **32°** `[T]` (dipilih agar radius kerb 10.51 ≈ 10.46 [D]): as1 dalam 35.61° / luar 29.00°; as2 dalam 23.39° / luar 18.51°.
- Bebas ban as1 terhadap tangga dan fender pada 35.6°: ban luar sudut terluar menyapu x 2.875 ± (0.5378·cos + 0.1575·sin) → depan ban sampai x ≈ 3.40; anak tangga S2/S3 ada di x ≥ 3.725 (u ≤ -0.85, tapak sampai u -0.72 → x 3.595): sisa ≥ 0.19 m. Lulus (cek visual kamera 3).

### 4.6 slideKAP (rel geser, bukan teleskopik balok)
- Invarian pengganti AE4: sepatu slider (panjang 0.15) selalu di atas rel. Rel bed-lokal u 1.18–6.98. Bow 5 tertutup u 6.88: ujung belakang sepatu 6.955 ≤ 6.98 (sisa 0.025); terbuka u 1.86: di dalam rel. Bow 0 tetap di u 1.26: ujung depan sepatu 1.185 ≥ 1.18 (sisa 0.005; rel boleh dimulai u 1.17 agar sisa 0.015). Pitch tertutup (6.88 - 1.26)/5 = **1.124**, terbuka 0.12. Lulus.
- Urutan `setTarp(k)`: k 0–0.15 penutup belakang tergulung (`scale.y` 1 → 0); k 0.15–1 bow 1–5 bergeser ke tumpukan (pitch 0.12). Panel i `scale.x = gap_i`; saat gap ≤ 0.13 panel tampil sebagai lipatan pendek.
- Tali/rantai: penggerak slideKAP berada di dalam profil rel tertutup (motor depan, [P] "sliders"), jadi **tidak ada tali terbuka** untuk digambar; invarian singgung puli tidak berlaku. Satu-satunya "gulungan" yang tampak adalah rol pegas penutup belakang: kain keluar di titik singgung bawah rol (`rol.y - r`, r = 0.04; pertambahan jari-jari gulungan 900 g/m² ≈ 0.8 mm × 0.44 m / π → r 0.0414, diabaikan). Rol diputar `rotation.z = -panjangTergulung / 0.04` (AE8).

### 4.7 Linkage 2 titik
- Silinder (B di sasis, T di bak) = linkage 2 titik: grup `cylinder` di **root**; tiap frame `T = bed.localToWorld(tLocal)`, `d = T - B`, `cylinder.quaternion.setFromUnitVectors(UP, d.normalize())`, lalu posisi y tingkat dari ΔL = |d| - L0 (AE9). Tidak ada skala pada tabung (tabung panjang tetap 1.50).
- Tidak ada linkage 2 titik lain (tailgate engsel tunggal; terpal di rel bak).

---

## Pilar 5: rute manusia dan anchor

### 5.1 Rute utama (sisi pengemudi, +z untuk rhd)
`HUMAN.RISE` = 0.18. Kendaraan off-road high-chassis tidak bisa memenuhi rise 0.18 tanpa 8 anak tangga yang akan menabrak ban as1 saat belok. Dipakai **rise = 2 · HUMAN.RISE = 0.36** dan **lantai kabin = 8 · HUMAN.RISE = 1.44** `[T]` (target [T] ref.md ~1.40):

| Langkah | y | Posisi | Asal |
|---|---|---|---|
| Tanah | 0 | - | - |
| S1: step lipat di ujung bumper ("boarding step front, additional" [P], lipat [P]) | 0.36 = 2·RISE | u -1.40…-1.20 (x 4.075–4.275), z 1.00–1.30, tapak 0.20 × 0.30 | stowed: tapak tegak rata muka bumper; deployed: datar |
| S2: anak tangga kabin bawah | 0.72 = 4·RISE | u -0.95…-0.75 (x 3.625–3.825), z 1.05–1.25, tapak 0.20 | statis (ceruk sudut kabin) |
| S3: anak tangga kabin atas | 1.08 = 6·RISE | u -0.92…-0.72, z 1.08–1.25, tapak 0.20 | statis |
| Ambang pintu / lantai | 1.44 = 8·RISE | bukaan pintu u -0.975…-0.10 (lebar 0.5·H = 0.875) | |

- Pegangan (tiga titik kontak): batang tegak di tepi depan bukaan (u -1.00, y 1.10–2.50) dan di tepi belakang (u -0.10, y 1.50–2.40). Puncak ≥ lantai + `HUMAN.RAIL` = 2.49: lulus.
- Pintu: lantai 1.44 → atas bukaan 2.80 = 1.36 m. **Pengecualian**: kabin truk dimasuki lalu duduk; tinggi berdiri dalam 1.5 m [P]. `HUMAN.DOOR` (2.0) tidak berlaku.
- Mata duduk: lantai + 0.70·H = 1.225 → y **2.67** (tabel 0.85·H = 1.49 akan menembus atap dalam 2.94; pengecualian). Headroom 0.27.
- Rute sekunder (servis kaca depan): step lipat tengah bumper y 0.54 = 3·RISE, x 4.40; pegangan di bawah kaca depan. Catatan: user menyebut rute "step bumper lipat → boarding step → pintu"; di Scania step lipat tengah bumper melayani kaca depan, sedangkan rute pintu memakai boarding step tambahan di ujung bumper (S1, juga lipat). Spec memakai S1 sebagai "step bumper lipat" rute pintu.
- Bak: tidak ada akses manusia ke atas bak (slideKAP dioperasikan dari tanah dengan remote [P]); tidak perlu tangga bak.

**Baris JSDoc pengecualian (SHOULD):**
`// human: cab steps rise 2·HUMAN.RISE (0.36) to an 8·RISE (1.44) floor and the door is 1.36 m: an off-road truck cab is entered by climbing and sitting (Scania P inside height 1.5 m); seated eye at floor + 0.70 H.`

### 5.2 Anchor (`THREE.Object3D`, dikembalikan di `anchors`)
- `eye`: kamera operator, (3.425, 2.67, +0.55) rhd / (…, -0.55) lhd; menghadap +x.
- `workCam`: CCTV kerja di belakang atap kabin (2.30, 3.05, 0) menghadap -x ke bak.
- `loadTop` (child bed): pusat bukaan atas bak, titik snap corong/spout pemuat.
- `discharge` (child bed): bibir lantai belakang, titik curah.
- `contacts[8]`: kontak tanah ban, y = 0, as1–as4 kiri/kanan (belakang di tengah ban ganda).
- Lampu status (emissive, kecil, signal): `lamps.bodyUp` (amber, menyala saat θ > 0.5°), `lamps.beacon` (amber atap, menyala saat PTO aktif), `lamps.tailLock` (hijau kecil terkunci / amber terlepas di sudut belakang bawah).

---

## 6. Interlock (urutan dan status sumber)

| Interlock | Implementasi | Sumber |
|---|---|---|
| PTO hanya saat kopling dilepas | `setPTO(on)` hanya berhasil bila `clutchReleased && parked`; `setTip` diabaikan bila PTO mati | [P] TIPPER.pdf butir 50 (EG653P clutch dependent) |
| Terpal harus terbuka sebelum tipping | `setTip(k)` di-clamp ke 0 bila `tarp < 0.98`; `setTarp(k < 1)` diabaikan bila θ > 0 | **[T]** turunan, tidak ada dokumen Hyva/Scania terbaca; tulis `// interlock derived, not OEM` |
| Tailgate terbuka otomatis saat bak miring | terkunci θ < 3°, lepas dan ayun gravitasi sesudahnya; kunci kembali saat θ < 3° | [P] switch tailboard FPC6517 ada; sudut 3° **[B]** Meiller (analog) |
| Roda tidak menggelinding saat bak naik | `roll(d)` no-op bila θ > 0.5° atau PTO aktif | [P] speed limiter bodywork FPC3821 + BCI; aturan detail [T] |
| Kemudi as 1-2 | `setSteer(δ)`: as1 dan as2 Ackermann (§4.5); as3/as4 tetap | [P] dua as depan (VA 2 × 7.1 t, Federspeicher 2. VA); sudut [T] |
| Kabin tidak bergerak saat tipping | kabin statis di tpl; tilt servis tidak dimodelkan | [P] tilt mekanis (servis) |

API kembali: `{group, length: 8.64, width: 2.55, height: 3.51, wheelbase: 4.30, SPEC, anchors, lamps, roll(d), setSteer(δ), setPTO(on, {clutchReleased, parked}), setTarp(k), setTip(k), state()}` (`k` 0..1; `setTip` k → θ = 49°·k).

---

## 7. Rencana entri port-bench

Berkas `sims/port/apps/1-build/port-bench/catalog/trucks.js`, sesudah `dump-truck`:

```js
{
  id: 'grain-tipper',
  cat: 'Trucks & Trailers',
  name: 'Grain Tipper 8x4 (Scania P410 + Hyva slideKAP)',
  scaleClass: 'real',
  tags: ['grain', 'tipper', '8x4', 'scania', 'bulk', 'tarp'],
  cam: {y: 3, d: 26},
  build: () => V.buildToyGrainTipper(),
  animate: (tk, t) => { /* siklus 24 s di bawah */ },
}
```

Siklus dummy rentang penuh (periode 24 s, `p = t % 24`):

| p (s) | Aksi | Rentang |
|---|---|---|
| 0–4 | jalan 2 m/s (`roll`) + kemudi 0 → +32° → -32° → 0 | roda berputar; as1 ±35.6° dalam, as2 ±23.4° |
| 4–5 | berhenti, `setPTO(true, {clutchReleased: true, parked: true})` | beacon menyala |
| 5–8 | `setTarp` 0 → 1 (rol belakang lalu busur) | tertutup → terbuka |
| 8–14 | `setTip` 0 → 1 (0° → 49°), tailgate lepas di 3°, ayun gravitasi + 25° dorongan | min/mid/max: 0°, 25°, 49°; tingkat silinder 1→4 berurutan |
| 14–16 | tahan 49° | L 6.009, cadangan 0.031 |
| 16–21 | `setTip` 1 → 0, tailgate kembali dan terkunci di < 3° | |
| 21–23 | `setTarp` 1 → 0 | |
| 23–24 | `setPTO(false)` | siklus berikut roda boleh jalan |

Uji interlock dalam siklus yang sama (tanpa efek visual): satu panggilan `setTip(1)` di p 4.5 (terpal masih tertutup) wajib tetap 0°; satu `roll(1)` di p 12 wajib diabaikan.

Stills Tahap 4 yang disarankan (`--stills`): 2, 6.5, 11, 15, 22.

---

## 8. Entri `sims/port/scale/reference.json`

```json
"grain-tipper": {
  "real": {"L": 8.64, "H": 3.51, "W": 2.90},
  "group": "real",
  "confidence": "low",
  "source": "Scania P 410 B8x4HZ CP14: WB 4300 + frame overhang 2470 (Scania DE presales spec), front overhang 1570 and axle pattern from G440 XT 8x4 sheet; bed 5.63 x 2.43 x 1.60 inside (dealer listing); slideKAP 400 mm bows (Hyva); W incl. mirrors (body 2.55). Derived [T]; dealer listing 9.10 x 2.55 x 3.40 is within 15 %. Replace with Scania IC3D/ICD when available."
}
```
Diukur pada pose build (θ = 0, terpal tertutup), seperti `measure-scale.mjs` (bbox `e.build()`).

---

## 9. Draf JSDoc builder

```js
/**
 * Grain tipper: rigid 8x4 tipper for bulk wheat, Scania P 410 B8x4HZ chassis with CP14 cab (no canopy), steel body with
 * vertical sides and flat floor, Hyva FE A169-4 front-end cylinder (4 stages, 4.32 m stroke), Hyva slideKAP sliding tarp.
 * 8.64 x 2.55 (2.90 over mirrors) x 3.51 m; wheelbase 4.30 (axle 1 to axle 3), tipping 0-49 deg about a rear pivot.
 * Origin on the ground midway between axles 1 and 4, nose +x, right +z.
 * @scale real
 * @reference Scania P 410 B8x4HZ (presales DE: WB 4300, frame overhang 2470); G440 XT 8x4 sheet (axle pattern); Hyva FE A169-4-04320; Hyva slideKAP
 * Derived ([T]) numbers: axle spacing 2.31, track, cab position, closed cylinder 1.72, pivots, headboard 20 deg, steer 32 deg.
 * human: cab steps rise 2·HUMAN.RISE ... (see spec 5.1)
 * @returns {{group, length, width, height, wheelbase, SPEC, anchors, lamps, roll, setSteer, setPTO, setTarp, setTip, state}}
 */
```

---

## 10. Ceklis Gate 2

| Butir | Status | Catatan |
|---|---|---|
| Konstanta dimensi terpusat (`GRAIN_TIPPER_SPEC`) | LULUS | §1.3; angka [T] ditandai |
| Domain, barrel, pemecahan berkas | LULUS | `vehicles/grain-tipper/{index,parts}.js`, barrel 1 baris |
| `@scale real`, origin, arah +x | LULUS | §1.2, §0 |
| Amplop sapuan (stowed, 49°, belok) | LULUS | §1.4: x -6.21…4.445, y 6.93, R kerb 10.51 / dinding 11.41 |
| PAL dari PORT + tier + Rule of Area | LULUS | §2 |
| Pohon grup statis vs animasi + pivot lokal/dunia | LULUS | §3.2 |
| Cache key lengkap | LULUS | §3.1 |
| Rasio silinder dan overlap | LULUS (per tingkat) | 1.72 ≤ 1.8; overlap 0.42 ≥ 0.25 dan ≥ 0.30; keseluruhan 3.49 dikecualikan, alasan §4.1 |
| L_min/L_max pada 0° dan 49°, stroke tidak diubah | LULUS | 1.722 / 6.009 ≤ 6.04 (cadangan 0.031) sesudah titik tumpu disesuaikan (percobaan tegak gagal, §4.2) |
| Jarak bebas silinder–headboard–kabin | LULUS (tipis) | min 0.058 m di 49°; verifikasi visual wajib |
| Overlap teleskopik / slider rel | LULUS | §4.6 |
| Jalur tali singgung puli | TIDAK BERLAKU | penggerak di dalam rel; rol pegas belakang singgung §4.6 |
| Linkage 2 titik | LULUS | silinder di root, vektor tiap frame |
| Rute manusia tanah → pintu | LULUS dengan pengecualian | rise 0.36, pintu 1.36, mata +0.70 H; baris JSDoc §5.1 |
| Anchor | LULUS | §5.2 |
| Interlock | LULUS (sebagian [T]) | terpal-sebelum-tipping [T], 3° tailgate [B] |
| Rencana bench + animasi rentang penuh | LULUS | §7 |
| Entri reference.json | LULUS | §8, confidence low |
| Draf JSDoc | LULUS | §9 |
| Dasar referensi (Gate 1) | GAGAL (diterima user) | tanpa GA P410; layout as dari G440 [S]; diterima eksplisit sebagai [T] |

---

## 11. Pertanyaan terbuka (untuk Tahap 1 bila data muncul; tidak memblokir Tahap 3)
1. Posisi dinding belakang kabin CP14 terhadap as1 dan lebar kabin (dipakai u 0.55 dan 2.30 [T]). Jika celah kabin–headboard nyata < 0.62 m, titik tumpu silinder harus dihitung ulang (skrip `calc/k4.js`).
2. Konvensi wheelbase Scania 8x4: as1→as3 (dipakai) atau as1→tengah bogie. Dokumen IC3D/ICD BEP-L010 akan memastikan.
3. Jarak bogie 1.450 (G440 [S]) atau 1.350 (bogie jalan Scania umum)? Mengubah x as4 dan ruang di depan poros (ban as4 ke poros saat ini 0.51 m).
4. Panjang tertutup Hyva FE A169-4-04320 (CYL-0019/CYL-0031). Dipakai 1.72 [T]; bila nyata lebih pendek, overlap per tingkat < 0.30 dan aturan SOP tetap dipakai untuk visual (dicatat sebagai pengecualian) atau titik tumpu dihitung ulang.
5. Headboard miring 20° adalah hasil hitung; Hyva sering memakai ceruk silinder di headboard. Konfirmasi bentuk dari foto bila ada.
6. Tinggi busur slideKAP 0.40 dipilih; user boleh memilih 0.30 (tinggi total 3.41) / 0.50 / 0.60.
7. Default kemudi kanan (`drive: 'rhd'`, pasar Indonesia): konfirmasi.
8. Tailgate: ayun gravitasi bebas sesudah dilepas (analog Meiller) atau dibuka hidrolik (switch tailboard FPC6517)? Spec memakai gravitasi + dorongan curah.
