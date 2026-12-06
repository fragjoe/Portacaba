# Referensi Terkunci — Grab Ship Unloader

**OEM terkunci (Mode B):** Konecranes AGD (Advanced Grab Drive) Grab Unloader — gantry rope-trolley, rail-mounted, boom waterside dapat diangkat (raise-and-lower), tanpa trolley traverse terpisah dan tanpa trolley kompensasi.
**Kelas ukuran dipakai:** Kelas 1 (terkecil dari 3 kelas): outreach **30–33 m**, rail span **11–20 m**, backreach **0–20 m**.
**Target kapal:** Supramax ~190 × 32 × 11 m (sudah ada di repo, `buildToyBulkCarrier`).

> **Status jujur di muka:** Brosur PDF resmi Konecranes berhasil DIUNDUH (`konecranes_brochure_agd_grab_unloader_2014_en_vfinal_0.pdf`, link ditemukan via halaman resmi `d7.konecranes.com/resources/brochures`), tetapi isinya **tidak bisa diekstrak sebagai teks**. Pada percobaan kedua ini dikonfirmasi ulang: environment **tidak punya Python** (`python3`/`python`/`py` semuanya mengarah ke stub Windows Store, tidak ada interpreter nyata), jadi rute ekstraksi gambar-embedded PDF via PyMuPDF (`fitz`)/`pypdf` **tidak bisa dicoba sama sekali** (bukan "dicoba dan gagal", tapi "tidak tersedia di environment ini"). Sebagai gantinya, Lapis 1 dan Lapis 4 ditutup lewat **foto proyek nyata (bukan PDF)** dan **regulasi/katalog OEM lain sekelas**, lihat di bawah.

---

## Lapis 1 — Siluet 4 Sisi (Stowed & Deployed) — **SEBAGIAN LENGKAP (upgrade dari percobaan sebelumnya)**

**AGD-spesifik, foto nyata, resmi dari Konecranes (bukan PDF brosur):**

- Sumber: halaman studi kasus resmi Konecranes, *"Drive retrofit and digital upgrade for Konecranes AGD grab unloaders in Bristol"* — `https://konecranes.com/discover/drive-retrofit-and-digital-upgrade-for-konecranes-agd-grab-unloaders-in-bristol`. Caption asli: **"Photo courtesy of Bristol Port, United Kingdom"**; alt text: "Konecranes AGD grab unloader in Bristol Port." Gambar diunduh dan dibuka langsung (`bristol_ports_agd_extended_banner.png`, resolusi asli ditemukan di `.../2024-04/bristol_ports_agd_extended_banner.png`) — **berhasil dilihat sebagai gambar**, bukan dugaan dari alt-text.
- **Yang terlihat di foto (dua unit AGD berdampingan, membongkar bulk carrier "ELENA VE", posisi *deployed/bekerja*, sudut 3/4 dari laut):**
  - Portal berkaki-A (lattice, dicat merah) berdiri straddling rel di tepi dermaga; dua kaki depan dan dua kaki belakang membentuk bentuk "A" yang menyempit ke puncak.
  - Di puncak portal ada struktur segitiga kecil (titik pivot boom + bracing), dengan tiang ramping tambahan naik lebih tinggi lagi (kemungkinan tiang lampu/anemometer), bukan kabin slewing besar seperti STS.
  - Dari puncak portal, **boom waterside menjulur miring ke bawah** menuju kapal — konsisten dengan deskripsi tekstual "raise-and-lower boom" di Lapis 2/3: pada foto ini boom dalam posisi *diturunkan/deployed* karena ujungnya berada rendah, dekat palka kapal.
  - Di sisi bawah boom terlihat **lintasan/rel trolley** dan jalur tali tergantung lurus ke bawah menuju grab yang berada di atas palka kapal (grab tidak terlihat jelas karena tersamar bayangan palka, tapi posisi talinya jelas vertikal, bukan menyudut — konsisten dengan trolley "free-running" yang diam relatif terhadap boom saat hoist/close bekerja).
  - Ada **catwalk/jembatan berpagar** di sepanjang bagian bawah boom (akses manusia untuk perawatan sheave), sesuai aturan fraksi-`H` (handrail, lebar jalan).
  - Boom landside (ke arah gudang/silo darat) lebih pendek dan lebih datar dibanding boom waterside — dua lengan tidak simetris, konsisten dengan arsitektur "outreach besar waterside, backreach lebih pendek darat" dari Lapis 3.
  - Latar belakang: gudang/bunker curah besar (menegaskan fungsi unloader curah), dermaga beton, bollard.
