# Panduan Material & Tipe Kapal — Jari A dan Jari C

> **Posisi:** ringkasan operasional Jari A dan C, turunan *Aturan kapal, dermaga, dan alat*. Peta semua laporan: [docs/4-referensi](../docs/4-referensi/README.md).

Ringkasan operasional mengenai **jenis material (wujud padat/cair)** serta **tipe dan ukuran kapal** yang dapat dilayani di **Jari A** dan **Jari C** berdasarkan [berths.js](../sims/port/world/portmap/berths.js), [classes.js](../sims/port/models/ships/classes.js), dan [index.js](../sims/port/world/portmap/index.js).

---

## 1. Jenis & Wujud Material di Jari A dan Jari C

Baik **Jari A** maupun **Jari C** seluruhnya menangani **kargo PADAT** (tidak ada kargo cair di kedua jari ini). Seluruh kargo cair dan gas cair (**CPO, LNG, BBM/Minyak**) dipisahkan ke **Dermaga T Barat** dan **SW Tank Farm** agar aman dari kontaminasi maupun risiko kebocoran/kebakaran.

### A. Jari A — Terminal Curah Kering (Kotor & Bersih) + Ternak

Jari A (`228 × 570 m`) dipisah menjadi dua sisi berlawanan berdasarkan tingkat kebersihan material:

* **Sisi Barat (`A-W1`) — Curah Padat Kotor (*Dirty Dry Bulk*)**
  * **Material:** **Batubara** (serta material curah berdebu/kasar sejenis seperti klinker atau bijih mineral kasar).
  * **Wujud fisik:** **Padat curah berupa bongkahan & butiran kasar**, disimpan terbuka, berdebu hitam, dan tahan hujan.
  * **Alur & alat:** Dibongkar dari tongkang/kapal menggunakan **2 Level Luffing Crane (LLC)** ber-*grab*, dialirkan melalui **Conveyor tertutup & Transfer Tower** ke **Stockpile** terbuka yang dikelola **Stacker-Reclaimer**, dibantu *Wheel Loader* dan *Dump Truck*.

* **Sisi Timur (`A-E1`) — Curah Padat Bersih (*Clean Dry Bulk*)**
  * **Material 1 — Silo Pneumatik:** **Alumina** dan/atau **Semen curah**.
    * **Wujud fisik:** **Padat serbuk sangat halus (*powder*)**. Sensitif terhadap hujan/angin dan tidak boleh tercampur debu batubara.
    * **Alur & alat:** Dari kapal *Bulk Carrier*, material dihisap/ditiup secara tertutup lewat **pipa pneumatik pendek** di apron menuju *hopper* lalu naik ke **4 Silo Pneumatik Tertutup**.
  * **Material 2 — Gudang Tertutup (*Transit Shed*):** **Pupuk** (urea/NPK curah atau *jumbo bag*), **gula**, atau **biji-bijian pangan** (*grain*).
    * **Wujud fisik:** **Padat butiran/kristal/pelet** (*granular/prill*) yang mudah menggumpal/rusak jika terkena hujan atau udara lembap, sehingga disimpan di **Gudang Tertutup** (`TransitShed`).

* **Kepala Utara (`A-H1`) — Muatan Hidup (*Livestock*)**
  * **Material:** **Ternak hidup** (sapi/kambing) dari kapal *Livestock Carrier*, bukan material mati maupun cair, dengan area kandang sementara di kepala dermaga.

---

### B. Jari C — Terminal Multi-Purpose (*General Cargo* & Curah Kering Bersih)

Jari C (`228 × 570 m`) menangani kargo padat yang tidak membutuhkan silo pneumatik maupun *stacker-reclaimer* batubara:

* **Sisi Barat (`C-W1..C-W3`) — *General Cargo*, *Bag Cargo*, & *Project Cargo***
  * **Material:**
    * ***Bag Cargo*:** Beras, gula, pupuk sak, semen sak — **padat dalam kemasan karung/*jumbo bag*** di atas palet.
    * ***General Cargo* (Baja & Material Industri):** Pelat baja, *steel coil*, pipa besi, kayu olahan — **padat satuan/potongan keras** (ditumpuk di lapangan terbuka selatan Jari C).
    * ***Project / Heavy Cargo*:** Mesin industri, turbin, trafo besar, struktur baja berat — **padat berukuran besar/sangat berat**.
  * **Alur & alat:** Dibongkar dengan **2 Harbour Mobile Crane (HMC)** di sisi barat. Kargo kemasan/rentan cuaca masuk ke **2 Gudang Tertutup besar** (`TransitShed`), sedangkan barang berat/mesin diangkut dengan **Mafi Trailer** dan **SPMT** (*Self-Propelled Modular Transporter*).

* **Sisi Timur (`C-E1..C-E2`) — Curah Kering Umum Bersih (*Clean General Dry Bulk*)**
  * **Material:** Bungkil inti sawit (*PKE*), kopra, *woodchip*/biomassa, garam industri, atau biji-bijian non-serbuk.
  * **Wujud fisik:** **Padat curah kering** berupa serpihan, pelet, atau butiran bersih (tidak kotor seperti batubara dan tidak sehalus serbuk alumina yang wajib silo pneumatik).
  * **Alur & alat:** Dibongkar menggunakan **1 HMC** di sisi timur ke truk bak tertutup atau langsung ke gudang/lapangan penyimpanan Jari C.

---

### Ringkasan Perbandingan Material

