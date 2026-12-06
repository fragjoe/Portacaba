# Kandidat OEM: truk gandum curah (Mode A, belum dikunci)

## Temuan builder lokal (Langkah 1A)
- `sims/port/models/vehicles/bulk-vehicles.js`: `buildToyDumpTruck({color})` -> {group, roll, setTip}. JSDoc "@scale real", tanpa OEM/@reference. Bak oranye kotak (rb 5.4x1.45x2.45), muatan batu bara datar, sasis 8.2 m, 3 as x 2 roda (jadi 6 roda, bukan 10-wheeler walau dokumen bilang), tanpa terpal, tanpa pintu belakang, tanpa kaki angkat; setTip hanya rotasi z 0.72 rad. Generik, bukan gandum.
- Tidak ada hopper-bottom, tipper trailer, atau tanker pneumatik di `vehicles/` (grep Hopper|Tipper|Tanker|Grain di models/: hanya kapal). `catalog/trucks.js` tanpa entri curah.
- `tractors.js`: prime mover 6x4 (`buildToyPrimeMover`, fifth wheel {-2.3,1.7}) dan red-cab dibangun skala 1.35x lalu `rescale` 0.78/0.72 ke real; bukan native real. Berarti tractor ini bisa dipakai tarik trailer baru tetapi perlu dicek tinggi fifth wheel (1.7*0.78 = ~1.33 m, hitung ulang).
- `trailers.js`: hanya `buildToyTerminalChassis` dan `buildToySkeletalTrailer` (kontainer), memakai faktor kx/kz; kingpin API {group, roll, kingpin, deckY, len}. Pola ini bisa dicontoh untuk trailer curah.
- `3D/`: tidak ada berkas (glob kosong).

## Kandidat
Catatan kualitas data: pencarian saya tidak menemukan datasheet pabrikan lengkap (WebFetch PDF Scania/Timpte tidak terbaca, Wilson 403). Angka di bawah dari halaman pabrikan atau listing dealer; ditandai.

### A. Rigid tipper 8x4 - Scania P 410 B8x4HZ (bak terpal)
- Kelas: dump truck rigid 8x4, kabin P, DC13 410 hp. Cocok untuk curah jarak pendek di dalam/sekitar pelabuhan.
- Angka: wheelbase 4053 mm, payload ~10.5 t, GVW 31-32 t (agregator dealer; belum pabrikan). Panjang sasis 8x4 9,53-9,93 m (spec sheet Scania, saling berbeda). Bak 17 m3, dalam 5.63 x 2.43 x 1.60 m (satu listing bekas), bukan standar pabrikan. As: depan I-beam Elliot terbalik, belakang tandem bogie; suspensi belakang udara.
- Gerak: tipping bak (engsel belakang, silinder Hyva depan), tailgate swing atas, terpal (roll/arm), opsi.
- Kelebihan: arsitektur sederhana, paling dekat dengan builder yang ada (bisa menggantikan/memperbaiki `buildToyDumpTruck`), 1 objek tanpa kopling; gerak tipping mudah dianimasikan.
- Kekurangan: payload kecil untuk gandum (10 t, kepadatan ~0.75 t/m3 jadi bak 17 m3 tidak penuh); tailgate sempit, tidak ideal untuk gandum (bukan hopper); angka body tidak dari Scania. Wheelbase 4053 mm perlu dicek terhadap lokasi as (tiga angka as berbeda antar sumber).
- Sumber: https://www.scania.com/content/dam/www/market/ve/fichas-tecnicas-scania-venezuela/P410_B8x4HZ_STANDARD_TIPPER_GH.pdf ; https://trucks.cardekho.com/en/trucks/scania/p410-8x4/specifications ; https://www.trucksbuses.com/trucks/tipper/scania-p410-8x4/specifications ; https://www.scania.com/content/dam/scanianoe/market/in/products-and-services/trucks/SpecSheet_Heavy_Tipper_A4.pdf

