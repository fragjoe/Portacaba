# Panduan Utama Pembuatan Objek 3D Prosedural & Protokol QA Animasi (SOP Wajib LLM)

> **Tahap:** 1 · Bangun (+ Tahap 4–5 di dalamnya = QA) · **Untuk:** pembuat model dan agen LLM · **Diperbarui:** 2026-12-06
> **Terkait:** [Bench](bench.md) · [Uji](../2-uji/uji.md) · [Referensi](../4-referensi/README.md) · kontrak: [AGENTS.md](../../AGENTS.md)
> **Catatan penomoran:** "Tahap 1–5" di dokumen ini adalah langkah kerja satu objek, bukan tahap proyek bangun/uji/rilis.

> **STATUS DOKUMEN — ACUAN UTAMA EKSEKUSI LLM (`MUST FOLLOW`)**
> Dokumen ini adalah **Prosedur Operasional Standar (SOP) utama** yang wajib diikuti secara berurutan dari awal hingga akhir oleh setiap agen LLM saat **mencari referensi, merancang spesifikasi, menulis geometri Three.js, menganimasikan mekanisme, maupun merevisi objek 3D** di proyek **Portline**.
> Dokumen ini mengoperasionalkan aturan kontrak dasar di [AGENTS.md](../../AGENTS.md) (§1–§8b) agar pembuatan objek 3D presisi sejak percobaan pertama—baik dari segi **siluet bentuk**, **logika mekanis**, **skala manusia**, maupun **bebas glitch/tabrakan saat bergerak**.

---

## 0. Peta Urutan Kerja Wajib LLM (*End-to-End Pipeline*)

Setiap tugas pembuatan atau pengembangan objek 3D **dilarang melompat langsung ke penulisan kode**. Agen LLM wajib mengeksekusi tahapan berikut secara berurutan dan lulus setiap **Gate Check**:

```
[TAHAP 1: Cari, Kumpulkan & Kunci Referensi]
       │  ✓ Gate 1: Model OEM acuan & 4 lapis data referensi terkunci
       ▼
[TAHAP 2: Susun Blueprint & 5 Pilar Spesifikasi Pra-Kode]
       │  ✓ Gate 2: Skala, amplop sapuan, tabel pivot, invarian gerak & rute manusia tuntas
       ▼
[TAHAP 3: Konstruksi Kode Bertahap (4 Fase) + 10 Aturan Emas Three.js]
       │  ✓ Siklus animasi dummy rentang penuh langsung dipasang di port-bench
       ▼
[TAHAP 4: Kroscek Mandiri (Self-QA Visual Close-Up & Uji Kolisi)]
       │  ✓ Gate 3: Lulus 4 kamera close-up + overview warna + 0 collision
       ▼
[SELESAI / SERAHKAN KE USER] ──(jika ada masukan revisi)──▶ [TAHAP 5: Siklus Revisi Anti-Regresi]
```

*(Lihat juga **Lampiran A** untuk katalog diagnostik 12 akar masalah visual/animasi dan **Lampiran B** untuk template eksekusi cepat).*

---

## Tahap 1 — Pencarian, Pengumpulan & Penguncian Referensi (*Dari Awal Mencari Hingga Dapat*)

Ketika menerima instruksi membuat atau menyempurnakan objek 3D, langkah pertama LLM adalah **mencari referensi hingga data bentuk, ukuran, dan mekanisme geraknya benar-benar didapat** sebelum merancang struktur kode.

### 1.1 Urutan Strategi Pencarian Referensi (Lokal → Benchmark Nyata → Eksternal)

Jalankan pencarian mengikuti urutan prioritas berikut:

1. **Langkah 1A — Periksa Referensi Lokal di Repositori Terlebih Dahulu:**
   - Cek dokumen kajian & aturan teknis di folder `reports/` (`reports/*.md`, `reports/pdf/`, `reports/img/`) untuk memastikan kesesuaian kapasitas alat, tipe dermaga/kapal, dan tata letak zona pelabuhan.
   - **`reports/` hanya untuk uji kecocokan, bukan dasar memilih OEM.** Data terminal tertentu di dalamnya (misalnya Kijing) tidak boleh menjadi acuan utama bentuk atau kelas alat. Pilih benchmark dari kelas alat nyata di industri (Langkah 1B), lalu pakai `reports/` untuk menguji apakah pilihan itu muat di dermaga, kapal, dan tata letak proyek.
   - Cek folder `3D/` (`3D/optimized/`, dll.) apabila tersedia model referensi lokal. Ingat aturan mutlak [AGENTS.md §7](../../AGENTS.md): file di `3D/` **hanya untuk diukur proporsinya dan digambar ulang secara prosedural**, dilarang di-*load* saat runtime.
   - Cek builder sejenis yang sudah ada di `sims/port/models/{ships,vehicles,infra,props}/` serta palet/konstanta di `sims/port/core/style.js` (`PORT`, `SCALE_CLASS`) dan `vehicles.js` (`BOX`) agar ukuran ban, kontainer (`16.0 × 3.6 × 3.4` untuk 40 ft), *twistlock*, kabin, dan nuansa material konsisten satu sama lain.