- **Keterbatasan foto ini:** sudut 3/4 dari air, bukan tampak-depan murni atau tampak-samping murni; tidak menunjukkan portal dari sisi darat/belakang; **tidak menunjukkan posisi *stowed* (boom terangkat penuh)** — AGD di foto ini sedang bekerja, bukan parkir/transit. Jadi siluet *deployed* 3/4 → **cukup terkunci (AGD-spesifik)**; siluet *stowed* dan tampak depan/belakang murni → **masih estimasi**.

**Referensi arsitektur generik kelas sama (rope-trolley, boom raise-lower, portal berkaki-A, rail-mounted), bukan AGD, dipakai untuk melengkapi sudut yang tidak ada di foto Bristol:**

- **TAKRAF GSU (Grab-type Ship Unloader)**, arsitektur yang menurut TAKRAF sendiri (`https://takraf.com/product/ship-unloaders`) punya **"raise-and-lower seaborne arm"** — deskripsi verbal yang sama persis dengan AGD. Dua foto diunduh dan dilihat langsung:
  - **TAKRAF di Meksiko** (`csm_Ship-unloading-in-operation-in-Mexico...jpg`, 2.000 t/jam per unit): tampak **samping** jelas dari unit darat (bukan dipasang di kapal) — kaki A-frame lattice, kolom pivot vertikal di tengah, boom horizontal menjulur ke arah konveyor darat dengan kabin/rumah mesin kotak di dasar kolom, lengan pendek kedua menjulur ke arah berlawanan. Ini memberi proporsi **tinggi-kolom vs panjang-boom** untuk kelas crane sejenis, meski warna (kuning) dan merek beda.
  - **TAKRAF/BHEL di Bangladesh** (`csm_TAKRAF-3x1700th...Bangladesh...jpg`, batubara & limestone, rail-mounted eksplisit di nama file): tampak **depan/muka** jelas, tiga unit berjajar di dermaga membongkar kapal — kaki portal berkaki-A straddling rel terlihat penuh dari ujung ke ujung, dengan kabin kotak di puncak kolom dan boom menjulur mendatar lalu menurun landai ke arah kapal, trolley terlihat sebagai kotak kecil di bawah boom. Foto ini **mengisi sudut tampak-depan murni** yang tidak ada di foto Bristol.
- **Catatan jujur:** kedua foto TAKRAF ini **BUKAN Konecranes AGD** — proporsi detail (lebar kaki, rasio tinggi-kolom terhadap outreach, bentuk kabin) bisa berbeda dari AGD yang sebenarnya. Dipakai **hanya untuk mengisi sudut siluet yang hilang** (tampak depan, proporsi kolom-vs-boom), bukan sebagai pengganti ukuran AGD. Ini harus ditandai eksplisit di JSDoc builder sebagai *"proporsi siluet depan dari arsitektur rope-trolley-boom-raise generik (acuan: TAKRAF GSU), bukan dari foto AGD; sudut 3/4 deployed memang dari AGD (Bristol Port, sumber Konecranes)"*.

