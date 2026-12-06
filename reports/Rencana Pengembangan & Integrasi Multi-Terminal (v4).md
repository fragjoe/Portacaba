# Rencana Pengembangan & Integrasi Pelabuhan Multi-Terminal (Denah v4)

> **Posisi:** rencana kerja **terkini**. **Status:** Tahap 0 (pecah `portmap/index.js`) selesai: sekarang `portmap/sections/*`. Catatan: kode `forklift` dan `follow-me` yang dulu dari `airport-shared` kini milik port (`models/vehicles/yard-vehicles.js`); port tidak lagi bergantung pada kit airport. Peta semua laporan: [docs/4-referensi](../docs/4-referensi/README.md).

Dokumen ini adalah rencana induk lanjutan untuk Portline yang menggabungkan tiga sumber utama:
1. [Rancangan pelabuhan multi terminal.md](Rancangan%20pelabuhan%20multi%20terminal.md) (Denah v3: tanjung energi, 3 dermaga jari A/B/C, teluk kota, depo kereta terpusat).
2. [Aturan kapal, dermaga, dan alat.md](Aturan%20kapal%2C%20dermaga%2C%20dan%20alat.md) (kelas ukuran kapal, rumus dermaga, jembatan skala `real` vs `terminal`, katalog 15 infografis).
3. **Kajian Tahap 2 — FS Terminal Kijing & Dwikora** (`2026.11.30 Kajian Tahap 2 - FS Terminal Kijing - Dwikora.pdf`, Altha Consulting, Nov 2026) dan regulasi kepanduan Indonesia (**PM 57 Tahun 2015**).

**Prinsip utama:** Kita **tidak** menyalin bentuk fisik Kijing (seperti *trestle* lepas pantai 3,45 km atau 32 tambatan penuh). Yang kita ambil adalah **alur operasional, pemisahan komoditas berbasis risiko kontaminasi & produktivitas kapal, serta hierarki fasilitasnya**—lalu menerapkannya ke dalam **tata letak dermaga jari modular (Denah v4)** yang terbuka untuk perluasan tanpa merusak kode dan aset yang sudah jadi.

---

## 1. Mengapa Denah v3 Perlu Diperbarui ke v4?

Pada Denah v3 (`sims/port/world/portmap/index.js`), pelabuhan sudah memiliki tanjung energi di barat, kolam layanan, 3 dermaga jari (A: curah + silo + ternak; B: petikemas; C: multipurpose), Ro-Ro/Ro-Pax/Cruise di timur, dan 1 depo kereta terpusat.

Namun ketika **alur operasi 8 terminal dari FS Kijing** dimasukkan, muncul 3 masalah struktural di Denah v3:

1. **Konflik kontaminasi & debu di Jari A:**
   Di v3, Jari A menampung batubara (*stockpile* terbuka), silo bersih (semen/gandum/alumina), dan ternak dalam satu jari selebar 180 m. Di FS Kijing (hal. 18), curah kering wajib dipisah berdasarkan sifat fisik dan risiko kontaminasi: batubara/batu kapur (*dirty*) harus terpisah dari alumina/semen (sistem tertutup pneumatik, *zero stockpile*) dan pupuk/pakan ternak (higroskopis/bebas debu).
2. **Beda produktivitas ekstrem di Curah Cair:**
   FS Kijing (hal. 9, 44–45) memisahkan **Curah Cair Finger** (tongkang CPO 4.500 t, *berthing time* 4 hari, 80 t/jam) dari **Curah Cair Umum** (tanker 15.000 t+, *berthing time* 3 hari, 268 t/jam). Jika tongkang CPO disandarkan di jetty tanker utama, ia akan memblokir kapal besar hingga berhari-hari.
3. **Kesiapan untuk perluasan jari (*finger pier expansion*):**
   Di v3, sisi barat Jari A langsung berbatasan dengan kolam galangan/layanan tanpa ruang ekspansi jari tambahan, padahal kebutuhan tambatan curah dan tongkang paling cepat bertumbuh (di Kijing: 11 slot finger CPO + 5 slot curah kering umum/alumina + 5 slot batubara/dirty).

---

