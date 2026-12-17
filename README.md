# GPX Trail Run Sentul

Penampil rute trail run di perbukitan Sentul (Babakan Madang, Bogor): 78 jalur GPX di atas peta topografi, dengan profil elevasi, penanda tiap 1 km, rincian per km, dan unduh GPX per rute.

Situs: https://gufrondti.github.io/gpx-trail-run-sentul/

Jalankan lokal: klik dua kali `Jalankan-Peta-GPX.bat` (butuh Python), lalu buka http://localhost:8765/. Situs ada di folder `docs/` (HTML, JavaScript, dan data statis, tanpa server).

## Isi

| Kelompok | Isi |
|---|---|
| Dari Abah Donny | Dua GPX Sentul Ultra yang start dari Tanjakan Abah Donny |
| Event dan course resmi | SGP100 2025 dan 2026, UI Trail Race 2024 dan 2025, Lintas Sentul 2026, Midnite Trail Run 2025, DigiTrail Camp 2026, Sentul Pandemic Ultra (SPU100, SPU70, 7 segmen), GP100 2025 25K (Gede Pangrango, di luar Sentul) |
| Latihan dan jaringan Sentul Ultra | 26 segmen jalur dan 6 rute latihan 10K sampai 35K |
| Rekaman komunitas | Komoot, Wikiloc, Gaia GPS (area Cisadon dan Rawa Gede), dan dua GPX yang dibagikan terbuka di Threads oleh @agus_tom |

Titik penting: Start Abah Donny, Gunung Pancar, TWA Gunung Pancar, Paniisan, Pondok Pemburu, Desa Cisadon, Garuda Farm, Curug Cibingbin, Sentul Nirwana, dan Situ Rawa Gede. Klik satu titik lalu "Tampilkan hanya rute ini" untuk melihat rute yang melewatinya.

## Unduh GPX

Tombol "Unduh GPX" membuat file langsung di browser dari data jalur situs ini. File hasilnya berisi nama rute, tautan dan nama sumber aslinya, serta titik jalur dengan elevasi (tanpa waktu). Jalurnya sudah disederhanakan (toleransi 4 sampai 8 m), jadi bukan salinan persis file aslinya. Untuk file asli, tombol "Sumber" membuka halaman sumbernya.

Jalur Komoot, Wikiloc, Gaia GPS, TraceDeTrail, dan Threads adalah milik pengunggahnya. Kalau kamu pemilik rute dan ingin rutenya dihapus dari situs ini, hapus entri rute itu dari `docs/tracks.json` atau buka issue di repositori ini.

## Sumber data dan kredit

- Sentul Ultra Trail Running Academy: [rute jalur](https://www.sentulultratrailrunningacademy.com/gpxroutes.php), [rute latihan](https://www.sentulultratrailrunningacademy.com/gpxtraining.php), [Sentul Pandemic Ultra](https://www.sentulultratrailrunningacademy.com/mapspu.php).
- Course event lewat [TraceDeTrail](https://tracedetrail.fr/) (data ITRA): SGP100, UI Trail Race, Lintas Sentul, Midnite Trail Run, DigiTrail Camp. Course GP100 dari [F-One Sport](https://fonesport.id/GP100-2025/course-map). UI Trail Race 2025 juga dari folder Drive yang dibagikan di Threads.
- Komunitas: [Komoot](https://www.komoot.com/highlight/7230055), [Wikiloc](https://www.wikiloc.com/trails/trail-running/indonesia/west-java/tegalluhur), [Gaia GPS](https://www.gaiagps.com/hike/531438/cisadon-trail-and-cisadon-trail2/), Threads @agus_tom (file Google Drive yang ia bagikan terbuka).
- Peta dasar: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, SRTM, gaya peta © [OpenTopoMap](https://opentopomap.org) (CC-BY-SA). File `docs/base*.jpg` adalah potongan peta itu dan memakai lisensi yang sama.
- Koordinat titik penting: OpenStreetMap dan Google Maps. Titik bertanda "Perkiraan" hanya penanda umum.

Jarak dan tanjakan tiap aplikasi bisa berbeda untuk rute yang sama. Angka di sini dihitung dari titik GPX, kecuali rute event (ITRA), Komoot, dan Gaia yang memakai angka dari sumbernya.

## Lisensi

Kode (`docs/index.html`, `Jalankan-Peta-GPX.bat`): MIT, lihat `LICENSE`. Data jalur dan peta dasar mengikuti lisensi sumbernya masing-masing.