**Masih belum terkunci setelah percobaan ini:**
- Sudut elevasi boom numerik saat stowed vs deployed (foto hanya menunjukkan kualitatif "miring ke bawah saat bekerja", tanpa derajat).
- Siluet posisi *stowed* (boom terangkat penuh untuk transit/badai) — tidak ditemukan foto AGD maupun TAKRAF dalam posisi ini.
- Tampak atas (plan view) dan bentuk counterweight portal.
- **Implikasi untuk Tahap 2:** proporsi siluet deployed (sudut boom turun, rasio tinggi portal/outreach) sekarang punya **dua jangkar bergambar**: (a) AGD Bristol untuk postur kerja dan detail catwalk/trolley-rail, (b) TAKRAF generik untuk tampak depan dan rasio kolom. Posisi *stowed* tetap harus diturunkan sebagai estimasi (misal: boom dirotasi ke elevasi lebih tinggi dari posisi kerja, ditandai jelas sebagai asumsi, bukan diukur).

## Lapis 2 — Detail Mekanis, Rigging & Akses Manusia — **SEBAGIAN (verbal, tanpa gambar close-up)**

Deskripsi mekanisme yang berhasil dikumpulkan (semua verbal/tekstual, tanpa foto/diagram sambungan close-up; catwalk & jalur tali terlihat dari jauh di foto Lapis 1 tapi tidak cukup detail untuk sambungan sheave):

| Detail | Keterangan | Sumber |
|---|---|---|
| Sistem winch | **4 winch terpisah tapi identik** untuk tali grab (bukan 1 winch + sheave share) | bulkmaterialsinternational.com (artikel "Konecranes advances on the grab front") |
| Trolley | **Free-running trolley**, tanpa mesin traverse trolley terpisah, tanpa tali traverse, tanpa trolley kompensasi (trolley bergerak akibat reaksi tali hoist/close, bukan motor traverse khusus) | d7.konecranes.com/node/155301; brosur katalog DirectIndustry/NauticExpo (ringkasan pencarian); dikonfirmasi kualitatif oleh foto Bristol (tali tergantung lurus vertikal ke grab, bukan menyudut) |
| Reeving | Total panjang tali & jumlah puli diklaim "~setengah" (DirectIndustry) atau "60% lebih sedikit" (NauticExpo) dari desain unloader konvensional — **dua sumber tidak sepakat soal angka persisnya**, hanya sepakat arah "jauh lebih sedikit" | pdf.directindustry.com vs pdf.nauticexpo.com (ringkasan pencarian, tidak terbaca penuh) |
| Monitoring beban | Load cell dipasang di sheave tali pada boom dan main girder | drycargomag.com |
| Boom waterside | Dapat diangkat (raise-and-lower) untuk mengubah backreach/clearance saat kapal sandar/lepas; **dikonfirmasi visual** pada foto Bristol (boom waterside terlihat miring turun saat bekerja) | kandidat.md (ringkasan Mode A) + foto Bristol Port (Lapis 1) |
| Akses manusia (catwalk boom) | Terlihat jembatan/catwalk berpagar sepanjang sisi bawah boom pada foto Bristol — bukan ukuran, hanya konfirmasi keberadaan fitur | Foto Bristol Port (Lapis 1) |
| Akses manusia (kabin, tangga portal) | **Tidak ditemukan** angka atau foto close-up kabin/tangga AGD | — |

**Implikasi:** Lapis 2 untuk kurva kait/mangkuk grab bisa dipinjam langsung dari `buildClamshellAttachment` (`infra/mhc-attachments.js`, grab 4-rope 38 m³) yang sudah ada dan sudah memenuhi Aturan Emas 9–10 (linkage dinamis + kurva). Jalur tali (winch → sheave boom → sheave trolley → grab) harus digambar mengikuti Aturan Emas 8, dengan **4 jalur tali independen** (bukan 2) sesuai temuan "4 winch terpisah" di atas. Catwalk boom sekarang punya konfirmasi visual keberadaannya (meski bukan ukuran), jadi tidak perlu lagi dianggap murni asumsi — cukup diturunkan dari tabel fraksi `H` untuk lebar/pagar (AGENTS.md §1b).

