# Backlog

Ideas that are not built yet. Roughly ordered by value.

## Token-saving tools (workflow)

Built already: `tools/check.mjs` (smoke test), `tools/ship.sh` (commit, push, wait until live), `tools/bump.py` (version and counts).

- [ ] **`tools/add_track.py <ITRA id | gpx file> "name" series`**: fetch, simplify, add to `tracks.json`, write the GPX, update the counts, print one line. Adding GP100, UI 2025 and the Garuda to Cisadon slice each took 6 to 10 calls.
- [ ] **`tools/validate.py`**: the data checks that were run inline (duplicate ids, GPX point counts vs data, jumps over 1.5 km, distance and climb sanity, source links). Prints "OK" or only the problems.
- [ ] **`tools/outline.py`**: list the functions and CSS blocks of the single-file `docs/index.html` with line numbers, so only the needed lines get read. Alternative: split the file into CSS and JS parts with a small build step.
- [ ] **`?debug` mode in the page**: expose the app state (`S`, `BASE`, helpers) so tests can call functions directly instead of working around the closure.
- [ ] **`PROJECT_NOTES.md`**: one page with paths, commands, conventions and decisions (answers in English, noreply git identity, no PM audit file, how to run the tools), so a summarized conversation does not re-derive them.

## Product

- [ ] Landscape phone: the half-open sheet covers most of the map; give it a smaller default height.
- [ ] Sharper basemap layers (z13 to z16) for the Gede Pangrango area (about tens of MB, only if wanted).
- [ ] Service worker keeps one cache entry per distinct `?param` of the page URL (harmless, could be normalised).
- [ ] 3K, 5K and 10K of UI Trail Race 2025 only exist as the organizer's Drive files; add the official ITRA versions if they ever appear publicly.
- [ ] Check the Gaia and Wikiloc source links from a normal browser (they block automated checks).
- [ ] Test on a real phone, iOS Safari and the Threads / Instagram in-app browsers.