2. **Langkah 1B — Kunci Satu Model Acuan Nyata (*Single Real-World OEM Benchmark*):**
   - Jika permintaan user masih bersifat kategori umum (misal: *"buat mobile harbor crane"*, *"buat reach stacker"*, *"buat ship unloader"*, *"buat kapal tunda"*), pilih dan tetapkan **1 seri pabrikan nyata yang spesifik** sebagai acuan tunggal (contoh: *Liebherr LHM 550*, *Konecranes Gottwald ESP.7*, *Kalmar DRG450*, *Bromma YSX45E*, *Damen ASD Tug 2813*).
   - **Jangan mencampur proporsi silang** dari beberapa seri mesin yang berbeda arsitektur tanpa alasan teknis yang jelas, karena posisi engsel silinder hidrolik dan *tail swing* tidak akan sinkron.
   - **Dasar pemilihan harus netral dari terminal tertentu.** Jika user belum menyebut OEM, ajukan 2–3 kandidat dari katalog produsen (spesifikasi publik) beserta alasan teknisnya, lalu minta user memilih sebelum lanjut ke Tahap 2. Alasan tidak boleh bersandar pada data satu terminal di `reports/`; data itu baru dipakai sesudah OEM terkunci, sebagai uji muat.

3. **Langkah 1C — Pencarian Spesifikasi Eksternal Bertarget (*Web Search / Spec Hunt*):**
   - Jika data ukuran/mekanisme belum lengkap dari file lokal, gunakan fitur pencarian web (`search_web`) atau baca dokumen referensi yang diberikan user dengan urutan kueri terarah hingga angkanya didapat:
     1. **Brosur Teknis & Tabel Dimensi:** `"<Merek & Seri> technical data brochure pdf dimensions outreach lift height"`
     2. **Gambar Ortografis / General Arrangement (GA):** `"<Merek & Seri> general arrangement drawing side front top stowed dimensions"`
     3. **Detail Sendi, Rigging & Attachment:** `"<Merek & Seri> boom pivot luffing cylinder reeving sheave"` atau `"<nama attachment> 4-bar linkage 2-rope vs 4-rope mechanism"`
     4. **Urutan Siklus Kerja & Interlock:** `"<Merek & Seri> operating sequence outrigger interlock safety"`

### 1.2 Empat Lapis Data Referensi yang Wajib Didapat

Pencarian referensi dinyatakan cukup apabila **empat lapis informasi** berikut telah terkumpul:

1. **Lapis 1 — Tampak Ortografis Multi-Sisi (*4-View Silhouette*):**
   - **Tampak samping penuh:** Posisi kerja (*deployed*) **dan** posisi lipat/jalan (*stowed*) untuk mengunci proporsi panjang, tinggi, dan sudut elevasi.
   - **Tampak depan & belakang:** Untuk mengunci lebar bodi, jarak antar ban/rel (*track/rail gauge*), offset kabin terhadap boom/tiang, dan bentang *outrigger*.
   - **Tampak atas (*top/plan view*):** Untuk melihat *tail swing radius*, posisi *counterweight*, bukaan pagar dek, dan jalur *catwalk*.
2. **Lapis 2 — Referensi Detail Mekanis, Kurva & Akses Manusia (*Close-Up Joints & Rigging*):**
   - Titik engsel utama (pangkal boom, sambungan silinder hidrolik, *slewing ring*, *4-bar linkage* pada *grab/bucket*).
   - Bentuk kurva khas (*forged hook*, *clamshell shell*, *ramshorn*, cakar *orange peel*, haluan kapal) yang wajib digambar menggunakan kurva (`ExtrudeGeometry` / `TubeGeometry`), **bukan** susunan kotak/batang lurus.
   - Jalur *wire rope* / selang hidrolik dari penggerak (*winch drum*) melewati setiap roda puli (*sheaves*) hingga ke beban, lengkap dengan pelat pelindung terbuka (*open cheek plates*).
   - Detail skala manusia: lokasi pintu kabin, tangga/anak tangga, *landing*, *handrail*, dan lampu peringatan/kerja.
3. **Lapis 3 — Lembar Data Teknis (*Spec Sheet & Kinematic Limits*):**
   - Dimensi terukur dalam meter (`L × W × H`), *working radius* (`min`–`max`), tinggi angkat di atas & di bawah dermaga, serta sudut ekstrem tiap sendi (`min`, `mid`, `max`).
   - Kecepatan operasi tiap sumbu (*hoisting, slewing, luffing, traveling*) dan mode kemudi (*normal, crab, carousel*).
4. **Lapis 4 — Urutan Gerak & Syarat Pengunci (*Motion Sequence & Interlocks*):**
   - Urutan fase operasi nyata di lapangan beserta syarat penguncinya (misal: *outrigger* wajib terangkat penuh sebelum *traveling*; roda terkunci saat *outrigger* menumpu; *twistlock* mengunci setelah *landing pin* tertekan; jumlah tali *closing* menyesuaikan *2-rope* vs *4-rope* attachment).

### 1.3 Aturan Derivasi Proporsional Saat Sub-Dimensi Mikro Tidak Tertulis

Apabila ukuran komponen sekunder (misal diameter roda puli, tebal *stringer* tangga, atau lebar *collar* silinder) tidak tertulis eksplisit di brosur pabrikan:
- Turunkan ukurannya menggunakan **rasio proporsi langsung terhadap dimensi utama (`L`, `W`, `H`)** pada gambar GA, serta gunakan **tabel fraksi tinggi manusia `H`** di [AGENTS.md §1b](../../AGENTS.md) untuk semua komponen akses manusia.
- **Dilarang mengarang angka acak** tanpa jangkar terhadap ukuran induk atau tinggi manusia `H`.

### 1.4 Gate Check 1 — Syarat Lulus Tahap Referensi