## Lapis 3 — Spec Sheet & Batas Kinematika — **Angka terkumpul, sumber sekunder (bukan brosur primer terbaca)**

| Parameter | Nilai | Sumber | Catatan |
|---|---|---|---|
| Outreach (kelas kecil) | 30–33 m | kandidat.md (ringkasan brosur AGD 3-kelas) | Dikonfirmasi silang: NauticExpo sebut 30–45 m (gabungan lintas kelas), press release 2008 sebut 30–50 m (gabungan 3 kelas) — **30–33 m dipilih sebagai kelas kecil spesifik** |
| Rail span (gauge, kelas kecil) | 11–20 m | kandidat.md (ringkasan brosur AGD 3-kelas) | Konsisten dengan `reports/Rancangan pelabuhan multi terminal.md` baris 136: "Rail span 11–30 m" (gabungan 3 kelas, sumber sama/link brosur yang sama — **bukan konfirmasi independen**) |
| Backreach (kelas kecil) | 0–20 m | kandidat.md (ringkasan brosur AGD 3-kelas) | NauticExpo sebut 0–20 m juga (cocok) |
| Lifting capacity (grab) | 16–65 t standar, hingga 100 t opsional | ThomasNet (press release 2008), CraneHotLine, NauticExpo — **3 sumber independen sepakat pada 16–65 t** | Nippon Steel Yawata beli unit 80 t (drycargomag.com) — konsisten dengan opsi "hingga 100 t" |
| Unloading capacity | hingga 3.000 t/jam | ThomasNet, CraneHotLine, Nippon Steel case (3.000 tph) — 3 sumber sepakat | — |
| Hoisting/closing/trolley speed | 180 m/menit | NauticExpo (satu-satunya sumber ditemukan) | **Belum terkonfirmasi silang**, tandai perlu verifikasi |
| Gantry (travel) speed | 20–30 m/menit | NauticExpo (satu-satunya sumber ditemukan) | **Belum terkonfirmasi silang** |
| Konsumsi energi | 0,27 kWh/ton bongkar | drycargomag.com | Dibandingkan CSU bucket-chain (+50%) dan CSU screw (+200%) — relevan untuk deskripsi JSDoc, tidak untuk geometri |
| Ketersediaan (uptime) | hingga 99% | drycargomag.com | Konteks operasional, bukan geometri |
| Lift height (di atas/di bawah rel) | **Tidak ditemukan** | — | **Gap** — harus diturunkan (Langkah 1.3) dari rasio terhadap kapal sasaran: kebutuhan lift height ≈ tinggi freeboard kapal kosong + tinggi hopper darat + clearance; **estimasi, bukan ukuran pabrikan** |
| Sudut elevasi boom (stowed vs deployed) | **Tidak ditemukan sebagai angka**; kualitatif terkonfirmasi (lihat Lapis 1) | Foto Bristol Port (kualitatif) | **Gap angka** — turunkan dari rasio outreach/backreach terhadap panjang boom pada builder sejenis `buildToyLevelLuffingCrane`, tandai estimasi |