### B. Tractor + hopper-bottom grain trailer (bottom-dump) - Timpte Super Hopper (alternatif: Wilson Pacesetter)
- Kelas: semi-trailer hopper-bottom aluminium/baja, 2-3 as, 2 hopper (corong bawah) dengan pintu/gate, terpal gulung listrik. Standar angkut gandum curah di Amerika Utara.
- Angka (listing dealer, belum datasheet): 42 ft x 96 in (12.8 x 2.44 m), sisi 78 in (1.98 m), 2 hopper "Ag", pintu listrik, tangga dan catwalk depan/belakang, roll tarp elektrik; varian 50 ft: 50' L x 96" W x 130" H (15.2 x 2.44 x 3.30 m), sisi 85 in. Wilson Pacesetter 43' x 102" x 78", GVWR 65,000 lb (listing). Kapasitas bushel dan tare belum terbaca (PDF Timpte biner).
- Gerak: gate hopper (slide/ iris), roll tarp (pivot tarp arm), landing gear; tidak ada tipping.
- Kelebihan: bentuk khas gandum, payload tertinggi (~26 t), siluet jelas (hopper berbentuk V, tarp), animasi gate + tarp berisi dan kecil.
- Kekurangan: butuh trailer + tractor (tractor ada tapi 0.78 rescale, fifth wheel perlu verifikasi), discharge bawah butuh grid/hopper penerima di dermaga (tidak ada di infra?), dimensi US (96 in) vs terminal; Lapis 3 dan 4 harus dicari dari brosur resmi (Timpte/Wilson; perlu unduhan PDF manual).
- Sumber: https://www.maximinc.com/media/timpte-grain-trailers.pdf (biner, belum terbaca) ; https://www.truckpaper.com/listing/for-sale/255260441/2026-timpte-super-hopper-hopper-slash-grain-trailers-semi-trailers ; https://www.wilsontrailer.com/wp-content/uploads/pdfs/brochures/grain/grain-brochure.pdf (403 saat diambil) ; https://www.mylittlesalesman.com/2014-wilson-43x102x78-hopper-grain-trailer-aluminum-box-tandem-axle-roll-tarp-11988384

### C. Tractor + tipping silo / bulk pneumatic tanker - Feldbinder KIP 60.3 (alternatif: Spitzer SK 2738 CAL)
- Kelas: semi-trailer tangki curah kering (aluminium, 1 ruang), dibongkar dengan tilting + udara bertekanan. Standar Eropa untuk tepung, semen, gandum (butir) untuk bongkar ke silo.
- Angka Feldbinder KIP 60.3 (halaman pabrikan PL): volume ~60 m3, berat total 34,000 kg, tare ~6,500 kg, payload ~27,500 kg, 3 as x 9 t, suspensi udara aluminium FFB, rem cakram, 6 ban 385/65 R22.5, 5 manhole DN450. Panjang/tinggi tidak dipublikasikan di halaman itu; listing dealer menyebut panjang ~13,060 mm, lebar 2,53-2,55 m, tinggi 3,93 m (listing OMEPS CR 60, bukan KIP).
- Spitzer SK 2738 CAL (halaman pabrikan): 38 m3, panjang total ~9,150 mm, tinggi kosong ~4,000 mm, diameter tabung ~2,550 mm, tare ~5.1 t, GVW 40 t, 3x9 t, wheelbase (as) 4,810 mm, jarak as 1,310 mm, tinggi fifth wheel ~1,200 mm, outlet DN800, 3 manhole DN450.
- Gerak: tilting silo (silinder teleskopik, sudut belum dipublikasi), pintu/katup outlet, pipa bongkar; roda trailer. Tidak ada terpal.
- Kelebihan: siluet paling mudah dibangun prosedural (tabung lathe, manhole), tilting terdefinisi; data pabrikan lebih baik (halaman resmi memberi tare/as/ban).
- Kekurangan: butir gandum biasanya tidak diangkut dalam silo pneumatik (lebih untuk tepung); untuk gandum curah pelabuhan kurang mewakili; siluet hampir tidak khas gandum; sudut tilting dan ukuran lainnya belum ada.
- Sumber: https://www.feldbinder.com/pl/site__54/ (halaman ini 404 di fetch, data dari ringkasan pencarian) ; https://www.spitzer-silo.com/en/vehicles/tipping-type-semi-trailers/sk-2738-cal/ ; https://www.machineseeker.com/feldbinder-omeps+cr+60/i-20824227

## Uji muat (reports/)
Belum dikerjakan; menunggu OEM terkunci (Mode B).