> **BERHENTI & PASTIKAN SEBELUM KE TAHAP 2:**
> - [ ] Nama seri/model OEM acuan nyata sudah ditetapkan (dan siap dicantumkan di JSDoc `// reference: ...`).
> - [ ] Angka ukuran utama posisi kerja (*deployed*) dan posisi lipat (*stowed*) sudah didapat.
> - [ ] Keempat lapis referensi (siluet 4-sisi, sendi/kurva/rigging, batas kinematika, dan urutan interlock) sudah terpetakan.

---

## Tahap 2 — Penyusunan Blueprint & Lima Pilar Spesifikasi Pra-Kode

Setelah referensi terkunci, terjemahkan data tersebut menjadi spesifikasi teknis terukur sebelum membuat atau mengedit file `.js` di `sims/port/`. Pastikan **5 Pilar Spesifikasi** berikut tuntas:

### Pilar 1 — Taksonomi Domain, Kelas Skala & Amplop Sapuan (`Domain, @scale & Swept Envelope`)
- **Lokasi File Domain:** Klasifikasikan sesuai peran fisik di [AGENTS.md §3](../../AGENTS.md):
  - Mengapung di air → `sims/port/models/ships/`
  - Bergerak di darat/rel/udara → `sims/port/models/vehicles/`
  - Infrastruktur tetap/dermaga/crane tambat → `sims/port/models/infra/`
  - Muatan lepas/prop portabel & figur pekerja → `sims/port/models/props/`
  - Jika satu objek beserta sub-sistemnya melebihi `~450–500` baris, pecah secara semantik (misal bodi utama + modul attachment terpisah), dan ekspor ulang melalui file barrel (`ships.js`, `vehicles.js`, `infra.js`, `props.js`).
- **Kelas Skala & Koordinat:** Satu skala nyata (`@scale real`, `k = 1.0`, 1 unit = 1 m, manusia 1,75 m) sesuai [AGENTS.md §1b](../../AGENTS.md); kelas `terminal` dan `gse` sudah dihapus (hanya film family yang masih memakainya). Permukaan tumpuan berada di `y = 0` (atau garis air `WATER = -4.2` untuk kapal), arah hadap utama ke **`+X`**, sisi kanan (*starboard*) ke **`+Z`**.
- **Swept Volume Maksimum:** Hitung amplop ruang maksimum saat diam, melaju, maupun berputar penuh (`R_tail`, `R_sweep` diagonal, `R_max_outreach`, lebar *stowed* vs *deployed*) agar penempatan di `port-bench` maupun `port-map` bebas senggolan.

### Pilar 2 — Palet Warna & Material Sesuai Aturan Luas (*Colour Role & Area Rule*)
- Definisikan konstanta `const PAL = {...}` di bagian atas file yang merujuk pada `PORT` (`sims/port/core/style.js`) atau `SHIP_COLORS`, lengkap dengan komentar kategori (`// ground`, `// structure`, `// livery`, `// signal`) sesuai [AGENTS.md §2](../../AGENTS.md).
- Patuhi **Aturan Luas (*Rule of Area*)**: semakin besar permukaan objek, semakin tenang/rendah saturasinya; warna mencolok (*safety yellow, orange, beacon red*) dibatasi untuk aksen/komponen kecil atau sinyal keselamatan.
- Kaca kabin wajib memakai kaca gelap buram (`M.glass`), cat dominan *matte* (`rough ≥ 0.5`), logam baja `metal ≤ 0.5`.