**Angka turunan (Langkah 1.3, wajib ditandai):**
- **Rail span kerja dipilih = 14 m** (titik tengah rentang 11–20 m), dipilih karena harus ≥ (lebar Supramax 32 m dibagi dua sisi kaki portal + clearance operasional) dan masih di dalam rentang kelas kecil. *Ini keputusan desain, bukan angka pabrikan tunggal — ditandai derivasi.*
- **Outreach kerja dipilih = 32 m** (ujung atas rentang 30–33 m), dipilih agar ≥ setengah lebar kapal (16 m) + overlap hatch — mengikuti logika umum ship unloader (outreach harus mencakup dari sisi rel ke tengah/jauh hatch kapal). *Derivasi dari hubungan outreach vs lebar kapal, bukan dari brosur.*
- **Lift height di atas rel (estimasi)** ≈ freeboard kosong kapal (freeboard Supramax ~F dari `buildToyBulkCarrier`, perlu dibaca dari builder) + tinggi boom terangkat. **Belum dihitung angka final** — ini pekerjaan Tahap 2, dicatat di sini sebagai gap yang harus diisi sebelum blueprint.
- **Panjang portal (gantry sill beam) & tinggi portal** tidak ada di brosur manapun yang terbaca; harus diturunkan dari rasio terhadap rail span menggunakan proporsi builder sejenis (`buildToyLevelLuffingCrane`) dan **sekarang juga dari rasio visual foto TAKRAF Meksiko** (kolom-vs-boom) sebagai jangkar sekunder kedua, ditandai estimasi eksplisit di JSDoc builder nanti.

## Lapis 4 — Urutan Gerak & Interlock — **SEBAGIAN (upgrade: ada jangkar regulasi generik bersumber jelas)**

**AGD-spesifik (verbal, tanpa perubahan dari percobaan sebelumnya):**

| Temuan | Sumber |
|---|---|
| Mode otomatis dengan atau tanpa slewing boom untuk discharge | drycargomag.com |
| Mode khusus: grab diturunkan & dibuka tepat di atas hopper (mengurangi debu/tumpahan) | drycargomag.com |
| Kontrol membuka grab dengan cara yang sama setiap siklus (mengurangi variasi operator) | drycargomag.com |

**Generik-kelas, dengan sumber tertulis nyata (bukan AGD, tapi berlaku untuk semua gantry crane rel termasuk grab unloader rail-mounted) — ditemukan di percobaan ini:**

| Temuan | Sumber | Status |
|---|---|---|
| Crane rel luar ruangan **wajib** punya alat pendeteksi angin yang memberi peringatan pada **warning speed** dan menghentikan kerja/mengamankan crane pada **shutdown speed**; ambang angka kecepatan ditentukan pabrikan, bukan oleh regulasi | 29 CFR 1917.45(g)(3), teks resmi via `law.cornell.edu/cfr/text/29/1917.45` | **Regulasi AS nyata, generik untuk semua crane portal/bridge rel** — bukan spesifik AGD |
| Pada **warning speed**: gantry travel harus berhenti, crane disiapkan untuk shutdown | 29 CFR 1917.45(g)(4)(i) | Sama seperti di atas |
| Pada **shutdown speed**: bagian crane yang membentang/sebagian membentang di atas kapal (mis. boom waterside) harus digerakkan menjauh dari kapal bila aman, lalu **crane harus diamankan terhadap travel menggunakan semua cara pengamanan yang tersedia** | 29 CFR 1917.45(g)(4)(ii) | Sama seperti di atas — ini jangkar tertulis terbaik yang ditemukan untuk urutan "boom clear dulu, baru secure/travel-lock" |
| Storm pin (pin pengaman vertikal di bawah tiap kaki crane, masuk ke soket di dermaga) **harus diinterlock dengan gerakan travel**, sehingga crane hanya bisa bergerak saat pin dilepas | Ringkasan industri (ditemukan via pencarian web, sumber *Port Technology International* PT42-062 dan panduan vendor crane rel — PDF sumber asli tidak berhasil diambil langsung oleh alat fetch di sesi ini, jadi ini **ringkasan sekunder**, bukan kutipan langsung dari PDF) | Generik-kelas, **sumber sekunder** (lebih lemah dari baris 29 CFR di atas) |
| Rail clamp = rem parkir (dipasang setelah crane berhenti, untuk parkir antar-operasi normal); storm pin/anchor = pengaman badai (harus menahan beban angin), **beda fungsi** meski sering disebut bersamaan | Ringkasan industri yang sama | Generik-kelas, sumber sekunder |
| **Tidak ditemukan untuk AGD maupun generik**: urutan pasti boom-raise sebelum gantry travel normal (bukan saat badai), syarat trolley-lock sebelum boom bergerak, jumlah tali closing vs hoist pada grab 4-rope AGD secara spesifik | — | Gap tetap terbuka |

