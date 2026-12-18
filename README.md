# GPX Trail Run Sentul

A viewer for trail run routes in the Sentul hills (Babakan Madang, Bogor): 91 GPX tracks on a topographic map, with elevation profiles, 1 km markers, per-km splits and a GPX download for each route.

Live site: https://gufrondti.github.io/gpx-trail-run-sentul/

Data and map scripts are in `tools/`. The site works offline after the first visit (service worker). Fonts are self-hosted (SIL OFL: Barlow Semi Condensed, IBM Plex). Visit counts use cookieless Cloudflare Web Analytics.

Run it locally: double-click `Run-GPX-Trail-Run-Sentul.bat` (needs Python), then open http://localhost:8765/. The site lives in the `docs/` folder (HTML, JavaScript and static data, no server code).

## What is on the map

| Group | Contents |
|---|---|
| From Abah Donny | Two Sentul Ultra GPX files that start at the foot of the Abah Donny climb |
| Events and official courses | SGP100 2025 and 2026, UI Trail Race 2024 and 2025 (including the official ITRA 21K and 42K), Lintas Sentul 2026 and 2027 (5K to 50K, from the organizer's own GPX files), Midnite Trail Run 2025, DigiTrail Camp 2026, Sentul Pandemic Ultra (SPU100, SPU70 and 7 segments), GP100 2025 25K and GP100 2026 7K to 150K (Gede Pangrango, outside Sentul) |
| Sentul Ultra training and network | 24 trail segments and 6 training routes from 10K to 35K |
| Community recordings | Komoot, Wikiloc, Gaia GPS (Cisadon and Rawa Gede area) and two GPX files that @agus_tom shares openly on Threads |

Landmarks: Start Abah Donny, Gunung Pancar, TWA Gunung Pancar, Paniisan, Pondok Pemburu, Desa Cisadon, Garuda Farm, Curug Cibingbin, Sentul Nirwana and Situ Rawa Gede. Tap a landmark, then "Show only these routes", to see the routes that pass it.

## GPX download

Every route has a plain file at `docs/gpx/<route-id>.gpx`, and the "Download GPX" button is a normal download link to it, which works in the widest range of browsers. On phones that support it there is also an "Open in app" button (share sheet, for example to Garmin Connect or Strava). Under "Download not working?" you can open the file in a new tab, copy the page link, or copy the GPX text. In-app browsers (Threads, Instagram, WhatsApp) often block downloads, so the page detects them and tells you to open the link in Chrome or Safari.

The files contain the route name, a link and the name of the original source, and the track points with elevation (no timestamps). Tracks are simplified (4 to 8 m tolerance), so they are not exact copies of the original files. Regenerate them with `python tools/make_gpx.py` after changing `docs/tracks.json`. The "Source" button opens the original page.

Tracks from Komoot, Wikiloc, Gaia GPS, TraceDeTrail and Threads belong to the people who recorded them. If you own a route and want it removed, delete its entry from `docs/tracks.json` (and its file from `docs/gpx/`) or open an issue in this repository.

Trail conditions change (stream crossings, fallen trees, closures). Check them before you run, and do not rely on a downloaded track as your only navigation.

## Sources and credits

- Sentul Ultra Trail Running Academy: [trail routes](https://www.sentulultratrailrunningacademy.com/gpxroutes.php), [training routes](https://www.sentulultratrailrunningacademy.com/gpxtraining.php), [Sentul Pandemic Ultra](https://www.sentulultratrailrunningacademy.com/mapspu.php).
- Event courses via [TraceDeTrail](https://tracedetrail.fr/) (ITRA data): SGP100, UI Trail Race, Lintas Sentul, Midnite Trail Run, DigiTrail Camp. GP100 course from [F-One Sport](https://fonesport.id/GP100-2025/course-map). UI Trail Race 2025 files also from the Drive folder shared on Threads.
- Community: [Komoot](https://www.komoot.com/highlight/7230055), [Wikiloc](https://www.wikiloc.com/trails/trail-running/indonesia/west-java/tegalluhur), [Gaia GPS](https://www.gaiagps.com/hike/531438/cisadon-trail-and-cisadon-trail2/), Threads @agus_tom (Google Drive files shared openly).
- Basemap: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, SRTM, map style © [OpenTopoMap](https://opentopomap.org) (CC-BY-SA). The `docs/base*.webp` files (light and dark, z10 to z16 so the map also fills the screen when zoomed far out) are cut from that map and use the same licence.
- Landmark coordinates: OpenStreetMap and Google Maps. Points marked "Approximate" are general markers only.

Distance and climb differ between apps for the same route. Figures here are computed from the GPX points, except event (ITRA), Komoot and Gaia routes, which use the source's own figures.

## Licence

Code (`docs/index.html`, `Run-GPX-Trail-Run-Sentul.bat`): MIT, see `LICENSE`. Track data and the basemap follow the licences of their sources.