### Pilar 3 — Peta Hierarki `THREE.Group`, Pivot & Kontrak Cache (`Scene Graph & tpl()`)
- Pisahkan geometri statis yang digabung melalui `tpl(cacheKey, (P) => ...)` dari sub-grup bergerak (`new THREE.Group()` terpisah untuk roda, *outrigger*, bodi putar/*slewing*, boom, silinder, puli, *spreader/grab*).
- Susun catatan koordinat **pivot lokal** setiap grup relatif terhadap *parent*-nya **sekaligus** koordinat globalnya terhadap `y = 0` (`pos_lokal = pos_dunia - pos_parent`) guna mencegah kesalahan offset vertikal/horizontal.
- Pastikan `cacheKey` pada `tpl()` memuat **seluruh parameter opsi** (`color`, `variant`, `seed`, `number`, ukuran, `hullKey`) yang memengaruhi geometri atau warna.

### Pilar 4 — Invarian Kinematika & Mekanisme Penggerak
- **Silinder Hidrolik (`lookAt`):** Hitung panjang minimum $L_{\min}$ dan maksimum $L_{\max}$ pada kedua batas sudut kerja. Rasio langkah fisik silinder tunggal wajib memenuhi:
  $$\frac{L_{\max}}{L_{\min}} \le 1.80 \quad \text{dan} \quad L_{\text{barrel}} + L_{\text{rod}} - L_{\max} \ge 0.25\text{ m (overlap aman)}$$
- **Mekanisme Teleskopik:** Panjang tertanam (*engagement overlap*) saat memanjang maksimum tidak boleh nol ($\ge 0.30\text{ m}$).
- **Tali Baja / Rantai / Sabuk:** Wajib memiliki jalur kontinu dari penggerak (*winch/drum*) → puli pengarah → puli ujung → beban, menempel tepat di garis singgung jari-jari puli ($R_{\text{sheave}}$).
- **Batang Penghubung 2-Engsel (*4-Bar Linkage / Stay*):** Wajib dihitung secara vektor dinamis antar dua titik engsel, dilarang menjadi *child* statis dari salah satu komponen putar.

### Pilar 5 — Ergonomi Akses Manusia (*Human Walkthrough*) & Anchor Modular
- Semua dimensi fitur manusia mengacu pada tinggi manusia $H = 1.75\text{ m}$ dan diambil dari `HUMAN` (`core/scale.js`), bukan angka tetap:
  - Tinggi *handrail* `0.6 H` (`~1.05–1.45 m`), lebar *catwalk* `≥ 0.5 H` (`~0.90–1.20 m`), *rise* anak tangga `0.1 H` (`~0.18–0.24 m`), jarak anak tangga vertikal `0.17 H` (`~0.30–0.40 m`), tinggi pintu `1.15 H` (`~2.00–2.75 m`).
- **Audit Jejak Jalan Manusia (*Human Walkthrough*):** Harus ada jalur fisik yang logis dan tidak terputus dari tanah (`y = 0`) → tangga chassis → dek atas → tangga menara/struktur → balkon/*landing* → pintu setiap kabin.
- **Anchor Points Modular:** Sediakan objek `THREE.Object3D` khusus untuk:
  - Kamera operator (*first-person eye point*) & kamera CCTV kerja.
  - Titik *snapping* muatan / *quick-change attachment slot* beserta lampu indikator status penguncian (*Locked / Landed / Unlocked*).
  - Titik kontak tanah (`y = 0`) untuk ban dan pad tumpuan (*outrigger/cradle*).

### Gate Check 2 — Syarat Lulus Blueprint Pra-Kode

> **BERHENTI & PASTIKAN SEBELUM KE TAHAP 3:**
> - [ ] Seluruh konstanta dimensi utama sudah dirangkum ke dalam objek spesifikasi terpusat di atas file (misal `export const <NAMA>_SPEC = {...}`).
> - [ ] Pohon grup statis vs animasi, koordinat pivot lokal/dunia, serta rasio silinder & overlap teleskopik sudah dihitung tanpa konflik matematis.
> - [ ] JSDoc builder sudah memuat `@scale`, referensi acuan, dimensi utama, titik origin & arah hadap, serta kontrak nilai balik `{group, ...}`.

---

## Tahap 3 — Konstruksi Kode Bertahap (*4-Phase Build*) & 10 Aturan Emas Three.js

Saat mulai menulis kode builder, bangun objek dalam **4 fase terstruktur** (selaras [AGENTS.md §8b](../../AGENTS.md)) sembari menerapkan **10 Aturan Emas Geometri & Kinematika** di bawahnya.

### 3A. Urutan Pembuatan Kode (4 Fase Bertahap)

1. **Fase 3.1 — Kerangka Modul, Pivot & Blocking Amplop (*Blocking*):**
   - Impor helper **hanya** dari `sims/port/core/parts.js` dan `core/style.js` (tidak boleh ada import ke folder `airport-*`).
   - Susun kerangka `THREE.Group` di titik pivot yang tepat beserta volume dasar utama, ekspor dari barrel domain, dan langsung daftarkan di `sims/port/apps/1-build/port-bench/catalog/<keluarga>.js` pada koordinat bebas tabrakan ($> R_{\max} + R_{\text{tetangga}}$) berdampingan dengan figur skala manusia (`buildToyPerson({cls})`).
2. **Fase 3.2 — Siluet Utama, Dinding Tirus & Profil Kurva (*Silhouette*):**
   - Bentuk bodi utama menggunakan kotak ber-bevel (`rb`), kolom/lambung tirus menggunakan fungsi permukaan `halfW(y)`, serta komponen lengkung/tempa menggunakan `ExtrudeGeometry` atau `TubeGeometry`.
3. **Fase 3.3 — Detail Mekanis, Rigging & Akses Manusia (*Detail*):**
   - Lengkapi roda puli *open cheek plates* + tali baja singgung kontinu, sambungan silinder hidrolik ber-*collar*, tangga miring ber-*stringer* + celah pagar (*entry gap*), tangga vertikal bersangkar mengikuti `halfW(y)`, kaca gelap `M.glass`, lampu indikator, serta pelat teks/decal dengan offset anti-koplanar.
4. **Fase 3.4 — Kinematika Rentang Penuh, Interlock & Variasi (*Life*):**
   - Implementasikan fungsi penggerak/pose lengkap dengan interlock operasi, putaran roda puli, dan linkage 2-titik dinamis.
   - **Wajib sejak komit pertama:** pasang siklus animasi dummy rentang penuh di `render(t)` `port-bench` yang menyapu seluruh batas gerak (`stowed` ↔ `deployed`, `min` ↔ `mid` ↔ `max`, `slew 0°..360°`, serta pergantian *attachment* bila ada).

---

### 3B. Sepuluh Aturan Emas Geometri & Kinematika Three.js

Gunakan kesepuluh aturan teknis ini selama Fase 3.1–3.4 untuk mencegah seluruh bug visual dan mekanis:

#### Aturan 1 — Nol Bidang Koplanar (*Zero Coplanar Faces*)
Jangan pernah menumpuk dua primitif berbeda warna pada nilai batas `x`, `y`, atau `z` yang sama persis:
- **Salah:** Tiang berakhir di `y = 32.80`, kotak penutup atas berada di `y = 31.20..32.80` → *Z-fighting* berkedip di bidang atas!
- **Benar:** Hentikan tiang di `y = 31.30` sehingga tertanam (*socketed*) `0.10 m` (minimal `≥ 0.05 m`) di dalam kotak penutup `y = 31.20..32.85` tanpa menyentuh atapnya.
- Untuk pelat gambar/logo/teks (`P.print` / `P.text` / `decalMat`), selalu beri jarak keluar permukaan sebesar **`+0.015 m` s/d `+0.03 m`** agar tidak berkedip dengan dinding di belakangnya.

#### Aturan 2 — Sambungan Sadar-Bevel (*Bevel-Aware Joint & Collar*)
Helper `rb(w, h, d, r)` dan `P.bar()` memiliki sudut melengkung (*bevel*). Bevel itu pilihan, bukan kewajiban: untuk baja bersudut tajam pakai `rb(w, h, d, 0)`, `P.sharp(...)`, `P.bar(..., t, 0)` atau `box()`; aturan flensa di bawah berlaku hanya bila ada bevel. Jika silinder atau batang menempel di ujung kotak ber-bevel:
- Jangan menghentikan ujung silinder tepat di zona lengkung bevel (`H/2 - r .. H/2`).
- Tanam di bawah batas bevel, atau tembuskan silinder melewati permukaan atas sebesar `+0.05..0.10 m` lalu tutup dengan **cincin flensa (*collar/boss cap*)** berdiameter sedikit lebih lebar (`+0.05 m`) agar sambungan tampak rapi secara mekanis.

#### Aturan 3 — Komponen pada Dinding Miring/Tirus (*Surface-Conforming Placement*)
Jika kolom, menara, boom, atau lambung meruncing (*tapered*), buat fungsi bantu lebar setengah terhadap posisi, misalnya:
```js
const halfW = (y) => lerp(wBottom, wTop, clamp((y - y0) / (y1 - y0), 0, 1));
```
Gunakan `halfW(y)` untuk meletakkan:
- Rel dan anak tangga vertikal (`x = xCenter - halfW(y) - standoff`), lengkap dengan *standoff bracket* ke dinding, sangkar pengaman (*hoops*), dan *rest platform / landing*.
- Teks nomor unit / logo agar menempel sejajar kemiringan dinding (tidak tenggelam di bawah atau melayang di atas).

#### Aturan 4 — Invarian Overlap Teleskopik (*Twin Offset Beams*)
Untuk komponen yang memanjang ke dua arah berlawanan (`+Z` dan `-Z`, seperti *telescopic spreader* atau *outrigger* lurus):
1. Geser sumbu lengan `+Z` dan `-Z` secara berdampingan (*offset* di sumbu tegak lurus, misal `x = +0.52` dan `x = -0.52`) agar keduanya tidak bertabrakan/bertumpuk saat memendek penuh (`20 ft`).
2. Pastikan panjang lengan geser memenuhi:
   $$L_{\text{arm}} \ge \Delta z_{\max} + 0.30\text{ m}$$
   sehingga saat memanjang maksimum (misal `45 ft`), pangkal lengan masih tertanam minimal `0.30 m` di dalam rangka utama (tidak pernah muncul celah udara).

#### Aturan 5 — Bidang Bersih Putaran 360° (*Slewing Clearance Plane*)
Untuk setiap struktur atas yang berputar mengelilingi sumbu Y:
1. Hitung jari-jari sudut diagonal terjauh struktur atas: $R_{\text{sweep}} = \max_i \sqrt{x_i^2 + z_i^2}$.
2. Seluruh komponen *undercarriage* di dalam radius $R_{\text{sweep}}$ (pagar dek, lampu sein, puncak tangga bawah, roda) **wajib** memiliki titik tertinggi:
   $$y_{\max,\text{chassis}} \le y_{\min,\text{superstructure}} - 0.30\text{ m}$$

#### Aturan 6 — Audit Dua Ekstrem Lipatan (*Stowed vs Deployed Check*)
Komponen lipat (*outrigger, ramp kapal, folding boom, gangway, flipper*) wajib diuji secara matematis pada **dua posisi ekstrem**:
- **Saat *Deployed* (`t = 1`):** Tumpuan menyentuh `y = 0` dengan tepat; batang hidrolik masih memiliki sisa *overlap* di dalam tabung.
- **Saat *Stowed* (`t = 0`):**
  - Bagian bawah pad harus bebas di atas puncak ban (`y_pad_bottom > D_tire + 0.10 m`) atau di luar koordinat `x/z` ban dan bumper.
  - Batang krom jack harus memendek (*scale/retract*) ke dalam rumah tabung sehingga tidak mencuat menembus bagian atas lengan.
  - Tidak menghalangi anak tangga akses atau pintu kabin.

#### Aturan 7 — Anatomi Tangga Miring & Celah Pagar
Setiap tangga miring (*inclined stairs*) dilarang hanya berupa pijakan melayang:
- Wajib memiliki **2 balok samping (*stringers*)**, **anak tangga datar**, **2 *handrail* miring + tiang ujung**, **pelat *landing* atas**, serta **celah terbuka (*entry gap* selebar `~0.75 m`)** pada pagar dek tujuan di zona bebas ban & *outrigger*.

#### Aturan 8 — Puli Terbuka (*Open Cheek Plates*) & Singgung Tali Baja
Setiap kali tali baja berbelok arah:
- Gunakan sepasang **pelat pipi terbuka (*open cheek plates*)** di kiri-kanan roda puli sehingga piringan roda puli (*sheave*) terlihat menonjol keluar minimal `30–40%` diameternya (jangan disembunyikan di dalam kotak buta).
- Hitung titik awal/akhir segmen tali pada **garis singgung luar puli** (`pusat_puli + R_sheave * arah_normal`), bukan ke titik pusat poros puli.
- Putar roda puli setiap frame sebesar `rotation.z = -panjangUlurTali / R_sheave`.

#### Aturan 9 — Linkage Artikulasi Dinamis (*No Rigid-Child Struts*)
Jika sebuah batang menghubungkan bagian diam $A$ dan bagian bergerak/berputar $B$ (misalnya *4-bar linkage* pada *clamshell grab*, silinder *luffing*, *forestay* STS crane, atau lengan *loading arm*):
- **Dilarang** menaruh batang tersebut sebagai mesh statis di dalam grup $B$ (karena ujung $A$ akan ikut terangkat lepas ke udara saat $B$ berputar).
- Hitung vektor $\mathbf{d} = \mathbf{p}_B - \mathbf{p}_A$ setiap perubahan sudut, lalu perbarui posisi tengah, orientasi `quaternion.setFromUnitVectors(UP, d.clone().normalize())`, dan panjangnya (atau gunakan pasangan tabung-batang `lookAt()`).

#### Aturan 10 — Kesetiaan Siluet Bentuk Tempa/Lengkung & Interlock Operasi
- Gunakan `ExtrudeGeometry` (dari `THREE.Shape` dengan `quadraticCurveTo` / `bezierCurveTo`) atau `CatmullRomCurve3` + `TubeGeometry` untuk komponen yang ciri khas utamanya berupa kurva (kait *ramshorn*, mangkuk *clamshell*, cakar *orange peel*, paruh haluan kapal)—hindari menyusunnya dari patahan batang lurus.
- Terapkan **Interlock Logis** pada animasi: roda tidak boleh berbelok/menggelinding saat *outrigger* sedang menumpu di tanah; *twistlock* hanya mengunci setelah *landing pin* tertekan; jumlah tali *closing* otomatis menyesuaikan jenis *attachment* (`2-rope` vs `4-rope`).

---

## Tahap 4 — Protokol Kroscek Mandiri (*Self-QA*) Sebelum Diserahkan

Setiap kali selesai membangun objek baru di Tahap 3, agen LLM **WAJIB** menjalankan urutan verifikasi berikut sebelum menyerahkan hasil ke user:

### Langkah 4.1 — Build Semua Target & Pastikan Siklus Animasi Aktif
1. Pastikan objek di `sims/port/apps/1-build/port-bench/catalog/<keluarga>.js (tata letak lot bench)` memiliki jarak aman dari tetangga ($> R_{\max} + R_{\text{tetangga}}$), didampingi figur skala `buildToyPerson`, dan menjalankan siklus animasi dummy rentang penuh di `render(t)`.
2. Jalankan build lengkap:
   ```bash
   node sims/build.mjs port-bench port-look port-map port-film port-collide
   ```
   Pastikan keluarannya bersih (**`0` error** dan **`0` warning**).

### Langkah 4.2 — Render & Inspeksi Visual 4 Sudut Close-Up + 1 Overview (`sims/capture.mjs` + `read_file`)
Jangan pernah mengandalkan hitungan koordinat di kepala atau hanya melihat kamera jauh! Ambil minimal **4 tangkapan layar close-up** di `port-bench` (ditambah **1 overview warna** di `port-look`/`port-map` bila objek dipasang ke peta) menggunakan `sims/capture.mjs`, lalu **buka dan periksa setiap file gambar secara langsung dengan `read_file`**:

| Kamera Uji Wajib | Hal yang Wajib Diperiksa Secara Visual |
|---|---|
| **1. Full Shot Multi-Waktu (`--stills t1,t2,t3,t4`)** | Proporsi keseluruhan terhadap `buildToyPerson`, jarak aman terhadap objek/bangunan tetangga di bench, serta kelancaran transisi antar-fase animasi dan interlock. |
| **2. Close-Up Puncak, Kabin & Sambungan Boom** | Nol *Z-fighting* di tutup puncak, roda puli menonjol jelas & tali menempel di garis singgung puli, tangga mengikuti kemiringan struktur & nyambung ke balkon pintu kabin, silinder hidrolik tidak menabrak kabin/boom pada sudut ekstrem. |
| **3. Close-Up Undercarriage (`t_deployed` vs `t_stowed` & `slew`)** | Saat *deployed*: pad rata di `y = 0`. Saat *stowed*: pad bebas di atas ban/bumper, batang krom masuk ke tabung, ujung silinder ber-*collar* rapi pada bevel lengan, tangga bawah punya *stringer* + celah pagar & tidak terhalang *outrigger*, serta struktur atas bebas dari pagar dek saat *slew* `45°–90°`. |
| **4. Close-Up Load Attachment / Ujung Kerja (`min` vs `max`)** | Pada *spreader*: tidak bertumpuk di `20 ft` dan tidak bercelah di `45 ft`. Pada *grab/hook/cradle*: batang *4-bar linkage* tetap menyatu di kedua engsel saat membuka/menutup, kurva kait/mangkuk halus, *safety latch* rapi, dan ukuran alat pas di dudukan *cradle*. |
| **5. Overview Warna di Peta (`port-look` / `port-map`)** | Tidak ada permukaan besar yang berwarna terlalu jenuh/mencolok (sesuai *Rule of Area* [AGENTS.md §2](../../AGENTS.md)); skala tampak selaras dengan kapal/truk/dermaga di sebelahnya *(dan untuk kapal: cek juga tampak haluan, buritan, serta lunas bawah air)*. |

### Langkah 4.3 — Uji Tabrakan Dunia & Sinkronisasi CodeGraph
1. Jalankan pemeriksaan tabrakan otomatis:
   ```bash
   node sims/run-collide.mjs port-collide
   ```
   Pastikan keluarannya **`no collisions`**.
2. Jika ada file baru, pemindahan modul, atau perubahan ekspor, jalankan `codegraph sync` (bila `.codegraph/` tersedia).

### Gate Check 3 — Definition of Done (Syarat Mutlak Selesai)

> **PEKERJAAN HANYA BOLEH DISERAHKAN JIKA:**
> - [ ] Seluruh 5 target build sukses tanpa error/warning dan `port-collide` mencetak `no collisions`.
> - [ ] Gambar hasil tangkapan `capture.mjs` sudah benar-benar dilihat lewat `read_file` dan terbukti bebas *Z-fighting*, bebas komponen melayang, bebas tembus geometri pada pose *stowed* maupun *deployed*, serta proporsional terhadap skala manusia.

---

## Tahap 5 — Protokol Kroscek Ulang Saat Menerima Revisi (*Regression Loop*)

Revisi berulang umumnya terjadi karena perbaikan pada satu bagian (misal menggeser kabin, memperpanjang *outrigger*, atau mengubah sudut boom) memicu tabrakan baru di komponen tetangga atau hanya dicek pada satu pose. Setiap kali menerima permintaan revisi dari user, jalankan siklus 4 langkah ini tanpa terkecuali:

1. **Terjemahkan Revisi Menjadi Kriteria Terukur (*Pass/Fail*):**
   - Ubah masukan user menjadi angka dan kondisi spesifik (misal: *detail bentuk* → radius kurva kait/mangkuk atau jarak *standoff* tangga; *gerak animasi* → posisi pasti di `t_stowed`, `t_deployed`, `min`, `max`, dan `slew 0°/45°/90°`).
2. **Audit Dampak Silang 3 Area (*Cross-Impact Check*):**
   Setiap mengubah satu komponen di kode, periksa dampaknya terhadap 3 area tetangga:
   - **Clearance gerak:** Apakah ukuran/posisi baru menyenggol ban, pagar dek, kabin, atau struktur atas pada sudut ekstrem lainnya?
   - **Kontinuitas akses & kabel:** Apakah tangga, *catwalk*, *linkage* 2-titik, dan jalur tali baja masih tersambung utuh ke titik tumpunya?
   - **Permukaan & sambungan:** Apakah muncul bidang *coplanar* (*Z-fighting*) baru atau ujung silinder yang menembus lengkung *bevel*?
3. **Render Ulang Multi-Pose & Multi-Sudut (`sims/capture.mjs` + `read_file`):**
   - Jangan hanya memotret sudut tempat bug lama muncul. Ambil ulang gambar **sudut temuan lama (bukti perbaikan)** + **sudut pose ekstrem terkait** (`stowed` vs `deployed`, `min` vs `max`, serta tampak depan/samping/atas bila menyangkut siluet), lalu periksa langsung dengan `read_file`.
4. **Perbarui Katalog Anti-Pattern Bila Ditemukan Pola Baru:**
   - Jika ditemukan akar masalah teknis baru yang berpotensi berulang pada pembuatan objek berikutnya, catat ke dalam **Lampiran A** atau tambahkan ke aturan teknis **Tahap 3B**.

---

## Lampiran A — Katalog Diagnostik 12 Anti-Pattern & Akar Masalah (Studi Kasus MHC)

Tabel rujukan cepat ini memetakan temuan cacat visual/mekanis nyata dari iterasi pengembangan **Mobile Harbor Crane (MHC)** ke akar masalah teknis di kode beserta aturan emas pencegahannya:

| No | Gejala / Temuan pada Review Visual | Akar Masalah Teknis (*Root Cause*) | Rujukan Pencegahan Wajib |
|---|---|---|---|
| **1** | Objek bertabrakan dengan bangunan di sebelahnya pada `port-bench` | Penempatan hanya mengecek titik pusat `(x, z)`, tanpa menghitung radius ekor (*tail swing*) dan jangkauan boom terhadap *bounding box* tetangga. | **Tahap 2 Pilar 1** — Audit Amplop Sapuan (*Swept Envelope*) sebelum menentukan koordinat. |
| **2** | *Glitch* berkedip (*flickering*) di puncak menara saat kamera berputar | **Coplanar Z-Fighting**: permukaan atas tiang kuning dan kotak hitam *crosshead* berakhir tepat di bidang `y = 32.80` yang sama. | **Aturan Emas 1** — Tanamkan (*socket*) bagian bawah ke dalam topi penutup dengan selisih `≥ 0.05 m`. |
| **3** | Bug gerak baru ketahuan belakangan karena model awalnya diam | Model ditaruh statis di bench saat pertama dibuat sehingga cacat pada batas ekstrem gerak tidak langsung terlihat. | **Tahap 3 Fase 3.4** — Siklus animasi dummy rentang penuh wajib aktif sejak komit pertama di `port-bench`. |
| **4** | Ujung *telescopic spreader* tembus/bertumpuk di `20 ft`, lalu putus bercelah di `45 ft` | Dua lengan geser berada di sumbu `x = 0` yang sama dan pangkal dalamnya terlalu pendek terhadap langkah maksimum `Δz = 3.828 m`. | **Aturan Emas 4** — *Twin-Offset Beams* & overlap lengan $L_{\text{arm}} \ge \Delta z_{\max} + 0.30\text{ m}$. |
| **5** | Tangga menara tenggelam di bagian bawah dan melayang di bagian atas | Tangga dipasang vertikal lurus (`x = konstan`) pada menara yang dindingnya miring/tirus (*tapered*). | **Aturan Emas 3** — Penempelan mengikuti fungsi permukaan `halfW(y)` + *standoff*, sangkar, dan *landing*. |
| **6** | Posisi kabin operator tidak nyambung dengan jalur tangga | Kabin ditaruh di tengah depan tanpa balkon penghubung dari tangga dan terhalang pangkal boom. | **Tahap 2 Pilar 5** — Audit *Human Walkthrough* utuh dari `y = 0` sampai pintu setiap kabin. |
| **7** | Pad *outrigger* menabrak ban & batang krom mencuat saat terlipat | Geometri hanya diuji saat *deployed* (`y = 0`), belum diuji saat *stowed* (`t = 0`), dan panjang batang piston statis melebihi rumah silinder. | **Aturan Emas 6** — Uji matematis & visual dua ekstrem (*Stowed vs Deployed*) + retraksi batang dinamis. |
| **8** | Silinder jack "mengintip" menembus lengkungan sudut lengan | Tepi silinder berhenti tanggung tepat di area lengkung *bevel* milik `rb()` / `P.bar()`. | **Aturan Emas 2** — Tanam di bawah bevel atau tembuskan lalu tutup dengan cincin flensa (*collar cap*). |
| **9** | Bodi ruang mesin menabrak pagar dek chassis saat *slewing* | Aman pada `slew = 0°`, tetapi sudut diagonal ruang mesin ($R = \sqrt{x^2 + z^2}$) menyapu area pagar pada `slew = 45°–90°`. | **Aturan Emas 5** — *Slewing Clearance Plane*: tinggi objek chassis di dalam $R_{\text{sweep}}$ wajib $\le y_{\min,\text{atas}} - 0.30\text{ m}$. |
| **10** | Anak tangga chassis melayang, menabrak ban & *outrigger* terlipat | Anak tangga dibuat tanpa balok *stringer* miring, tanpa celah masuk di pagar atas, dan ditaruh di zona gerak ban/*outrigger*. | **Aturan Emas 7** — Anatomi tangga lengkap + *entry gap* pagar di zona mati bebas ban & *outrigger*. |
| **11** | Tali baja menembus kotak tertutup tanpa roda puli | Roda puli (*sheaves*) tersembunyi di dalam kotak buta dan jalur tali dari *winch drum* belum tersambung pada garis singgungnya. | **Aturan Emas 8** — Kontinuitas jalur tali singgung $R_{\text{sheave}}$ & *Open Cheek-Plate Sheaves* yang ikut berputar. |
| **12** | Batang *clamshell grab* mencuat ke udara & bentuk kait/cakar kaku | Batang penghubung dijadikan *child* kaku dari rahang putar (bukan *4-bar linkage*), dan bentuk organik digambar memakai kotak/batang lurus. | **Aturan Emas 9 & 10** — Linkage vektor dinamis 2-titik & profil kurva (`ExtrudeGeometry` / `TubeGeometry`). |

---

## Lampiran B — Template Eksekusi Cepat untuk Pembuatan Objek Baru

Gunakan ceklis singkat yang sejajar dengan **Tahap 1 s/d Tahap 5** ini sebagai panduan kerja setiap kali LLM mulai membangun objek 3D baru:

```markdown
Target Objek: [NAMA OBJEK] — Acuan OEM Nyata: [MEREK & SERI SPESIFIK]

1. [Tahap 1 — Riset & Kunci Referensi]
   - Cek dokumen lokal (`reports/`, `3D/`, builder sejenis di `sims/port/models/`).
   - Cari & kunci 4 lapis referensi model OEM acuan: 4-view (stowed & deployed), detail sendi/kurva/rigging/akses manusia, tabel dimensi & batas sudut spec sheet, serta urutan gerak & interlock.

2. [Tahap 2 — Blueprint & 5 Pilar Spesifikasi]
   - Domain folder & barrel export, `@scale real`, y-up, tumpuan di `y = 0` (`WATER` untuk kapal), hadap `+x`, palet `PAL` sesuai Rule of Area.
   - Tabel dimensi `<OBJ>_SPEC`, radius sapuan `R_sweep`, hierarki `tpl(cacheKey)` statis vs `THREE.Group` animasi (koordinat pivot lokal & dunia).
   - Invarian langkah silinder (`L_max/L_min <= 1.80`, overlap `>= 0.25 m`), overlap teleskopik (`>= 0.30 m`), jalur tali singgung puli, linkage 2-titik, serta rute Human Walkthrough dari `y = 0` ke pintu kabin + anchor modular.

3. [Tahap 3 — Konstruksi 4-Fase & 10 Aturan Emas]
   - Bangun bertahap: (3.1) Blocking + `buildToyPerson` di `port-bench` -> (3.2) Siluet `rb`, `halfW(y)` & kurva `ExtrudeGeometry`/`TubeGeometry` -> (3.3) Puli terbuka, collar bevel, tangga ber-stringer + entry gap, nol bidang koplanar -> (3.4) Siklus animasi dummy rentang penuh & interlock.

4. [Tahap 4 — Self-QA Visual & Kolisi]
   - Build 5 target (`0` error/warning), ambil & periksa langsung (`read_file`) 4 close-up (`full multi-waktu`, `puncak/kabin/boom`, `undercarriage stowed vs deployed + slew`, `attachment min vs max`) + overview warna, serta pastikan `run-collide.mjs port-collide` menghasilkan `no collisions`.

5. [Tahap 5 — Siklus Revisi Anti-Regresi (bila ada masukan)]
   - Ubah revisi jadi kriteria terukur, audit dampak silang 3 area (clearance, akses/kabel, koplanar/bevel), dan render ulang semua pose ekstrem terkait.
```