**Implikasi untuk Tahap 3 Fase 3.4:** interlock yang **bisa dikutip dengan sumber tertulis nyata** (29 CFR 1917.45) adalah: (1) peringatan angin → berhenti travel → siap shutdown; (2) ambang kedua → bagian crane yang membentangi kapal digerakkan menjauh dulu → baru diamankan/di-lock terhadap travel dengan segala cara yang tersedia. Ini **cukup kuat untuk dipakai sebagai interlock badai/parkir generik kelas gantry-rel**, dan harus ditandai di JSDoc builder sebagai *"interlock badai mengikuti praktik regulasi AS untuk crane portal/bridge rel (29 CFR 1917.45), bukan spesifikasi AGD yang dikonfirmasi Konecranes"*. Interlock operasional harian (boom-raise sebelum travel normal, trolley-lock) **tetap tidak ditemukan** di sumber manapun dan tetap harus diasumsikan dari praktik umum (boom waterside wajib terangkat/menjauh dari kapal sebelum portal travel di rel, sejalan dengan logika 1917.45(g)(4)(ii) di atas meski pasal itu ditulis untuk konteks badai bukan travel harian) — **asumsi teknik, bukan spesifikasi terkonfirmasi**.

---

## Uji Kecocokan dengan `reports/` (Langkah 1C lanjutan — uji muat, bukan dasar pemilihan)

Sumber: `reports/Rancangan pelabuhan multi terminal.md` §"Terminal curah kering" dan §3.2, `reports/Aturan kapal, dermaga, dan alat.md`.

- **Kapal:** Supramax Portline 190 × 32 × 11 m sudah ada (`buildToyBulkCarrier`), masuk kelas Handymax/Supramax (150–200 m, lebar 30–32,3 m, draft 10,5–12 m) — cocok dengan AGD kelas kecil yang dirancang untuk kapal kelas menengah (bukan Capesize).
- **Dermaga:** laporan merekomendasikan berth curah kering ±230–260 m pada kedalaman −12 s.d. −13 m untuk Supramax 190×32×11; dengan aturan kedalaman ≥1,1×T, draft 11 m butuh ≥−12,1 m — **cocok** dengan rekomendasi −12 s.d. −13 m.
- **Rail span vs lebar kapal:** AGD kelas kecil rail span 11–20 m dan outreach 30–33 m. Lebar kapal 32 m berarti outreach harus mencakup dari rel (yang ditempatkan di tepi dermaga, biasanya offset dari sisi kapal) ke titik terjauh hatch; outreach 30–33 m secara umum cukup untuk kapal lebar 32 m bila rel ditempatkan dekat tepi dermaga dengan sedikit backreach untuk sisi darat (0–20 m backreach tersedia untuk hopper/conveyor darat). **Muat**, selama rail span dipilih di ujung bawah rentang (≈11–14 m, bukan 20 m) agar portal tidak terlalu lebar untuk dermaga tunggal.
- **Kapasitas vs kebutuhan FS:** laporan (FS Kijing) menyebut unloader 400 t/jam; AGD punya rentang kapasitas jauh lebih luas (hingga 3.000 t/jam tergantung konfigurasi grab/winch), jadi **400 t/jam ada di dalam rentang yang bisa dicapai AGD kelas kecil** — tidak perlu kelas yang lebih besar.
- **Rail span vs "Grab ship unloader" entri FS lama:** `reports/Rancangan pelabuhan multi terminal.md` baris 136 sudah mencatat "Rail span 11–30 m, outreach 30–50 m" dari link brosur AGD yang sama — ini **bukan sumber independen baru**, hanya konfirmasi bahwa catatan lama di repo konsisten dengan ringkasan Mode A di `kandidat.md`.

