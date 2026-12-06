# Aturan kapal, dermaga, dan alat untuk Portline

> **Posisi:** turunan laporan induk. **Status:** §9 (usulan aturan untuk AGENTS.md) masih **draf, belum diterapkan**. Peta semua laporan: [docs/4-referensi](../docs/4-referensi/README.md).

Tambahan untuk [Rancangan pelabuhan multi terminal.md](Rancangan%20pelabuhan%20multi%20terminal.md). Laporan itu sudah merangkum deck SPMT (TCK Batubara Kijing) dan FS Tahap 2 Kijing (8 terminal, 32 tambatan, fase 2026–2087). Laporan ini menambah empat hal yang belum ada:

1. **Kelas ukuran kapal per jenis**, dengan LOA, lebar, draft, dan muatan. Kelas ini dipakai untuk mencocokkan kapal dengan dermaga.
2. **Aturan dermaga yang dihitung dari kapal**: panjang tambatan, kedalaman, dan alat yang harus ada di tepi dermaga.
3. **Matriks sambung-menyambung** kapal → dermaga → alat → kendaraan → props per terminal, memakai nama builder Portline.
4. **Analisis 15 infografis** yang dilampirkan, data fisik Kijing yang belum masuk laporan lama, dan **masalah skala** di kode sekarang (kapal kelas `real`, kontainer dan alat kelas `terminal`).

Konvensi kolom **Jenis angka** sama dengan laporan induk: *Bersumber*, *Turunan*, *Default model*, *Estimasi*. Angka kelas kapal yang ditandai *Umum industri* adalah rentang yang lazim dipakai broker dan galangan. Rentangnya wajar, tetapi batasnya berbeda-beda antar sumber, jadi bukan definisi resmi.

---

## 1. Ringkasan

- **Belum ada aturan perkapalan di kode maupun AGENTS.md.** Ukuran kapal tersebar sebagai `const L, B, T, F` di tiap builder. Tidak ada label kelas (Supramax, Aframax, dan seterusnya) dan tidak ada aturan kapal mana yang boleh sandar di dermaga mana.
- **Armada Portline sudah mewakili kelas menengah dengan cukup baik.** Kapal curah 190 m adalah Supramax, tanker 230 × 42 m adalah Aframax/LR2, dan LNG 260 m adalah LNG konvensional kecil (Moss). Yang belum ada adalah kapal kecil yang justru dominan di Kijing: **tongkang 300 ft, tug tongkang, tanker kecil 15.000 t, Handysize 18.000 t, dan feeder 1.000 TEU**.
- **Panjang tambatan FS Kijing (120/150/180 m) terlalu pendek untuk sebagian kapal yang diasumsikan di FS sendiri**, misalnya kapal alumina 17.979 t dan feeder 1.000 TEU. Di dermaga menerus ini wajar karena "tambatan" di FS adalah satuan kapasitas, bukan slot fisik. Di simulator, kapal yang lebih panjang dari slot harus diberi dua slot.
- **Ada sambungan skala yang belum diatur.** Kapal dibangun pada skala nyata (k = 1), sedangkan kontainer, STS crane, RTG, dan traktor dibangun pada kelas `terminal` (k ≈ 1,35). Karena itu kapal 214 × 32 m hanya muat ±8–9 baris kontainer, padahal kapal nyata selebar 32 m memuat 13 baris. Aturan di bagian 5 menetapkan cara menghitung antarmuka kapal–dermaga supaya tetap konsisten.

---

## 2. Istilah ukuran kapal dan padanannya di builder

Sumber gambar: infografis *Overview of Ship Dimensions*. Definisinya sesuai praktik umum arsitektur kapal.

| Istilah | Arti | Di builder Portline | Catatan |
|---|---|---|---|
| **LOA** (*length overall*) | Haluan paling depan sampai buritan paling belakang | `length` / `L` | Dipakai untuk panjang tambatan dan kolam putar |
| **LWL** (*length on waterline*) | Panjang di garis air (summer load line) | — | ≈ 0,95–0,97 LOA. Hanya perlu untuk `buildWaterline` |
| **LPP** (*length between perpendiculars*) | Jarak FP–AP (FP di haluan pada garis air, AP di poros kemudi) | — | Tidak perlu di simulator |
| **B** (*beam/breadth*) | Lebar terbesar | `beam` / `B` | Menentukan outreach STS dan jumlah baris kontainer |
| **T** (*draught/draft*) | Garis air sampai lunas | `draft` / `T` | Menentukan kedalaman kolam |
| **T<sub>A</sub>, T<sub>F</sub>, trim** | Draft buritan, draft haluan, dan selisihnya | — | Opsi animasi: kapal kosong trim buritan (lihat 4.4) |
| **F / freeboard** | Garis air sampai geladak utama | `F` / `deck` | Menentukan tinggi tangga kapal (gangway) dari dermaga |
| **DWT** | Bobot muat maksimum (kargo + BBM + air + perbekalan) | — | Satuan kelas kapal curah dan tanker |
| **GT** | Volume tertutup kapal (tanpa satuan) | — | Satuan kelas kapal penumpang dan aturan pandu/tunda di Indonesia |
| **TEU / CEU / m³** | Kapasitas peti kemas / mobil / gas | — | Satuan kelas kapal peti kemas, PCTC, LNG/LPG |