## 2. Arsitektur Denah v4: Strategi *"Anchor & Extend"*

Untuk mengatur alur bila terjadi banyak perubahan dari rencana sebelumnya, Denah v4 memakai pendekatan **Anchor & Extend** (Jangkar Terkunci, Ekstensi Modular):

*(Gambar usulan denah v4 belum dibuat: `reports/img/` hanya berisi `denah_v3.svg` dan `denah_darat_rel.svg`; folder itu tidak ikut git.)*

### 2.1 Zona Terkunci (*Frozen / Anchor*) — Jangan Digeser
Agar investasi kode di `sims/port/world/portmap/pb-layout.js`, `index.js`, dan animasi film tidak rusak:
- **Jari B (Peti Kemas, X −150..+150, Z −570..0):** Tetap menjadi pusat petikemas (STS/QCC, 6 blok RTG, 3 blok Straddle Carrier, Reefer, Empty Depot).
- **Gate B, Parkir Pra-Gate, CFS, dan Jalan Lingkar Utama:** Tetap di posisinya.
- **Depo Kereta Terpusat & Jalan Tol Selatan:** Tetap menjadi tulang punggung darat.
- **Teluk Timur (Ro-Ro, Ro-Pax, Cruise, Pinisi/Ikan, Marina):** Koordinat tetap.

### 2.2 Zona Ekspansi Terbuka (*Modular Finger Expansion*)
Perluasan diarahkan ke **sisi barat (antara Jari A2 dan Tanjung)** dengan menggeser garis pantai barat teluk ke barat daya (memperlebar teluk kargo). Jika di masa depan dibutuhkan kapasitas tambahan lagi, jari baru dapat ditambahkan ke barat (antara CC Finger dan Tanjung) atau ke timur (antara Jari C dan Ro-Ro) hanya dengan menambah cabang *diverge* dari jalan lingkar utama:

| Zona / Jari | Fungsi (Adopsi Alur Kijing) | Kapal Target | Tambatan (Simulasi) | Pemisahan & Alasan |
|---|---|---|---|---|
| **Zona Energi Luar** (Tanjung Barat, *eksisting*) | **LNG/LPG** + **Curah Cair Umum** (Tanker) | LNG Moss (260 m), Aframax (230 m), Tanker 15.000 t | 2 jetty + dolphin | Kapal besar & muatan berbahaya di laut terbuka, jauh dari kota & tongkang lambat. |
| **CC Finger** (*Baru — Barat Dalam*) | **Curah Cair Finger** (CPO, PKO, POME) & **Bunker Barge** | Tongkang CPO 4.500 t (70–80 m), Bunker barge | 2–4 slot finger @120 m (lebar pier ~42 m) | Menyerap tongkang ber-BT lama (4 hari) agar tidak mengganggu jetty tanker besar. |
| **Jari A1** (*Baru — Barat*) | **Curah Kering Kotor (PLTU & Dirty)** + **Ternak** (di kepala/barat) | Tongkang batubara 300 ft (91,4 m, 8.000 t), Mini bulker 8.100 t, Livestock carrier | 2–4 slot @120 m | Hilir angin; menampung debu batubara, batu kapur, stockpile 6 m, & karantina ternak. |
| **Jari A2** (*Eksisting A, direlokasi fungsi*) | **Curah Kering Bersih & Tertutup** (Alumina, Semen, Pupuk, PKE) | Handysize 18.000 t (2 slot), Mini bulker 6.700 t | 2–4 slot @120 m | **Bebas debu batubara.** Timur: silo tertutup & pompa pneumatik (*zero stockpile*). Barat: gudang tertutup pupuk & material handler. |
| **Jari B** (*Terkunci / Anchor*) | **Peti Kemas** | Feeder 1.000 TEU (140 m), Feedermax (145 m), Panamax (214 m) | 4 berth (2 per sisi, panjang 570 m) | Air terdalam; QCC/STS, RTG, Straddle, Reach Stacker, ECH, dan yard isi/kosong terpisah. |
| **Jari C** (*Eksisting C*) | **General Cargo / Multi Purpose** | GC/MPP 5.000–20.000 DWT (100–150 m) | 3–4 berth @120–180 m | HMC + deck crane, gudang transit, lapangan baja/pipa/project cargo, langsung ke truk/Mafi. |

