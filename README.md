# Peta GPX Abah Donny

Penampil rute trail run di sekitar Tanjakan Abah Donny, Gunung Pancar, dan Sentul (Babakan Madang, Bogor). Menampilkan 40 jalur di atas peta topografi, dengan profil elevasi, penanda tiap 1 km, dan rincian per km.

Jalankan lokal: klik dua kali `Jalankan-Peta-GPX.bat` (butuh Python), lalu buka http://localhost:8765/.

Situs ada di folder `docs/` (HTML, JavaScript, dan data statis, tanpa server).

## Unduh GPX

Setiap rute punya tombol "Unduh GPX" yang membuat file langsung di browser dari data jalur situs ini, tanpa pindah ke situs lain. File hasilnya berisi nama rute, tautan dan nama sumber aslinya, serta titik jalur dengan elevasi (tanpa waktu). Jalurnya sudah disederhanakan (toleransi 4 sampai 8 m), jadi bukan salinan persis file aslinya. Untuk file asli, tombol "Sumber" membuka halaman sumbernya.

Jalur Komoot, Wikiloc, Gaia GPS, dan TraceDeTrail adalah milik pengunggahnya. Kalau kamu pemilik rute dan ingin rutenya dihapus dari situs ini, hapus entri rute itu dari `docs/tracks.json`.

## Sumber data dan kredit

- Jalur: [Sentul Ultra Trail Running Academy](https://www.sentulultratrailrunningacademy.com/gpxroutes.php), UI Trail Race 2025, [Komoot](https://www.komoot.com/highlight/7230055), [Wikiloc](https://www.wikiloc.com/trails/trail-running/indonesia/west-java/tegalluhur), [Gaia GPS](https://www.gaiagps.com/hike/531626/gunung-pancar-loop-via-jalur-abah-donny/), [TraceDeTrail](https://tracedetrail.fr/en/trace/333108). Jalur yang ditampilkan disederhanakan (toleransi 4 sampai 8 m), jadi bukan salinan aslinya.
- Peta dasar: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, SRTM, gaya peta © [OpenTopoMap](https://opentopomap.org) (CC-BY-SA). File `docs/base15.jpg` dan `docs/base16.jpg` adalah potongan peta itu dan memakai lisensi yang sama.
- Koordinat titik penting: OpenStreetMap dan Google Maps. Titik bertanda "Perkiraan" hanya penanda umum.

Jarak dan tanjakan tiap aplikasi bisa berbeda untuk rute yang sama. Angka di sini dihitung dari titik GPX, kecuali rute Komoot, Gaia, dan DigiTrail yang memakai angka dari halaman sumbernya.

## Lisensi

Kode (`docs/index.html`, `Jalankan-Peta-GPX.bat`): MIT, lihat `LICENSE`. Data jalur dan peta dasar mengikuti lisensi sumbernya masing-masing.