| Lokasi | Sisi | Jenis Kargo | Wujud Fisik | Fasilitas Utama |
|---|---|---|---|---|
| **Jari A** | Barat | Batubara (kotor) | Padat bongkahan/butiran terbuka | 2 LLC + Conveyor + Stockpile + Stacker-Reclaimer |
| **Jari A** | Timur | Alumina / Semen | Padat serbuk halus (*powder*) | Pipa pneumatik + 4 Silo Pneumatik Tertutup |
| **Jari A** | Timur | Pupuk / *Grain* | Padat butiran/kristal sensitif air | Gudang Tertutup (*Transit Shed*) |
| **Jari A** | Utara | Ternak | Muatan hidup (*livestock*) | Kandang sementara (*pen*) |
| **Jari C** | Barat | *Bag / General / Project* | Padat karungan, baja, pipa, mesin berat | 2 HMC + 2 Gudang Tertutup + Mafi/SPMT |
| **Jari C** | Timur | Curah Kering Bersih | Padat serpihan/pelet/butiran bersih | 1 HMC + Gudang / Lapangan Terbuka |
| **Dermaga T** | Barat & Timur | **CPO, LNG, BBM** | **Cair & Gas cair** | Jetty Dolphin, Loading Arm, Pipe Rack → Tank Farm |

---

## 2. Tipe Kapal yang Bisa Masuk ke Jari A dan Jari C

Mengacu pada aturan kelayakan tambatan (`panjang dermaga ≥ 1.2 × LOA` dan `kedalaman kolam ≥ 1.1 × draft`) di `classes.js` dan `berths.js`:

### A. Jari A

| Tambatan | Spesifikasi Slot | Batas Aman Kapal | Tipe Kapal yang Bisa Masuk |
|---|---|---|---|
| **Barat (`A-W1`)** | Panjang `285 m`, Kedalaman `12 m` | `LOA ≤ 237 m`, `draft ≤ 10.9 m` | • **Coal Barge 300 ft + Tugboat** (`LOA 88–95 m`, `draft 4.5–5.5 m`, `7.500–8.500 DWT`)<br>• **Mini Bulker / Coaster** (`LOA 80–120 m`, `draft 5–8 m`, `3.000–10.000 DWT`)<br>• **Handysize Bulker** (`LOA 130–180 m`, `draft 9–10.5 m`, `10.000–40.000 DWT`)<br>• **Handymax / Supramax** muat parsial (`draft ≤ 10.9 m`, `40.000–60.000 DWT`) |
| **Timur (`A-E1`)** | Panjang `285 m`, Kedalaman `13 m` | `LOA ≤ 237 m`, `draft ≤ 11.8 m` | • **Mini Bulker / Coaster** (`3.000–10.000 DWT`)<br>• **Handysize Bulker** (`10.000–40.000 DWT`)<br>• **Handymax / Supramax** (`LOA 150–200 m`, `draft 10.5–11.8 m`, `40.000–60.000 DWT`)<br>• **Panamax Bulker** hanya jika muat sebagian / setelah *lightening* (`draft ≤ 11.8 m`) |
| **Kepala Utara (`A-H1`)** | Panjang `150 m`, Kedalaman `8 m` | `LOA ≤ 125 m`, `draft ≤ 7.27 m` | • **Livestock Carrier** kecil–menengah (`LOA 100–125 m`, `draft 6–7.2 m`) |

---

### B. Jari C

| Tambatan | Spesifikasi Slot | Batas Aman Kapal | Tipe Kapal yang Bisa Masuk |
|---|---|---|---|
| **Barat (`C-W1..W3`)** | 3 slot × `180 m` (total `570 m`), Kedalaman `11 m` | `LOA ≤ 150 m`/slot (`~200 m` jika 2 slot), `draft ≤ 10.0 m` | • **General Cargo / MPP** (`LOA 100–150 m`, `draft 6–9 m`, `5.000–20.000 DWT`)<br>• **Mini Bulker / Coaster** (`LOA 80–120 m`, `draft 5–8 m`)<br>• **Heavy Lift / Project Cargo Vessel** (`draft ≤ 10.0 m`) |
| **Timur (`C-E1..E2`)** | 2 slot × `220 m` (total `570 m`), Kedalaman `11 m` | `LOA ≤ 183 m`/slot, `draft ≤ 10.0 m` | • **General Cargo / MPP** (`5.000–20.000 DWT`)<br>• **Mini Bulker / Coaster** (`3.000–10.000 DWT`)<br>• **Handysize Bulker** muat parsial (`draft ≤ 10.0 m`) |
| **Kepala Utara (opsional)** | Lebar muka `228 m` | Ideal `LOA ≤ 140–150 m` | • **Coaster / LCT / Tongkang *Project Cargo* / OSV** (fleksibel karena HMC beroda karet bisa bergeser ke depan) |

---

### C. Ketentuan Pemanduan & Penundaan (PM 57/2015)

* Kapal **GT ≥ 500** wajib menggunakan **Pandu**.
* Pengawalan **Kapal Tunda (*Tug*)**:
  * `LOA < 70 m`: `0` tunda
  * `LOA 70–100 m`: **1 tunda** (`800–1.200 DK`)
  * `LOA 100–150 m`: **2 tunda** (`1.600–3.400 DK`)
  * `LOA 150–200 m`: **2 tunda** (`3.400–5.000 DK`)
  * `LOA 200–300 m`: **3 tunda** (`5.000–10.000 DK`)