> **Catatan alur perubahan:** Dengan memisahkan **Jari A1 (Kotor)** dan **Jari A2 (Bersih/Tertutup)** serta memindahkan **Tongkang CPO ke CC Finger**, seluruh 8 alur terminal FS Kijing dapat berjalan berdampingan secara logis tanpa mencemari satu sama lain dan tanpa mengubah koordinat Jari B.

---

## 3. Aturan Perkapalan, Regulasi Indonesia & Pencocokan Dermaga

Agar penempatan kapal di setiap jari tidak asal taruh, seluruh kapal dan tambatan mengikuti aturan terpadu berikut (gabungan **PM 57 Tahun 2015**, teori perencanaan pelabuhan Triatmodjo, dan jembatan skala Portline).

### 3.1 Kategori & Dimensi Kapal (`ships/classes.js`)

| Kategori | Kelas | Kapasitas | LOA (m) | Beam (m) | Draft (m) | Status Builder (`sims/port/models/ships/`) |
|---|---|---|---|---|---|---|
| **Peti Kemas** | Feeder | < 1.000 TEU | 100–150 | 18–23 | 6–8 | **Perlu dibuat** (target Kijing: 1.000 TEU) |
| | Feedermax | 1.000–3.000 TEU | 150–200 | 23–30 | 8–10 | Ada (`buildToyGearedContainerShip` 145×27×8) |
| | Panamax | 3.000–5.100 TEU | 210–294 | ≤ 32,3 | ≤ 12,0 | Ada (`buildToyShip` 214×32×9) |
| **Curah Kering** | Tongkang Batubara 300 ft | ±8.000 DWT | 91,4 | 24,4–27,4 | ±5,0 | **Perlu dibuat** (prioritas utama Kijing) |
| | Mini Bulker / Coaster | 3.000–10.000 DWT | 80–120 | 14–20 | 5–8 | **Perlu dibuat** (CK Umum 6.700 t) |
| | Handysize | 10.000–40.000 DWT | 130–180 | 23–30 | 9–10,5 | **Perlu dibuat** / variasi `BulkCarrier` (Alumina 18.000 t) |
| | Handymax / Supramax | 40.000–60.000 DWT | 150–200 | 30–32,3 | 10,5–12 | Ada (`buildToyBulkCarrier` 190×32×11) |
| **Curah Cair & Gas** | Tongkang CPO | 2.000–6.000 DWT | 60–80 | 18–24 | 3–4,5 | **Perlu dibuat** (CC Finger 4.500 t) |
| | Small Chemical/Product Tanker | 15.000–25.000 DWT | 140–160 | 22–25 | 8–9,5 | **Perlu dibuat** (CC Umum 15.000 t: CSL, Metanol, CPO) |
| | LR2 / Aframax | 80.000–120.000 DWT | 230–250 | 42–44 | 13–15 | Ada (`buildToyOilTanker` 230×42×13) |
| | LNG Konvensional (Moss) | 125.000–180.000 m³ | 260–295 | 43–46 | 11–12,5 | Ada (`buildToyLNGCarrier` 260×44×11) |
| | LPG SGC / MGC | 3.000–40.000 m³ | 100–200 | 16–32 | 6–11 | **Perlu dibuat** (opsional zona energi) |
| **GC, Ro-Ro & Penumpang** | General Cargo / MPP | 5.000–20.000 DWT | 100–150 | 16–23 | 6–9 | Ada (`buildToyCargoShip` 140×22×7,5) |
| | PCTC (Car Carrier) | 4.000–8.000 CEU | 180–200 | 32–38 | 9–10 | Ada (`buildToyRoRo` 200×32×9) |
| | Ro-Pax / Feri | — | 100–200 | 18–30 | 5–7 | Ada (`buildToyFerry` 120×21×5) |
| | Cruise Menengah | — | 200–250 | 28–32 | 7–9 | Ada (`buildToyPassengerShip` 230×30×7,5) |
| | Livestock Carrier | — | 100–140 | 18–22 | 6–7,5 | **Perlu dibuat** (ujung Jari A1) |
| **Layanan Laut** | Tug ASD Pelabuhan | 3.000–5.000 HP | 24–32 | 10–12 | 4,5–5,5 | Ada (`buildToyTugboat` 28×11,4) |
| | Tug Tongkang | 2 × 800–1.200 HP | 25–32 | 8–10 | 3–4 | **Perlu dibuat** (menarik tongkang batubara/CPO) |
| | Pilot Boat | — | 14–27 | 4,5–7,5 | 1,5–2 | Ada (`buildToyPilotBoat` 26,8×7,4) |

