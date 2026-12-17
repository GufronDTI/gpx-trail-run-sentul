# Data tools

These scripts built `docs/tracks.json` and the basemap images. They are kept for reproducibility, not as a polished pipeline.

- `build_tracks.py`: reads raw point files (`raw/*.json`, each a list of `[lat, lon, ele]`), smooths elevation, simplifies the line (Douglas-Peucker, 4 to 8 m), computes distance, climb and descent, and writes the merged `tracks.json`. Edit the paths at the top and the `SU`, `itra()` and `mk()` calls to add a route.
- `make_basemap_tiles.py`: downloads OpenTopoMap tiles for the bounding boxes in the script, stitches them into one image per zoom level and writes `basemap.json`. Use few tiles and a descriptive User-Agent, as the tile server's usage policy asks.

Raw inputs came from the sources listed in the README (Sentul Ultra GPX pages, TraceDeTrail ITRA traces, public Gaia GPS track pages, public Drive folders). Convert the stitched JPEGs to WebP after running the tile script.

- `make_gpx.py`: writes one `docs/gpx/<id>.gpx` per track from `docs/tracks.json`. Run it from the repository root after every data change.

- `make_dark_and_z12.py`: builds `base12.webp` and the pre-darkened `base*-dark.webp` images from the stitched basemap (run after `make_basemap_tiles.py`; needs Pillow and numpy).
- `make_wide_tiles.py`: builds the wide low-resolution layers `base10.webp` and `base11.webp` (about 130 OpenTopoMap tiles, fetched slowly). Run it before `make_dark_and_z12.py`.

## Daily tools

- `node tools/check.mjs [--live] [--quick] [--shots] [--layout] [--full]`: headless smoke test (no dependencies, needs Chrome or Edge). Checks data and GPX files, opens every route, filters and edge cases, speed, phone layouts at 412 and 320 px, that every landmark label fits on the elevation profile (via the page's `?debug` hook), the first-run tip, and page errors. Prints one line per suite and only the failures. `--layout` adds a scan of clipped text, off-screen items and overlapping controls over 7 screen sizes and 6 UI states (about 5 minutes). `--eval="js" --size=WxH` runs a JS expression in the page and prints the result.
- `python tools/bump.py [--counts] [--gpx] [--dry]`: new cache version in `index.html` and `sw.js`; `--counts` syncs the route count in the README and meta tags; `--gpx` regenerates the GPX files.
- `tools/ship.sh "message" [marker]`: commit, push and wait until the new version is live (default marker: the current version). Prints `live after Ns`.
