# Atlas-Assets

Platziere hier eigene Illustrationen (SVG oder PNG) für die Modifier im Worlds-Editor.

## Namensschema

**Pro Dichte (empfohlen):**
- `mountain-light.svg`, `mountain-medium.svg`, `mountain-dense.svg`
- `forest-light.svg`, `forest-medium.svg`, `forest-dense.svg`
- `wetland-light.svg`, `wetland-medium.svg`, `wetland-dense.svg`
- `lake-light.svg`, `lake-medium.svg`, `lake-dense.svg`

**Fallback (ein Bild pro Typ):**
- `mountain.svg`, `forest.svg`, `wetland.svg`, `lake.svg`

**Wald-Tileset (Sprite-Sheet):**
- `forest-tileset.png` – 5×10 Raster (50 Zellen). Wenn vorhanden, wird dieses Tileset für alle Wald-Regionen verwendet; pro Tile wird eine Zelle deterministisch ausgewählt.

## Format

- **SVG** bevorzugt (skalierbar, scharf bei Zoom)
- **PNG** möglich, mind. 2× Auflösung für Retina

## Größe

Assets werden pro Tile auf ca. 90 % der Tile-Größe skaliert. Empfohlene Ausgangsgröße: 64×64 px (SVG viewBox) oder 128×128 px (PNG).