### 3.2 Aturan Kepanduan & Penundaan Indonesia (PM 57 Tahun 2015)

Di Perairan Wajib Pandu Indonesia (mengacu pada **Peraturan Menteri Perhubungan No. PM 57 Tahun 2015 tentang Pemanduan dan Penundaan Kapal**):
- **Wajib Pandu:** Setiap kapal dengan ukuran **GT 500 ke atas** wajib menggunakan jasa pandu saat masuk, keluar, atau olah gerak di kolam pelabuhan. (Kapal < GT 500 opsional atas permintaan Nakhoda atau perintah pengawas pemanduan).
- **Wajib Tunda (Tugboat) berdasarkan LOA:**

| Rentang LOA Kapal | Jumlah Tug Minimal | Total Daya Minimal | Contoh Kapal di Portline v4 |
|---|---|---|---|
| **70 m – 100 m** | **1 unit** | ≥ 800 DK *(atau min. 2.000 DK / 24 t bollard pull untuk rentang umum 70–150 m)* | Tongkang Batubara 300 ft (91,4 m), Tongkang CPO (70–80 m) |
| **101 m – 150 m** | **2 unit** | ≥ 1.600 DK *(rentang teknis 700–3.400 DK)* | Feeder (140 m), General Cargo (140 m), Feri (120 m), Feedermax (145 m) |
| **151 m – 200 m** | **2 unit** | **3.400 – 5.000 DK** | Supramax (190 m), PCTC (200 m), Handysize (160–180 m) |
| **201 m – 300 m** | **3 unit** | **5.000 – 10.000 DK** | Panamax (214 m), Aframax (230 m), Cruise (230 m), LNG Moss (260 m) |

*Implikasi untuk simulator:* Saat animasi kapal masuk ke **KP-1 / KP-2**, jumlah `buildToyTugboat` yang mengawal harus mengikuti tabel LOA di atas (mis. Panamax 214 m dikawal 3 tug, Tongkang 300 ft dikawal 1–2 tug).

### 3.3 Rumus Dermaga, Slot Ganda & Jembatan Skala (`real` vs `terminal`)

1. **Panjang Tambatan:** $L_{\text{slot}} \ge 1{,}2 \times \text{LOA}$ (untuk 1 kapal). Pada dermaga menerus dengan modul slot **120 m / 150 m / 180 m**, jika $1{,}2 \times \text{LOA} > L_{\text{slot}}$ (mis. Handysize Alumina 18.000 t atau Feeder 1.000 TEU di slot 120/150 m), **kapal otomatis menempati 2 slot berdampingan** (`spanSlots: 2`).
2. **Kedalaman Kolam:** $D_{\text{kolam}} \ge 1{,}1 \times T$ (+ toleransi keruk). Zona Energi & Petikemas −13 s.d. −15 m; Curah Kering −10 s.d. −14 m; Tongkang/Feri −5,5 s.d. −8 m.
3. **Jetty & Dolphin (Zona Energi):** Jarak *breasting dolphin* $= (0{,}25\text{–}0{,}4) \times \text{LOA}$; jarak *mooring dolphin* $= 0{,}5 \times (\text{LOA} - \text{jarak BD})$.
4. **Jembatan Skala (`AGENTS.md §1b`):**
   - **Lambung kapal, alat curah (grab, hopper, conveyor, excavator palka), dan gangway kapal** dibangun di `@scale real` ($k = 1{,}0$; tinggi manusia 1,75 m).
   - **Kontainer (`BOX` 40 ft = $16{,}0 \times 3{,}6 \times 3{,}4\text{ m}$), QCC/STS, RTG, Reach Stacker, Terminal Tractor, Gate** dibangun di `@scale terminal` ($k \approx 1{,}35$; tinggi manusia 2,4 m).
   - Muatan kontainer di atas kapal dihitung dalam satuan `BOX`, bukan meter (`floor((B - 2·sisi) / BOX.W)`), dan *outreach* crane dermaga $\ge B + 4\text{ m}$.

