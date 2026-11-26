# Lietuvos gamtos garsai

A static page (Lithuanian UI) with 26 animals of Lithuania: birds, mammals, amphibians and insects. Click a card to
hear a real recording. The map then highlights protected areas that contain the animal's habitat types.

- `index.html`, `style.css`, `app.js`: the page (Leaflet 1.9.4 from cdnjs, OpenStreetMap tiles).
- `data/animals.js`: species, Lithuanian/English/Latin names, habitat types, recording credits.
- `data/protected-areas.geojson`: outlines of 16 national/regional parks and reserves from OpenStreetMap
  (Overpass, simplified to ~150 m). © OpenStreetMap contributors, ODbL.
- `sounds/*.mp3`: recordings from Wikimedia Commons, unchanged MP3 versions. Authors and licenses are on the page
  and in [CREDITS.md](CREDITS.md). CC BY / BY-SA clips need that attribution kept wherever they are reused.

## Honesty notes

- The habitat types assigned to each park and to each animal are hand-made and approximate (general ecology), not
  observation data. The map is **not** a range map: most of these species live all over Lithuania.
- "Known for" outlines are used only for a few well-documented places (corncrakes in the Nemunas Delta, cranes in
  Čepkeliai, bitterns in Žuvintas, the cormorant colony at Juodkrantė, gulls on the coast).
- Most recordings were made outside Lithuania; each card says where.
- No free-licensed recordings were found on Commons for aquatic warbler, beaver, wild boar or grey seal.

## Run locally

```
python -m http.server 4192
```

Then open http://localhost:4192 (the GeoJSON is fetched, so `file://` won't draw the park outlines).

GitHub Pages: publish the repository root (`.nojekyll` is included).