**Usulan metadata.** Aturan builder (AGENTS.md §5.6) sudah mewajibkan `{group, length, beam, draft, hull}`. Usulannya, tambahkan `cls` (kunci kelas dari tabel bagian 3) dan `freeboard` (= `F`). Dengan begitu kode penempatan bisa memeriksa kecocokan dermaga tanpa membaca isi builder.

---

## 3. Kelas ukuran kapal per jenis

Semua rentang adalah ukuran nyata dalam meter. Kolom **Portline** menunjukkan kapal yang sudah ada di kode (`sims/port/models/ships/`) dan kelas yang diwakilinya.

### 3.1 Kapal peti kemas

| Kelas | TEU | LOA (m) | B (m) | T (m) | Jenis angka | Portline |
|---|---|---|---|---|---|---|
| Feeder | < 1.000 | 100–150 | 18–23 | 6–8 | Umum industri | — (perlu dibuat untuk Kijing: 1.000 TEU/call) |
| Feedermax | 1.000–3.000 | 150–200 | 23–30 | 8–10 | Umum industri | `buildToyGearedContainerShip` 145 × 27 × 8 (feeder bercrane) |
| Panamax (lama) | 3.000–5.100 | ≤ 294,13 | ≤ 32,31 | ≤ 12,04 | Bersumber, batas pintu air ([Wikipedia: Panamax](https://en.wikipedia.org/wiki/Panamax)) | `buildToyShip` 214 × 32 × 9 (lebar Panamax, lebih pendek) |
| Post-Panamax | 5.100–10.000 | 280–340 | 40–43 | 13–14,5 | Umum industri | — |
| New Panamax (Neopanamax) | 10.000–14.500 | ≤ 366 | ≤ 51,25 | ≤ 15,2 | LOA dan B bersumber ([Wikipedia](https://en.wikipedia.org/wiki/Panamax)); draft 15,2 m perlu dicek | — |
| ULCV | > 14.500 | 366–400 | 51–61,5 | 15,5–16,5 | Umum industri; contoh 399,99 × 61,3 m (laporan induk) | Tidak disarankan untuk peta ringkas |

Infografis *Container Ship Classification* memberi panjang Panamax 200–250 m. Angka itu terlalu pendek, karena kapal peti kemas Panamax umumnya 260–294 m. Pakai tabel di atas.

### 3.2 Kapal curah kering (bulk carrier)

| Kelas | DWT | LOA (m) | B (m) | T (m) | Jenis angka | Portline / Kijing |
|---|---|---|---|---|---|---|
| Mini bulker / coaster | 3.000–10.000 | 80–120 | 14–20 | 5–8 | Umum industri | Curah Kering Umum Kijing (6.700 t/call) |
| Handysize | 10.000–40.000 | 130–180 | 23–30 | 9–10,5 | Umum industri | Kijing alumina (17.979 t/call) |
| Handymax / Supramax | 40.000–60.000 | 150–200 | 30–32,3 | 10,5–12 | Umum industri ([Clarksons](https://www.clarksons.com/home/glossary/v/a-guide-to-bulk-vessel-sizes/), laporan induk) | `buildToyBulkCarrier` 190 × 32 × 11 ✔; Kijing DWT s.d. ±50.000 |
| Ultramax | 60.000–66.000 | ±200 | 32,3 | ±13 | Umum industri | — |
| Panamax / Kamsarmax | 65.000–85.000 | 225–229 | 32,3 | 12–14 | Umum industri | Kijing zona GC: DWT s.d. ±100.000 |
| Capesize | 100.000–210.000 | 250–300 | 43–47 | 17–18 | Umum industri; infografis memberi 290–340 m | Tidak disarankan |
| VLOC | 200.000–400.000 | 300–362 | 58–65 | 21–23 | Umum industri | Tidak disarankan |

### 3.3 Tanker minyak, produk, dan kimia (termasuk CPO)

| Kelas | DWT | LOA (m) | B (m) | T (m) | Jenis angka | Portline / Kijing |
|---|---|---|---|---|---|---|
| Tongkang minyak/CPO | 2.000–6.000 t | 60–80 | 18–24 | 3–4,5 | Estimasi | Curah Cair Finger Kijing (4.500 t/call) |
| Coastal / small tanker | 1.000–15.000 | 50–130 | 10–20 | 4–8 | Infografis *Tanker Ship Classification* | — |
| Small chemical/product | 15.000–25.000 | 140–160 | 22–25 | 8–9,5 | Estimasi | Curah Cair Umum Kijing (15.000 t/call: CSL, metanol, olahan CPO) |
| MR (Medium Range) | 25.000–55.000 | 180–185 | 32 | 11–12 | Umum industri | — (calon "chemical tanker" hijau di infografis) |
| LR1 / Panamax | 55.000–80.000 | ≤ 228 | 32,3 | 12–14 | Umum industri | — |
| LR2 / Aframax | 80.000–120.000 | 240–250 | 42–44 | 14–15 | Umum industri | `buildToyOilTanker` 230 × 42 × 13 ✔ (sedikit pendek) |
| Suezmax | 120.000–200.000 | 270–285 | 46–50 | 16–17 | Umum industri | Tidak disarankan |
| VLCC / ULCC | 200.000–550.000 | 330–415 | 58–69 | 20–24+ | Infografis + laporan induk (sering di SPM lepas pantai) | Tidak disarankan |

### 3.4 Kapal gas (LNG/LPG)

| Kelas | Kapasitas | LOA (m) | B (m) | T (m) | Ciri visual | Portline |
|---|---|---|---|---|---|---|
| LNG skala kecil / bunker LNG | < 30.000 m³ | 100–160 | 18–26 | 5–8 | Tangki Type C silinder | — (cocok untuk bunkering) |
| LNG konvensional | 125.000–180.000 m³ | 280–295 | 43–46 | 11–12,5 | Bola Moss atau membran | `buildToyLNGCarrier` 260 × 44 × 11 (Moss, ±125.000 m³) ✔ |
| Q-Flex / Q-Max | 210.000–266.000 m³ | 315–345 | 50–54 | 12 | Membran | Tidak disarankan |
| LPG SGC / MGC | 3.000–40.000 m³ | 100–200 | 16–32 | 6–11 | Tangki silinder, sering merah/oranye | — (perlu dibuat untuk zona LPG denah v3) |
| VLGC | 70.000–90.000 m³ | 225–230 | 32–37 | 11–12 | Tangki prismatik di dalam lambung, dek datar | — |

Semua angka gas berjenis *Umum industri*. Infografis *Gas Carrier Types* benar tentang ciri pembeda yang penting untuk model: LNG memakai tangki bola atau membran pada −162 °C, LPG memakai tangki silinder bertekanan atau semi-refrigerated pada −48 sampai −10 °C.

### 3.5 Ro-Ro, penumpang, general cargo, dan kapal pelabuhan

| Jenis | LOA (m) | B (m) | T (m) | Jenis angka | Portline |
|---|---|---|---|---|---|
| PCTC (mobil, 4.000–8.000 CEU) | 180–200 | 32–38 | 9–10 | Umum industri | `buildToyRoRo` 200 × 32 × 9 ✔ |
| Ro-Pax / feri | 100–200 | 18–30 | 5–7 | Umum industri | `buildToyFerry` 120 × 21 × 5 ✔ |
| Kapal cruise menengah / besar | 200–250 / 290–362 | 28–32 / 36–47 | 7–9 | Umum industri | `buildToyPassengerShip` 230 × 30 × 7,5 ✔ |
| General cargo / MPP (5.000–20.000 DWT) | 100–150 | 16–23 | 6–9 | Umum industri | `buildToyCargoShip` 140 × 22 × 7,5 ✔; Kijing GC 5.000 t/call |
| Tongkang batubara 300 ft | 91,44 | 24,4–27,4 | ±5 (muat), lambung 5,5–6,1 | Panjang dan kapasitas ±8.000 t bersumber ([DredgeBrokers](https://dredgebrokers.com/dredging-equipment/300-feet-91-44-m-8000-tonne-dwt-deck-barge/)); lebar 80 ft lazim di Indonesia (Estimasi) | — (perlu dibuat; kapal terbanyak di Kijing: 60–80 call/bulan) |
| Tongkang 180 / 230 / 270 / 330 ft | 55 / 70 / 82 / 100,6 | 15–30 | 3–6 | Estimasi (deret ukuran lazim di Indonesia) | — |
| Tug tongkang (2 × 800–1.200 HP) | 25–32 | 8–10 | 3–4 | Estimasi | — |
| Tug ASD pelabuhan | 24–32 | 10–12 | 4,5–5,5 | Estimasi | `buildToyTugboat` 28 × 11,4 ✔ |
| Pilot boat | 14–27 | 4,5–7,5 | 1,5–2 | Estimasi | `buildToyPilotBoat` 26,8 × 7,4 (laporan induk menulis 16 m; yang benar 26,8 m menurut kode) |

### 3.6 Jenis kapal di infografis yang tidak dipakai

Infografis *Types of Vessels* dan *Types of Merchant Ships* memuat kapal militer (kapal induk, perusak, kapal selam, amfibi), icebreaker, cable layer, research vessel, FPSO, dan kapal ikan samudra (trawler, purse seiner, longliner, factory). Untuk pelabuhan kargo Portline, cukup ambil yang punya alasan sandar: **patroli KPLP/Bakamla** (pengganti kapal militer), **OSV/AHTS** (offshore supply base), **kapal keruk** (pemeliharaan alur), dan **kapal ikan kecil** (teluk kota). Icebreaker tidak relevan untuk perairan tropis.

---

## 4. Aturan dermaga yang dihitung dari kapal

### 4.1 Rumus

| Aturan | Rumus / nilai | Jenis angka |
|---|---|---|
| Panjang dermaga | **L<sub>p</sub> = n · LOA + (n + 1) · 10 % · LOA**. Satu kapal: **1,2 LOA**. Untuk beberapa kapal berbeda ukuran, jarak antar-kapal = 10 % LOA kapal terbesar | Bersumber: Triatmodjo, *Perencanaan Pelabuhan*, dikutip di [Neliti](https://media.neliti.com/media/publications/271815-perencanaan-fender-dermaga-jetty-kapal-d-51a9414b.pdf) dan [core.ac.uk](https://core.ac.uk/download/429338794.pdf) |
| Kedalaman kolam di depan dermaga | **≥ 1,1 × T** (gerak kapal di gelombang), lalu ditambah toleransi keruk dan sedimentasi | Bersumber: Triatmodjo (1996), dikutip di [UGM](https://etd.repository.ugm.ac.id/home/detail_pencarian_downloadfiles/525078). Laporan induk memakai 1,10–1,15 |
| Lebar berth pocket | 1,25–1,5 B | Default model (laporan induk) |
| Jarak breasting dolphin (jetty) | 0,25–0,4 LOA; MD = 0,5 (LOA − jarak BD) | Bersumber (laporan induk, E3S 2024) |
| Outreach crane dermaga | ≥ B + 3–5 m dari tepi fender (jangkau baris terluar) | Turunan |
| Tinggi geladak vs dermaga | Gangway/tangga kapal menjembatani (elevasi dermaga + pasang) − (F − T). Di Kijing: dermaga +6,3 m, pasang 1,2 m | Turunan + Bersumber (data Kijing) |

### 4.2 Hasil untuk armada Portline (kapal tunggal, minimum)

| Kapal | LOA × B × T (m) | Panjang tambatan 1,2 LOA | Kedalaman ≥ 1,1 T | Bentuk sandar |
|---|---|---|---|---|
| Peti kemas `buildToyShip` | 214 × 32 × 9 | **257 m** | −10 m (laporan induk menyarankan −13/−14 m untuk ruang tumbuh) | Dermaga menerus + STS |
| Peti kemas bercrane | 145 × 27 × 8 | 174 m | −9 m | Dermaga menerus / MPT |
| Curah (Supramax) | 190 × 32 × 11 | 228 m | −12,5 m | Dermaga + unloader / LLC |
| General cargo | 140 × 22 × 7,5 | 168 m | −8,5 m | Dermaga MPT |
| Tanker (Aframax) | 230 × 42 × 13 | 276 m (jetty: BD 58–92 m) | −14,5 m | Jetty + dolphin |
| LNG (Moss) | 260 × 44 × 11 | 312 m (jetty: BD 65–104 m) | −12,5 m | Jetty + dolphin, terpencil |
| PCTC | 200 × 32 × 9 | 240 m | −10 m | Dermaga polos + ramp buritan/samping |
| Feri | 120 × 21 × 5 | 144 m | −5,5 m | Slot berth + linkspan |
| Cruise | 230 × 30 × 7,5 | 276 m | −8,5 m | Dermaga panjang + PBB |
| Tongkang 300 ft (baru) | 91,4 × 24,4 × 5 | **110 m** | −5,5 m | Tambatan finger / jetty batubara |
| Tug + tongkang (rangkaian) | ±125 total saat ditarik | — | — | Tug lepas di kolam, tongkang didorong ke tambatan |

### 4.3 Pemeriksaan tambatan FS Kijing

Logikanya dibalik: **LOA maksimum = panjang tambatan / 1,2**.

| Tambatan FS | Panjang | LOA maks | Kapal yang diasumsikan FS | LOA kapal (Estimasi) | Hasil |
|---|---|---|---|---|---|
| Curah Kering PLTU / Dirty | 120 m | 100 m | Tongkang 300 ft, 8.000–8.100 t | 91,4 m | ✔ Cocok |
| Curah Cair Finger | 120 m | 100 m | Tongkang CPO 4.500 t | 70–80 m | ✔ Cocok |
| General Cargo | 120 m | 100 m | Kapal 5.000 t | ±95–105 m | ≈ Pas-pasan |
| Curah Kering Umum | 120 m | 100 m | Kapal 6.700 t | ±105–120 m | ✘ Perlu ±135–145 m |
| Curah Kering Alumina | 120 m | 100 m | Kapal 17.979 t (Handysize) | ±155–170 m | ✘ Perlu ±190–205 m (2 slot) |
| Petikemas | 150 m | 125 m | Feeder 1.000 TEU | ±140–150 m | ✘ Perlu ±170–180 m |
| Curah Cair Umum | 180 m | 150 m | Tanker 15.000 t | ±140–150 m | ✔ Cocok |

Kedalaman zona Kijing (deck SPMT, slide 9): zona curah kering dan curah cair −10 s.d. −14 mLWS (DWT s.d. ±50.000), zona general cargo −12 s.d. −15 mLWS (DWT s.d. ±100.000). Dengan aturan 1,1 T, artinya **T maks ≈ 9–12,7 m** dan **≈ 10,9–13,6 m**. Bulk carrier Portline (T 11 m) masuk zona general cargo dengan aman. Di zona curah kering ia hanya masuk di bagian yang −12,5 m atau lebih dalam.

**Aturan untuk simulator:** di dermaga menerus, tambatan FS dipakai sebagai **slot 120/150/180 m**. Kapal yang LOA × 1,2-nya melebihi satu slot menempati dua slot berdampingan. Ini juga terjadi di dermaga Kijing sungguhan (1.000 m menerus).

### 4.4 Draft saat muat dan kosong (opsional, untuk animasi)

Kapal kosong (ballast) naik ±40–60 % dari draft penuhnya dan biasanya trim buritan (T<sub>A</sub> > T<sub>F</sub>), sehingga baling-baling tetap terendam. Di simulator ini cukup menjadi `setLoad(k)`: menggeser `group.position.y` ke atas sebesar `(1 − k) · 0,5 · T` dengan rotasi z kecil. Tongkang batubara yang kosong terlihat sangat tinggi, dan kontras ini bagus untuk adegan bongkar. *Estimasi.*

---

## 5. Sambungan skala: kapal `real`, dermaga dan alat `terminal`

### 5.1 Masalahnya, diukur dari kode

| Item | Di kode | Nyata | Nyata × 1,35 (kelas `terminal`) | Catatan |
|---|---|---|---|---|
| Kontainer 40 ft (`BOX`) | 16,0 × 3,6 × 3,4 | 12,19 × 2,59 × 2,44 | 16,5 × 3,5 × 3,3 | Konsisten dengan kelas `terminal` |
| Lebar kapal peti kemas (`SHIP.B`) | 32 | 32,3 (Panamax) | — | Kelas `real` |
| Baris kontainer di kapal selebar 32 m | ±8–9 baris (32 / 3,4) | 13 baris (32,3 / 2,44) | — | **Kapal terlihat seperti feeder**, padahal lambungnya Panamax |
| Rel STS (`buildToyQuay railZ` −36 / −16) | gauge 20 m | 30,48 m | 41 m | Lebih sempit dari kedua kelas |
| Outreach STS (`QC.outreach`) | 56 m | Panamax ≤ 38, Super PP ≤ 55 | — | Cukup untuk B 32–45 |
| Span RTG (`span = 11` → 22 m) | 6 baris × 3,4 = 20,4 m + lajur | 23,6 m untuk 6 + 1 | 31,9 m | Lajur truk tersisa ±1,6 m. **Periksa di bench** |
| Orang | `real` 1,75 m (dek kapal) | — | `terminal` 2,4 m (dermaga) | Gangway menyambung dua kelas (AGENTS.md §1b) |

### 5.2 Aturan yang diusulkan

1. **Lambung kapal tetap dibangun pada skala nyata (`real`).** Panjang tambatan, kedalaman, kolam putar, dan jarak dolphin dihitung dari LOA/B/T nyata (bagian 4). Alasannya: semua aturan air dan zonasi di laporan induk berbasis kapal nyata.
2. **Muatan berstandar ISO dihitung dalam satuan `BOX`, bukan meter.** Jumlah baris = `floor((B − 2·sisi) / BOX.W)`, jumlah bay = `floor(panjang palka / (BOX.L40 + celah))`. Kapasitas TEU yang tampil di UI/film boleh memakai angka kelas nyata (mis. "3.200 TEU"), tetapi jumlah boks yang digambar mengikuti rumus ini. Jangan memperlebar kapal supaya baris bertambah.
3. **Alat yang menyentuh kapal dihitung dari kapal, dan yang menyentuh boks dihitung dari `BOX`.** Outreach STS ≥ B + 4 m (kapal). Tinggi angkat STS ≥ F + tumpukan dek × `BOX.H` + 3 m (kapal + boks). Span RTG = baris × `BOX.W` + lajur truk (lebar traktor kelas `terminal` + 1,5 m). Rel STS dipilih sekali sebagai konstanta (usul: 30 m, karena kaki crane berdiri di antara traktor kelas `terminal`) dan dicek di bench.
4. **Alat curah (grab, hopper, conveyor, excavator di palka tongkang) memakai kelas `real`**, karena berinteraksi dengan palka kapal nyata dan tidak memegang boks ISO. Nyatakan `@scale real` di JSDoc-nya.
5. **Titik serah orang:** gangway kapal dibangun kelas `real`; tangga dan pagar dermaga kelas `terminal`. Pijakan pertama di dermaga boleh setinggi anak tangga `real` (0,18 m) agar sambungannya tidak terlihat janggal.

---

## 6. Matriks kapal → dermaga → alat → kendaraan → props

Status: **Ada** = builder sudah ada; **Perlu** = belum dibuat. Nama builder mengikuti `sims/port/models/`, kecuali yang ditandai *airport* (kit lama `airport-shared/gse.js`).

| Terminal | Kelas kapal | Dermaga (`infra/`) | Alat di dermaga (`infra/`) | Kendaraan (`vehicles/`) | Props (`props/`) |
|---|---|---|---|---|---|
| **Petikemas** | Feeder, Feedermax, Panamax | Dermaga menerus `buildToyQuay` (Ada), slot 150–260 m, bollard + fender | STS `buildToyQuayCrane` (Ada) | Terminal tractor + chassis, RTG, reach stacker, straddle, empty handler (semua Ada); skeletal trailer, prime mover (Ada) | Kontainer 20/40, reefer (Ada); open top, flat rack, tank, tunnel, bulk, half height (Perlu, lihat 7.2) |
| **General cargo / MPT** | GC/MPP 5.000–20.000 DWT, heavy-lift | Dermaga menerus, apron 20–30 m (Perlu marka) | HMC (Perlu), deck crane kapal (Ada, `deckCrane`) | Forklift (*airport*, Ada), reach stacker (Ada), low-loader, SPMT, roll trailer Mafi (Perlu) | Jumbo bag, coil baja, pipa, palet, project cargo (Perlu); spreader bar 2/4/7 m (Perlu) |
| **Curah kering PLTU / Dirty** | Tongkang 300 ft (Perlu), mini bulker | Jetty 120 m/slot di atas trestle (Perlu) | Level-luffing portal crane + grab + hopper, conveyor dermaga, telescopic conveyor, transfer tower, tripper, stacker-reclaimer (semua Perlu) | Excavator PC200 di palka, wheel loader, dump truck (Perlu di sims/port/models) | Stockpile batubara (prisma, tinggi 6 m menurut FS), grab 6,5–20 CBM (Perlu) |
| **Curah kering Alumina** | Handysize 18.000 t | Slot ganda 2 × 120 m | Hopper tertutup, booster blower, kompresor, silo (Perlu) | Truk curah tertutup (Perlu) | Flexible hose (Perlu) |
| **Curah kering Umum** | Mini bulker 6.700 t, Supramax (Ada) | Dermaga 120–230 m | Material handler + grab, hopper (Perlu) | Excavator, wheel loader, truk pemilik (Perlu) | Tumpukan pupuk/semen di palka (Perlu) |
| **Curah cair Finger** | Tongkang CPO 4.500 t (Perlu) + tug | Finger pier 120 m/slot | Flexible hose, manifold, pipa tenant (Perlu) | Forklift (*airport*, Ada) | Drum, ISO tank (Perlu) |
| **Curah cair Umum** | Tanker 15.000 t (Perlu), MR, Aframax (Ada) | Jetty + breasting/mooring dolphin (Perlu) | Loading arm, menara gangway, fire monitor (Perlu) | Truk tangki (*airport* fuel truck sebagai dasar) | — |
| **Gas LNG/LPG** | LNG Moss (Ada), LPG (Perlu), LNG bunker kecil (Perlu) | Jetty terpencil + dolphin | Loading arm kriogenik (Perlu) | Mobil pemadam foam (Perlu) | Buoy kuning zona larangan (Perlu) |
| **Ro-Ro / PCTC** | PCTC (Ada, ramp beranimasi) | Dermaga polos + lapangan parkir | Ramp kapal (Ada di kapal) | Mobil (dihapus dari `vehicles/cars.js`; perlu dibuat ulang), polisi (Ada) | Marka parkir (Perlu) |
| **Feri / cruise** | Ro-Pax (Ada), cruise (Ada) | Linkspan, PBB (Perlu) | Gangway `buildToyGangway` (Ada) | Bus (*airport*, Ada) | Orang `buildToyPerson` (Ada) |
| **Layanan laut** | Tug ASD, pilot (Ada); tug tongkang, mooring boat, bunker barge, kapal keruk (Perlu) | Ponton kolam layanan (Perlu) | — | — | Buoy IALA A, menara lampu (Perlu) |

**Rantai yang paling cepat jalan dengan aset yang sudah ada:** petikemas (lengkap) dan Ro-Ro. **Rantai paling penting untuk Kijing**, yaitu tongkang 300 ft → level-luffing crane + grab → hopper → conveyor → stockpile, seluruhnya masih perlu dibuat. Urutan pembuatannya ada di bagian 8.

---

## 7. Analisis 15 infografis

Gambar-gambar ini adalah poster edukasi. Banyak di antaranya tampak dibuat dengan AI (detail gambar tidak konsisten). **Pakai sebagai daftar kategori, bukan sebagai acuan bentuk atau angka.** Bentuk diambil dari foto di `reports/img/` atau `3D/`, angka dari tabel di atas.

### 7.1 Ringkasan per gambar

| # | Gambar | Isi yang berguna | Ke domain | Catatan / kesalahan |
|---|---|---|---|---|
| 1 | Types of Vessels | 5 kelompok: kargo, militer, layanan, penumpang, ikan | `ships/` | Militer, icebreaker, kapal ikan samudra tidak relevan (3.6) |
| 2 | Types of Containers | 10 jenis kontainer | `props/` | Nomor 06 dan 07 sama-sama "Insulated/Thermal" (duplikat). High-cube, side-door, dan ventilated tidak ada |
| 3 | Types of Ship Fuels | HFO, MGO, LNG, LPG, metanol, amonia, biofuel | `ships/` (bunker), `props/` (drum, ISO tank) | Berguna untuk varian bunker barge dan warna ISO tank. Bukan aturan |
| 4 | Bulk Carriers | Bagian kapal curah (forecastle, palka, hatch cover, rumah kemudi, cerobong); kelas Handysize–Capesize; jenis muatan | `ships/` | `buildToyBulkCarrier` sudah punya semua bagian utama. Daftar muatan (batubara, bijih, bauksit, semen, garam, woodchip) berguna untuk tekstur stockpile |
| 5 | Types of Port Cranes | STS, RTG, MHC, RMG, floating crane, straddle, reach stacker, quay crane (level-luffing) | `infra/`, `vehicles/`, `ships/` | Warna tiap crane di poster hanya pembeda kategori, bukan palet. "Quay crane" no. 8 = level-luffing crane yang dipakai Kijing |
| 6 | Fuel Oil Flow System | Tangki simpan, settling, service, overflow, sludge, separator, mesin | `infra/` (tank farm bunker) | Kebanyakan isi kamar mesin, tidak terlihat dari luar. Warna pipa di poster tidak mengikuti ISO 14726; jangan jadikan acuan |
| 7 | Types of Conveyor Belt | Belt, trough, pipe, telescopic, stacker, reclaimer | `infra/` | Cocok langsung dengan rantai Kijing: conveyor 1,2 m, telescopic 100 m, tripper/stacker, reclaimer 1.000 t/jam |
| 8 | Types of Buoys | Lateral merah/hijau, bahaya, safe water | `ships/` (buoy mengapung) | Indonesia memakai IALA A, jadi merah = kiri saat masuk (benar). **Tiga kesalahan:** (a) tanda bahaya terpencil seharusnya hitam berpita merah dengan topmark dua bola hitam; kuning-hitam dengan dua kerucut adalah tanda *kardinal*; (b) safe water bergaris **vertikal** merah-putih, bukan horizontal; (c) topmark lateral kiri berbentuk silinder, bukan kerucut. Ikuti laporan induk bagian "Sarana bantu navigasi" |
| 9 | Overview of Ship Dimensions | LOA, LWL, LPP, FP, AP, T<sub>A</sub>, T<sub>F</sub>, trim | Aturan (bagian 2) | Definisi benar |
| 10 | Shipboard Cranes | 8 jenis crane kapal + komponen (boom, hoist, hook, kabin, slewing, pedestal) | `ships/crane.js` | Kode punya satu tipe `deckCrane`. Varian yang berguna: knuckle boom (OSV), provision crane kecil (tanker, LNG), crane kontainer kapal (feeder bercrane) |
| 11 | Ship Size Classes | Panamax, Aframax, Suezmax, Capesize, ULCC dengan LOA dan DWT | Aturan (bagian 3) | Angka masuk akal; "Panamax ~294 m" adalah batas panjang untuk kapal peti kemas dan penumpang |
| 12 | Types of Merchant Ships | Kargo, tanker, kapal khusus, offshore | `ships/` | Daftar periksa armada: car carrier, product tanker, LPG, heavy-lift, reefer, cable layer, dredger, OSV, PSV, AHTS, FPSO |
| 13 | Tanker Ship Classification | Coastal sampai ULCC dengan DWT dan LOA | Aturan (3.3) | Konsisten dengan tabel 3.3 |
| 14 | Container Ship Classification | Feeder sampai ULCV dengan TEU dan LOA | Aturan (3.1) | Panjang Panamax 200–250 m terlalu pendek (lihat 3.1) |
| 15 | Gas Carrier Types | LNG, LNG besar, LNG kecil, LPG, etilena, semi-ref, fully pressurized | Aturan (3.4) | Ciri visual tangki benar dan berguna untuk varian model |

### 7.2 Katalog yang lahir dari infografis

**Kontainer (`props/containers.js`, opsi baru di `buildToyContainer`):**

| Jenis | Ciri model | Dipakai di | Prioritas |
|---|---|---|---|
| Dry 20/40 | Ada | Petikemas | — |
| Reefer | Ada (`reefer: true`) | Reefer rack | — |
| Open top | Terpal biru di atas, tanpa atap baja | MPT | Sedang |
| Flat rack | Lantai + 2 dinding ujung yang bisa dilipat | MPT, project cargo | Tinggi (muatan alat berat terlihat jelas) |
| Tank (ISO tank) | Bingkai 20 ft + tabung putih | Curah cair, kimia (CSL, metanol) | Tinggi (Kijing) |
| Bulk | 3 lubang isi di atap | Alumina, pupuk | Rendah |
| Half height | Tinggi ½ `BOX.H`, terbuka | Tambang, pasir silika | Rendah |
| Tunnel (pintu dua ujung) | Pintu di kedua ujung | — | Rendah (hampir tak terlihat bedanya) |

Semua jenis ini wajib masuk ke kunci cache `tpl` (AGENTS.md §5.3), misalnya `box|<type>|<len>|<color>`.

**Crane:** STS (Ada), RTG (Ada), straddle (Ada), reach stacker (Ada), **level-luffing portal crane** (Perlu, prioritas Kijing), **MHC** (Perlu), RMG (Perlu, opsional untuk rel), floating crane (Perlu, `ships/`).

**Conveyor:** belt dan trough (galeri standar), **telescopic** (Kijing), **stacker** dan **reclaimer** (yard Dirty), pipe conveyor (opsional, pilihan bebas debu untuk alumina atau semen).

---

## 8. Data Kijing yang belum masuk laporan induk

Dari deck SPMT (slide 9, 47, 48) dan FS Tahap 2 (hal. 44–46, 61, 66–70):

| Data | Nilai | Sumber | Dipakai untuk |
|---|---|---|---|
| Dermaga utama | 1.000 × 100 m, plus PMA 100 × 220 m | SPMT slide 47 | Ukuran platform lepas pantai Kijing |
| Trestle | 3.450 × 19,8 m, kecepatan maks 20 km/jam | SPMT slide 9 | Panjang jalan truk ke dermaga; batas kecepatan animasi |
| Elevasi dermaga / pasang surut | +6,3 m / 1,2 m | SPMT slide 9 | Tinggi geladak vs dermaga, gangway |
| Lapangan darat | 13,8 ha | SPMT slide 9 | Luas backland awal |
| Zona dan kedalaman | Curah kering 400 m (−10/−14), curah cair 500 m (−10/−14), GC 250 m (−12/−15), petikemas 100 m | SPMT slide 9 | Bagian 4.3 |
| Panjang tambatan standar | 120 m (finger, CK, GC), 150 m (petikemas), 180 m (CC Umum) | FS hal. 61, 66 | Slot di simulator |
| Siklus truk petikemas | 0,545 jam: jalan 0,345 + dermaga 0,1 + yard 0,1; 1 boks/truk | FS hal. 46 | Jadwal animasi traktor |
| Yard petikemas | 134 ground slot/ha, 5 tier, YOR 65 %, dwelling 3,1 hari; blok isi 696 slot, blok kosong 256 slot | FS hal. 44, 46 | Ukuran blok yard |
| Stockpile Dirty | Tinggi 6 m, lahan terpakai 70 % | FS hal. 45 | Tinggi prisma stockpile |
| Produktivitas | QCC 17 boks/jam, HMC 65 t/jam, unloader 400 t/jam, alumina 500 t/jam, CPO finger 80 t/jam | FS hal. 44–46 | Kecepatan animasi bongkar |
| Muatan per call | 4.500 / 15.000 / 8.000 / 8.100 / 17.979 / 6.700 / 5.000 t; 1.000 TEU | FS hal. 44 | Kelas kapal (bagian 4.3) |

Catatan alur kerja: PDF FS tidak bisa dirender di mesin ini (poppler belum terpasang). Teksnya diekstrak dengan PDFKit, jadi denah fase (hal. 66–70) hanya terbaca sebagai daftar label dan panjang, bukan gambar.

---

## 9. Usulan aturan untuk AGENTS.md (draf, belum diterapkan)

Draf ini bisa menjadi **§9 Ships & Berths** di AGENTS.md setelah disetujui.

**MUST**
- Setiap builder kapal mengembalikan `{group, length, beam, draft, hull, cls, freeboard}`; `cls` adalah kunci dari tabel kelas kapal (bagian 3).
- Lambung kapal dibangun pada ukuran nyata (`@scale real`). Muatan ISO di atas kapal dihitung dalam satuan `BOX` (aturan 5.2).
- Kode penempatan (`portmap/`) hanya menyandarkan kapal di slot yang memenuhi `slot.length ≥ 1,2 · LOA` dan `slot.depth ≥ 1,1 · T`. Kalau satu slot tidak cukup, pakai dua slot berdampingan.

**SHOULD**
- Tabel kelas kapal berada di satu file (`ships/classes.js`, misalnya `VESSEL_CLASS`) bersama rentang LOA/B/T. Builder memilih ukurannya di dalam rentang itu.
- Slot dermaga dideklarasikan sebagai data di `portmap/` (`{id, terminal, length, depth, kind: 'quay' | 'jetty' | 'finger' | 'ramp'}`), bukan angka lepas di kode penempatan.
- Alat tepi dermaga menurunkan ukurannya dari kapal terbesar slot itu (outreach ≥ B + 4 m).

**FREE**
- Variasi ukuran dalam rentang kelas, kondisi muat/kosong (4.4), warna lambung per operator.

---

## 10. Urutan kerja yang disarankan

1. **Tabel kelas + slot dermaga** (`ships/classes.js` dan data slot di `portmap/`). Hanya data, tidak mengubah tampilan.
2. **Tongkang 300 ft + tug tongkang** (`ships/`). Ini kapal terbanyak di Kijing dan bentuknya sederhana.
3. **Level-luffing portal crane + grab + hopper + conveyor dermaga** (`infra/`). Rantai Fase 1 yang sudah disepakati di laporan induk.
4. **Varian kontainer flat rack dan ISO tank** (`props/`). Murah dan langsung menambah variasi di yard.
5. **Feeder 1.000 TEU dan tanker kecil 15.000 t** (`ships/`). Bisa dari `hullForm` kapal yang ada dengan faktor berbeda.
6. **Periksa span RTG dan gauge rel STS di bench** (aturan 5.2 no. 3). Hasilnya mungkin mengubah tampilan film, jadi perlu keputusan dulu sebelum diubah.

---

## Sumber

- Deck SPMT "Progress Update Program Prioritas Ekosistem Kijing", Juni 2026 (`reports/pdf/`).
- Altha Consulting, "Draft Kajian Tahap 2 — FS Terminal Kijing dan Terminal Dwikora", November 2026 (`reports/pdf/`, confidential).
- 15 infografis yang dilampirkan pengguna (poster edukasi, sebagian bermerek Mariners Lounge).
- [Wikipedia: Panamax](https://en.wikipedia.org/wiki/Panamax): batas Panamax dan Neopanamax.
- [DredgeBrokers: 300 ft deck barge](https://dredgebrokers.com/dredging-equipment/300-feet-91-44-m-8000-tonne-dwt-deck-barge/): tongkang 91,44 m, ±8.000 t.
- Triatmodjo, *Perencanaan Pelabuhan*, dikutip di [Neliti](https://media.neliti.com/media/publications/271815-perencanaan-fender-dermaga-jetty-kapal-d-51a9414b.pdf), [core.ac.uk](https://core.ac.uk/download/429338794.pdf), dan [UGM](https://etd.repository.ugm.ac.id/home/detail_pencarian_downloadfiles/525078): rumus panjang dermaga dan kedalaman 1,1 T.
- [Clarksons: bulk vessel sizes](https://www.clarksons.com/home/glossary/v/a-guide-to-bulk-vessel-sizes/) (via laporan induk).
- Kode Portline: `sims/port/models/ships/*.js`, `infra/crane.js`, `infra/quay.js`, `vehicles/lift-machines.js`, `props/containers.js`, `kit/style.js`.