---

## 4. Matriks Alur Berkesinambungan (Kapal → Dermaga → Alat → Kendaraan → Props → Yard)

Tabel berikut menghubungkan seluruh rantai operasional tiap terminal dari laut ke darat menggunakan konvensi domain Portline (`ships/`, `infra/`, `vehicles/`, `props/`).

| Terminal (Zona v4) | Kapal (`ships/`) | Dermaga (`infra/`) | Alat Berat Tepi Dermaga (`infra/`) | Kendaraan & Alat Darat (`vehicles/`) | Props & Muatan (`props/`) | Yard / Backland / Rel |
|---|---|---|---|---|---|---|
| **Peti Kemas** *(Jari B — Anchor)* | Feeder 1.000 TEU *(Perlu)*, Feedermax *(Ada)*, Panamax *(Ada)* | `buildToyQuay` 570 m *(Ada)*, bollard + fender *(Ada)* | `buildToyQuayCrane` / QCC *(Ada)* | `TerminalTractor` + `Chassis`, `RTG`, `StraddleCarrier`, `ReachStacker`, `EmptyHandler`, `SkeletalTrailer` *(Semua Ada)* | `Container` 20/40, Reefer *(Ada)*; **Flat Rack, Open Top, ISO Tank** *(Perlu)* | Yard Isi & Kosong terpisah (`pb-layout.js`), Reefer Rack, CFS, Gate B, ke **Depo Kereta** |
| **Curah Kering Kotor** *(Jari A1)* | **Tongkang 300 ft** *(Perlu)*, Mini Bulker 8.100 t *(Perlu)* | Pier/Jetty 120 m/slot *(Kit quay)* | **Level-Luffing Crane + Grab + Hopper**, **Conveyor tertutup + Transfer Tower + Tripper** *(Perlu)* | **Excavator PC200** (trimming palka, `@scale real`), **Wheel Loader**, **Dump Truck** *(Adaptasi dari `site-shared/machines.js`)* | **Stockpile batubara/kapur** (prisma tinggi 6 m), **Grab bucket 6,5–20 CBM** *(Perlu)* | **Stockpile Pelindo** + **Stacker-Reclaimer**; conveyor ke PLTU atau silo **Depo Kereta** |
| **Curah Kering Bersih** *(Jari A2)* | Handysize 18.000 t *(Variasi `BulkCarrier`)*, Mini Bulker 6.700 t *(Perlu)* | Pier 120 m/slot *(2 slot untuk Handysize)* | **Hopper tertutup + Pompa Pneumatik / Blower** *(Alumina/Semen)*; **Material Handler + Grab** *(Pupuk/PKE)* *(Perlu)* | **Truk Curah Tertutup** *(Alumina)*, **Dump Truck / Truk Pemilik**, Excavator + Wheel Loader *(Perlu di `sims/port/models`)* | **Silo Tertutup** *(Alumina/Semen)*, **Jumbo Bag**, **Flexible Hose** *(Perlu)* | *Zero stockpile* untuk Alumina/Semen (langsung silo); Gudang tertutup bebas debu untuk Pupuk |
| **General Cargo / MPT** *(Jari C)* | `buildToyCargoShip` 140 m *(Ada)*, Heavy-lift *(Opsional)* | Dermaga seragam + apron 20–30 m *(Ada + marka)* | **HMC (Mobile Harbour Crane)** *(Perlu)*, `deckCrane` kapal *(Ada)* | `Forklift` *(dari `airport-shared`)*, `ReachStacker` *(Ada)*; **Mafi Roll Trailer**, **SPMT**, **Low-Loader** *(Perlu)* | **Jumbo Bag**, **Coil Baja**, **Pipa**, **Project Cargo**, **Spreader Bar 2/4/7 m** *(Perlu)* | **Gudang Transit**, Lapangan Baja/Kayu terbuka, Peron **Depo Kereta** |
| **Curah Cair Finger** *(CC Finger)* | **Tongkang CPO 4.500 t** *(Perlu)* + **Tug Tongkang** *(Perlu)* | Finger pier 42 m lebar, slot 120 m *(Baru di `portmap`)* | **Manifold + Flexible Hose + Pipa Tenant** *(Perlu)* | `Forklift` *(dari `airport-shared`)* | **Drum**, **ISO Tank**, **Flexible Hose** *(Perlu)* | Pipa langsung ke **Tangki Tenant** di darat (tanpa yard Pelindo) |
| **Curah Cair Umum & Gas** *(Tanjung Luar)* | `OilTanker` *(Ada)*, **Small Tanker 15.000 t** *(Perlu)*, `LNGCarrier` *(Ada)*, **LPG** *(Perlu)* | **Jetty + Breasting & Mooring Dolphin + Catwalk + Trestle** *(Kit baru)* | **Marine Loading Arm** (cair & cryogenic), **Menara Gangway**, **Fire Monitor** *(Perlu)* | **Truk Tangki** *(adaptasi `FuelTruck`)*, **Mobil Pemadam Foam** *(Perlu)* | **Buoy Kuning Zona Larangan**, **Oil Boom** *(Perlu)* | **Tank Farm** (bund 110%), **Tangki LNG Ø 86 m + Bola LPG**; pipa ke Rak KA Tangki BBM |
| **Ro-Ro, Ro-Pax & Cruise** *(Teluk Timur)* | `RoRo` *(Ada)*, `Ferry` *(Ada)*, `PassengerShip` *(Ada)* | Dermaga polos (Ro-Ro), **Slot + Linkspan** (Ro-Pax), Dermaga panjang (Cruise) | Ramp kapal *(Ada)*, `Gangway` *(Ada)*, **PBB (Garbarata)** *(Perlu)* | `PoliceCruiser` *(Ada)*, `Bus` *(dari `airport-shared`)*; **Mobil penumpang** *(Perlu dibuat ulang)* | `Person` *(Ada)*, **Marka Parkir**, **Booth Check-in** *(Perlu)* | Lapangan Parkir Ro-Ro, Lajur Antre Feri, Gedung Cruise 2 lantai, Terminal Bus Kota |
| **Ternak & Layanan Laut** *(A1 & Kolam Layanan)* | **Livestock Carrier** *(Perlu)*, `Tugboat` *(Ada)*, `PilotBoat` *(Ada)*, **Bunker Barge** *(Perlu)* | Ramp Ternak + Ponton Layanan *(Perlu)* | — | **Truk Ternak** *(Perlu)* | **Buoy IALA A**, **Mercusuar & VTS** *(Ada di map, jadikan modul)* | **Karantina Hewan + Kandang + IPAL** (hilir angin), Galangan & Dok Kering |