**Simpulan uji muat:** Kelas 1 AGD (outreach 30–33 m, rail span 11–20 m, backreach 0–20 m) **muat** untuk dermaga dan kapal Supramax proyek ini, dengan catatan rail span kerja sebaiknya dipilih di ujung bawah rentang (lihat angka turunan Lapis 3).

---

## Gate 1 — Ceklis Kelulusan

- [x] Nama seri OEM acuan nyata sudah ditetapkan: **Konecranes AGD, Kelas 1**.
- [x] Angka ukuran utama *deployed* (outreach 30–33 m, rail span 11–20 m, backreach 0–20 m, kapasitas grab 16–65 t, kapasitas bongkar hingga 3.000 t/jam) sudah didapat dari sumber sekunder yang saling mengonfirmasi.
- [ ] **Lapis 1 (siluet 4 sisi stowed & deployed) MASIH SEBAGIAN** — sekarang ada foto nyata AGD (deployed, 3/4, Bristol Port, sumber Konecranes resmi) + foto generik-kelas TAKRAF (tampak depan & samping) untuk mengisi sudut yang hilang. **Masih kurang:** posisi *stowed*, tampak atas, angka derajat elevasi boom, dan detail AGD dari sudut depan/belakang murni.
- [ ] **Lapis 2 (sendi/kurva/rigging) BELUM lengkap** — hanya deskripsi verbal (4 winch independen, free-running trolley, no traverse rope), kini dengan konfirmasi visual kualitatif (catwalk ada, tali vertikal) dari foto Bristol; tidak ada foto/diagram close-up titik pivot boom atau sambungan sheave; kurva grab dipinjam dari `buildClamshellAttachment` yang sudah ada.
- [x] **Lapis 3 (spec sheet & batas kinematika) cukup lengkap** untuk angka utama (outreach, rail span, backreach, kapasitas), dengan **gap pada lift height dan sudut elevasi boom** yang ditandai sebagai angka turunan/estimasi, bukan diukur dari brosur.
- [ ] **Lapis 4 (urutan gerak & interlock) MASIH SEBAGIAN** — mode discharge/anti-debu AGD-spesifik tetap hanya verbal; **sekarang ada jangkar regulasi tertulis nyata (29 CFR 1917.45)** untuk interlock badai/parkir generik kelas gantry-rel (peringatan angin → stop travel → boom clear dari kapal → secure dengan segala cara). Interlock operasional harian (boom-raise sebelum travel normal, trolley-lock) **tetap tidak ditemukan** dan tetap asumsi teknik.

**Kesimpulan:** Gate 1 **belum lulus penuh**, tapi Lapis 1 dan Lapis 4 **membaik secara nyata** dibanding percobaan sebelumnya: Lapis 1 kini punya foto AGD asli (bukan nol foto) plus foto generik-kelas untuk sudut yang hilang; Lapis 4 kini punya satu jangkar regulasi tertulis yang bisa dikutip (bukan murni asumsi tanpa sumber). Builder Tahap 3 nanti **wajib** tetap menandai: (a) siluet *stowed*, tampak-atas, dan sudut derajat boom sebagai "estimasi, tidak ada foto AGD untuk posisi ini"; (b) proporsi tampak-depan dan rasio kolom-boom sebagai "dari TAKRAF GSU (arsitektur generik sekelas), bukan AGD"; (c) interlock badai/parkir sebagai "mengikuti 29 CFR 1917.45 (regulasi AS untuk crane rel, generik), bukan spesifikasi Konecranes AGD yang dikonfirmasi"; (d) interlock operasional harian (boom-raise sebelum travel normal) sebagai "asumsi teknik umum, tidak ditemukan di sumber manapun". Ini adalah estimasi batas akhir yang realistis untuk dua lapis ini — percobaan lanjutan kemungkinan tidak akan menemukan lebih banyak tanpa akses ke manual operasi internal Konecranes yang tidak dipublikasikan.