---

## 5. Protokol Manajemen Perubahan (Jika Ada Revisi Lanjutan)

Untuk mencegah proyek berantakan ketika ada perubahan rencana di tengah jalan:
1. **Pisahkan Geometri Builder vs Data Penempatan:**
   - Semua model 3D tetap di `sims/port/models/{ships,infra,vehicles,props}/` sesuai `AGENTS.md §3`.
   - Koordinat dermaga dan slot dideklarasikan sebagai **data konfigurasi** di `sims/port/world/portmap/berths.js` (berisi `{id, pier, terminal, x, z, ry, length, depth, kind, maxLOA}`), bukan angka lepas di dalam fungsi `buildPortMap()`.
2. **Validasi Otomatis Kapal–Dermaga:**
   - Saat menempatkan kapal, sistem memeriksa `slot.length >= 1.2 * ship.length` dan `slot.depth >= 1.1 * ship.draft`. Jika melebihi 1 slot, ia memesan 2 slot bersebelahan secara eksplisit.
3. **Pemisahan File `portmap/index.js`:**
   - `portmap/index.js` saat ini ~1.835 baris (*known debt* di `AGENTS.md §4`). Saat mulai menambahkan Jari A1 dan CC Finger, pecah secara semantik menjadi `portmap/{land,roads,piers,berths,energy,city}.js` dengan tetap menjaga `pb-layout.js` utuh.
4. **Aturan Adaptasi Aset dari Kit Lain:**
   - `excavator`, `wheelLoader`, dan `dumpTruck` sudah ada di `sims/site-shared/machines.js`, sedangkan `forklift` dan `fuelTruck` ada di `sims/airport-shared/gse.js`. Sesuai `AGENTS.md §3`, **jangan mengimpor langsung dari `site-shared` atau `airport-shared/gse.js` ke `sims/port/models`**; bungkus atau salin-adaptasi ke `sims/port/models/vehicles/` dengan konstanta `@scale` yang benar (`real` untuk excavator palka tongkang, `terminal` untuk forklift yard).

---

## 6. Roadmap Implementasi Bertahap

Urutan eksekusi disusun berdasarkan dampak visual tertinggi, pemakaian ulang lintas terminal, dan ketergantungan rantai operasi:

- **Tahap 0 — Fondasi Data & Pemecahan `portmap` (Tanpa Mengubah Visual):**
  1. Buat `sims/port/models/ships/classes.js` (`VESSEL_CLASS` + aturan tug PM 57/2015) dan tambahkan `cls` serta `freeboard` pada metadata return setiap builder kapal.
  2. Buat `sims/port/world/portmap/berths.js` untuk deklarasi slot di semua jari, dan pecah `portmap/index.js` secara semantik.
- **Tahap 1 — Rantai Curah Kering Kotor (Jari A1) & Tongkang (Prioritas Kijing):**
  1. `ships/`: `buildToyCoalBarge` (300 ft, 91,4×24,4×5 m) dan `buildToyTugBarge`.
  2. `infra/`: `buildToyLevelLuffingCrane` + `hopper`, `buildToyConveyor` + `transferTower` + `tripper`, `buildToyStockpile` (tinggi 6 m), dan `buildToyStackerReclaimer`.
  3. `vehicles/`: Adaptasi `excavator` (palka tongkang, `@scale real`), `wheelLoader`, `dumpTruck` ke `sims/port/models/vehicles/`.
- **Tahap 2 — Curah Cair Finger & Kit Jetty Energi:**
  1. `ships/`: `buildToyCPOBarge` (4.500 t) dan `buildToySmallTanker` (15.000 t).
  2. `infra/`: Kit Jetty (`breastingDolphin`, `mooringDolphin`, `catwalk`, `trestle`) + `buildToyLoadingArm` + `flexibleHoseManifold`.
  3. Tambahkan **CC Finger** di sisi barat dalam pada `portmap/`.
- **Tahap 3 — Curah Kering Bersih (Jari A2), General Cargo (Jari C) & Kontainer Khusus:**
  1. `infra/`: `buildToyPneumaticSilo` (Alumina/Semen tertutup), `buildToyHMC` (Mobile Harbour Crane), `buildToyTransitShed`.
  2. `vehicles/` & `props/`: `materialHandler`, `mafiTrailer`, `spmt`, serta varian `buildToyContainer` (`flatRack`, `isoTank`, `openTop`) dan `jumboBag` / `steelCoil`.
- **Tahap 4 — Pelengkap Multi-Terminal & Verifikasi Menyeluruh:**
  1. `ships/` & `infra/`: `buildToyFeeder1000`, `buildToyLivestockCarrier`, `buildToyLinkspan` (Ro-Pax), `buildToyPBB` (Cruise), dan mobil penumpang untuk Ro-Ro.
  2. **Verifikasi Wajib (`AGENTS.md §8`):** Daftarkan setiap objek baru di `sims/port/apps/1-build/port-bench/main.js` dengan penggaris skala manusia (`SCALE_CLASS`), jalankan `npm run props`, ambil render close-up via `sims/capture.mjs`, cek palet area di `port-map`, dan jalankan `node sims/run-collide.mjs port-collide` setelah perubahan jalur/footprint.
