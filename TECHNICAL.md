# Project One – Technische Dokumentation

> Zuletzt aktualisiert: 23. Februar 2026

## Inhaltsverzeichnis

1. [Projektübersicht](#1-projektübersicht)
2. [Technologie-Stack](#2-technologie-stack)
3. [Projektstruktur](#3-projektstruktur)
4. [Architektur & Konzept](#4-architektur--konzept)
5. [State Management](#5-state-management)
6. [Komponentenarchitektur](#6-komponentenarchitektur)
7. [Datenmodell](#7-datenmodell)
8. [Rendering-Pipelines](#8-rendering-pipelines)
9. [Utility-Module](#9-utility-module)
10. [Custom Hooks](#10-custom-hooks)
11. [Testing](#11-testing)
12. [Build & Tooling](#12-build--tooling)
13. [Persistenz & Migration](#13-persistenz--migration)

---

## 1. Projektübersicht

**Project One** ist ein lokaler, browserbasierter Cosmos- und Welten-Editor. Die Anwendung ermöglicht es, Sonnensysteme mit Himmelskörpern (Sonnen, Planeten, Monde, Galaxien) zu erstellen und zu gestalten sowie detaillierte Weltenkarten mit verschiedenen Biomen, Modifiern und Geländetypen zu editieren. Ergänzend gibt es ein Lore-Wiki zur Verwaltung von Hintergrundgeschichten.

**Kernfeatures:**

- **Cosmos-Editor:** 3D-Szene zum Erstellen und Positionieren von Himmelskörpern mit individuellen visuellen Einstellungen (Oberfläche, Atmosphäre, Ringe, Energie, Beleuchtung)
- **Planet-Designer:** Detaillierter visueller Editor für einzelne Himmelskörper mit HSV-Farbwähler und umfangreichen Parametern
- **Welten-Editor:** Karteneditor mit drei Ansichtsmodi (Planetenansicht, Kartographisch, Isometrisch) und Brush-basiertem Painting für Landmassen und Modifier
- **Lore-Wiki:** Kategorisierte Wissensdatenbank mit Such- und Filterfunktion
- **Intro-Sequenz:** Cinematischer Einstieg mit 3D-Hintergrund, Scroll-Parallax und Übergangsanimationen

Die Anwendung ist vollständig clientseitig – es gibt kein Backend, keine API-Aufrufe und keine Datenbankanbindung. Alle Daten werden im `localStorage` des Browsers persistiert.

---

## 2. Technologie-Stack

### Kern-Technologien

| Technologie | Version | Zweck |
|---|---|---|
| **React** | ^19.2.0 | UI-Framework |
| **TypeScript** | ~5.9.3 | Typsicherheit |
| **Vite** | ^7.3.1 | Build-Tool & Dev-Server |
| **Tailwind CSS** | ^3.4.17 | Utility-first CSS |
| **Zustand** | ^5.0.11 | State Management mit Persist-Middleware |

### 3D & Visualisierung

| Technologie | Version | Zweck |
|---|---|---|
| **Three.js** | ^0.182.0 | 3D-Rendering-Engine |
| **@react-three/fiber** | ^9.5.0 | React-Renderer für Three.js |
| **@react-three/drei** | ^10.7.7 | Hilfskomponenten für R3F (Sphere, Stars, OrbitControls etc.) |
| **@react-three/postprocessing** | ^3.0.4 | Post-Processing-Effekte (Bloom, Noise) |
| **postprocessing** | ^6.38.2 | Basis-Bibliothek für Post-Processing |

### UI & Animation

| Technologie | Version | Zweck |
|---|---|---|
| **lucide-react** | ^0.564.0 | Icon-Bibliothek |
| **clsx** | ^2.1.1 | Bedingte CSS-Klassen |
| **tailwind-merge** | ^3.4.0 | Intelligentes Zusammenführen von Tailwind-Klassen |
| **gsap** | ^3.14.2 | Animationsbibliothek |
| **Lenis** | ^1.3.17 | Smooth-Scrolling |
| **leva** | ^0.10.1 | Debug-GUI für 3D-Parameter |

### Entwicklung & Qualität

| Technologie | Version | Zweck |
|---|---|---|
| **Vitest** | ^4.0.18 | Unit-Test-Framework |
| **ESLint** | ^9.39.1 | Code-Linting (Flat Config) |
| **PostCSS** | ^8.5.6 | CSS-Transformation |
| **Autoprefixer** | ^10.4.24 | Browser-Prefix-Handling |

---

## 3. Projektstruktur

```
Project_One/
├── index.html                          # HTML-Shell, mountet #root
├── package.json                        # Abhängigkeiten & Scripts
├── vite.config.ts                      # Vite mit @vitejs/plugin-react
├── tsconfig.json                       # Referenziert app + node Configs
├── tsconfig.app.json                   # App-TypeScript: ES2022, strict, JSX
├── tsconfig.node.json                  # Node-TypeScript: vite.config.ts
├── eslint.config.js                    # ESLint Flat Config
├── postcss.config.js                   # PostCSS: Tailwind + Autoprefixer
├── tailwind.config.js                  # Tailwind: Custom Colors & Font
├── vitest.config.ts                    # Vitest: Test-Pattern
│
├── public/
│   ├── vite.svg
│   └── atlas/                          # Atlas-Assets für Welten-Modifier
│       └── README.md                   # Asset-Namenskonventionen
│
└── src/
    ├── main.tsx                        # Entry Point → StrictMode + App
    ├── App.tsx                         # Root-Komponente
    ├── index.css                       # Globale Styles + Tailwind Directives
    │
    ├── store/
    │   └── useStore.ts                 # Zentraler Zustand-Store (Persist)
    │
    ├── hooks/
    │   ├── useReducedMotion.ts         # Accessibility: prefers-reduced-motion
    │   └── useWorldTexture.ts          # Welten-Texturen für 3D-Planeten
    │
    ├── utils/
    │   ├── worldBrush.ts               # Brush-Logik & Zell-Datenmodell
    │   ├── worldTheme.ts               # Farbthemen pro Oberflächentyp
    │   ├── worldRegions.ts             # Region-Erkennung (BFS) & Outlines
    │   ├── worldMigration.ts           # Datenmigration v0/v1 → v2
    │   ├── worldRenderPipeline.ts      # Render-Batching & Preview-State
    │   ├── regionEngine.ts             # Gecachte Region-Berechnung
    │   ├── mountainRidge.ts            # Distanzfeld & Grat-Pfade
    │   ├── atlasAssets.ts              # Atlas-Asset-Laden & Caching
    │   ├── isometricCoords.ts          # Isometrische Koordinaten-Mathematik
    │   └── __tests__/                  # Unit-Tests (Colocation-Prinzip: Tests neben Modulen)
    │       ├── worldBrush.test.ts
    │       ├── worldRegions.test.ts
    │       ├── worldMigration.test.ts
    │       ├── regionEngine.test.ts
    │       └── mountainRidge.test.ts
    │
    ├── components/
    │   ├── canvas/                     # 3D-Szene-Komponenten
    │   │   ├── AmbientScene.tsx        # Hintergrund-3D-Szene
    │   │   ├── CameraRig.tsx           # Kamera-Steuerung (Scroll-Parallax)
    │   │   ├── CelestialBody.tsx       # Einzelner Himmelskörper (3D)
    │   │   ├── WorldPlanet.tsx         # Ambiente Wireframe-Kugel
    │   │   └── CanvasFallback.tsx      # Fallback bei WebGL-Fehler
    │   │
    │   ├── features/                   # Feature-Bildschirme & Editoren
    │   │   ├── CosmosCanvas.tsx        # Cosmos-Editor (3D-Szene + Toolbar)
    │   │   ├── CosmosOverview.tsx      # Cosmos-Listenübersicht
    │   │   ├── PlanetDesigner.tsx      # Visueller Planet-Editor
    │   │   ├── PlanetColorPicker.tsx   # HSV-Farbwähler
    │   │   ├── WorldsView.tsx          # Welten-View-Router
    │   │   ├── WorldSelector.tsx       # Planet-Auswahl für Welten-Editor
    │   │   ├── WorldsEditor.tsx        # Welten-Editor (Hauptkomponente)
    │   │   ├── GridCanvas.tsx          # Kartographische Ansicht (Top-Down)
    │   │   ├── IsometricCanvas.tsx     # Isometrische Ansicht
    │   │   ├── IsometricCanvasRenderer.tsx  # 2D-Canvas-Renderer (Isometrisch)
    │   │   ├── RegionCanvasRenderer.tsx     # 2D-Canvas-Renderer (Regionen)
    │   │   ├── PlanetViewCanvas.tsx    # 3D-Globus-Ansicht
    │   │   └── LoreWiki.tsx            # Lore-Wissensdatenbank
    │   │
    │   ├── ui/                         # Wiederverwendbare UI-Komponenten
    │   │   ├── ManifestLayout.tsx      # Haupt-Layout (Sidebar + Content)
    │   │   ├── Sidebar.tsx             # Navigation
    │   │   ├── GlassPanel.tsx          # Glasmorphismus-Panel
    │   │   └── IntroOverlay.tsx        # Intro-Bildschirm
    │   │
    │   └── utils/
    │       └── ErrorBoundary.tsx       # Fehlerbehandlung
    │
    └── assets/
        └── react.svg
```

---

## 4. Architektur & Konzept

### 4.1 Gesamtarchitektur

Die Anwendung folgt einer **Single-Page-Application (SPA)** Architektur ohne Router. Die Navigation wird über einen **View-State** im Zustand-Store gesteuert:

```
index.html
  └── main.tsx (React Entry)
        └── App.tsx
              ├── ErrorBoundary → AmbientScene (3D-Hintergrund)
              ├── IntroOverlay (COSMIC-Modus)
              └── ManifestLayout
                    ├── Sidebar (Navigation)
                    └── Content-Bereich (view-basiert)
                          ├── DASHBOARD → Platzhalter
                          ├── COSMOS → CosmosOverview / CosmosCanvas
                          ├── WORLDS → WorldsView → WorldsEditor
                          ├── WIKI → LoreWiki
                          └── SETTINGS → (geplant)
```

### 4.2 App-Modi

Die Anwendung durchläuft drei Modi:

1. **INTRO** – Initialer Ladezustand
2. **COSMIC** – 3D-Hintergrund mit "Click to Enter"-Overlay
3. **MANIFEST** – Hauptanwendung mit Sidebar-Navigation und Smooth-Scrolling (Lenis)

### 4.3 View-System

Anstatt eines Routers verwendet die App ein **zustandsbasiertes View-System**:

```
ViewType = 'DASHBOARD' | 'COSMOS' | 'WIKI' | 'SETTINGS' | 'WORLDS'
```

`ManifestLayout` rendert den passenden Feature-Bildschirm basierend auf `activeView` und `selectedCosmosId`. Zusätzliche Tiefennavigation (z.B. Planet-Designer, Welten-Editor) wird über weitere Store-Flags gesteuert (`designingBodyId`, `activeWorldPlanetId`).

### 4.4 Schichtenarchitektur

```
┌─────────────────────────────────────────────────┐
│  UI-Schicht (components/ui, components/features) │
├─────────────────────────────────────────────────┤
│  3D-Schicht (components/canvas, R3F, Three.js)   │
├─────────────────────────────────────────────────┤
│  State-Schicht (store/useStore.ts, Zustand)      │
├─────────────────────────────────────────────────┤
│  Logik-Schicht (utils/*, hooks/*)                │
├─────────────────────────────────────────────────┤
│  Persistenz (localStorage via Zustand Persist)   │
└─────────────────────────────────────────────────┘
```

---

## 5. State Management

### 5.1 Store-Architektur

Ein einzelner **Zustand-Store** (`src/store/useStore.ts`) verwaltet den gesamten Anwendungszustand. Der Store nutzt die `persist`-Middleware mit `localStorage` (Schlüssel: `project-one-storage`, Version: 2).

### 5.2 State-Bereiche

| Bereich | State-Felder | Aktionen |
|---|---|---|
| **App-Modus** | `mode` | `setMode` |
| **Navigation** | `activeView`, `selectedCosmosId` | `setActiveView`, `setSelectedCosmos` |
| **Cosmos-Projekte** | `cosmosList: CosmosProject[]` | `addCosmos`, `deleteCosmos` |
| **Himmelskörper** | (in CosmosProject.bodies) | `addCelestialBody`, `updateCelestialBody`, `deleteCelestialBody` |
| **Lore** | `loreEntries: LoreEntry[]` | `addLoreEntry`, `updateLoreEntry`, `deleteLoreEntry` |
| **Planet-Designer** | `designingBodyId`, `isDesignerAdvancedMode` | `setDesigningBody`, `setIsDesignerAdvancedMode` |
| **Welten-Editor** | `activeWorldPlanetId`, `worldsData`, `worldViewMode`, `worldZoom`, `worldPan` | `setActiveWorldPlanet`, `updateWorldData`, `setWorldCells`, `clearWorldCells`, etc. |
| **Scroll/Transition** | `transitionProgress`, `scrollProgress` | `setTransitionProgress`, `setScrollProgress` |

### 5.3 Persistierung

Folgende Felder werden in `localStorage` persistiert:
`mode`, `activeView`, `cosmosList`, `selectedCosmosId`, `loreEntries`, `designingBodyId`, `isDesignerAdvancedMode`, `activeWorldPlanetId`, `worldsData`, `worldViewMode`, `worldZoom`, `worldPan`.

Ephemere Zustände (`transitionProgress`, `scrollProgress`) werden **nicht** persistiert.

---

## 6. Komponentenarchitektur

### 6.1 Canvas-Komponenten (`components/canvas/`)

| Komponente | Beschreibung |
|---|---|
| **AmbientScene** | Basis-3D-Szene mit Stars, WorldPlanet, Lichtquellen und Post-Processing (Bloom, Noise). Immer im Hintergrund sichtbar. |
| **CameraRig** | Steuert Kameraposition basierend auf `scrollProgress` und `mode` für Parallax-Effekte. |
| **CelestialBody** | Rendert einen einzelnen Himmelskörper: Orbit-Ring, Kern, Oberfläche (mit optionaler Welten-Textur), Atmosphäre, Ringe, Corona. Animiert Orbit, Rotation, Kern-Puls und Atmosphären-Drift. |
| **WorldPlanet** | Rotierende Wireframe-Kugel mit `MeshDistortMaterial` als ambientes Deko-Element. |
| **CanvasFallback** | Statischer Fallback (Gradient + Sterne) wenn WebGL nicht verfügbar ist. |

### 6.2 Feature-Komponenten (`components/features/`)

#### Cosmos-System

- **CosmosOverview** – Listenansicht aller Cosmos-Projekte mit Erstell-Dialog
- **CosmosCanvas** – Vollbild-Editor: Toolbar + 3D-Canvas mit allen Himmelskörpern eines Cosmos; integriert `useWorldTextures` für Planeten-Texturen
- **PlanetDesigner** – Detaillierter visueller Editor mit Sektionen: Core, Surface, Atmosphere, Rings, Energy, Lighting, Life, Physical
- **PlanetColorPicker** – HSV-Farbwähler (konischer Hue-Ring + S/V-Disk)

#### Welten-System

- **WorldsView** – Router-Komponente: zeigt `WorldSelector` oder `WorldsEditor`
- **WorldSelector** – Grid-Auswahl aller Planeten aus allen Cosmos-Projekten
- **WorldsEditor** – Hauptkomponente des Welten-Editors mit Tool-State, View-Mode-Umschaltung und Brush-Konfiguration
- **GridCanvas** – Kartographische Top-Down-Ansicht mit Hex-ähnlichem Grid, Brush-Painting, Pan/Zoom
- **IsometricCanvas** – Isometrische Ansicht derselben Weltdaten
- **IsometricCanvasRenderer** – 2D-Canvas-Renderer für isometrische Darstellung (Diamonds, Elevation, Terrain)
- **RegionCanvasRenderer** – 2D-Canvas-Renderer für Regionen: Küstenlinien, Biom-Blending, illustrierte Terrain-Features, Atlas-Assets
- **PlanetViewCanvas** – 3D-Globus: Rendert Weltzellen via `drawRegions` auf Offscreen-Canvas und überträgt sie als Textur auf eine rotierende Kugel

#### Lore-System

- **LoreWiki** – Lore-Einträge mit Suche, Kategorie-Filter (ALL, CELESTIAL, HISTORY etc.) und GlassPanel-Karten

### 6.3 UI-Komponenten (`components/ui/`)

| Komponente | Beschreibung |
|---|---|
| **ManifestLayout** | Haupt-Layout: Sidebar + scrollbarer Content-Bereich. Steuert View-Rendering und initialisiert Lenis Smooth-Scroll. |
| **Sidebar** | Collapsible Navigation: Dashboard, Cosmos, Worlds, Lore Wiki, System Config. |
| **GlassPanel** | Wiederverwendbares Glasmorphismus-Panel mit Intensitätsstufen (low/medium/high). |
| **IntroOverlay** | Vollbild-Overlay im COSMIC-Modus mit "Click to Enter"-Aktion. |

### 6.4 Komponentenhierarchie

```
App
├── ErrorBoundary
│   └── AmbientScene
│       ├── CameraRig
│       ├── Stars + WorldPlanet + Lichter
│       └── EffectComposer (Bloom, Noise)
├── IntroOverlay
└── ManifestLayout
    ├── Sidebar
    └── Content (view-abhängig)
        ├── CosmosOverview
        ├── CosmosCanvas
        │   ├── CelestialBody × N (mit Welten-Texturen)
        │   └── PlanetDesigner (bei designingBodyId)
        │       ├── CelestialBody (einzeln)
        │       └── PlanetColorPicker
        ├── WorldsView
        │   ├── WorldSelector
        │   └── WorldsEditor
        │       ├── PlanetViewCanvas (Planet-Modus)
        │       ├── GridCanvas → RegionCanvasRenderer (Kartographisch)
        │       └── IsometricCanvas → IsometricCanvasRenderer (Isometrisch)
        └── LoreWiki
```

---

## 7. Datenmodell

### 7.1 Cosmos & Himmelskörper

```typescript
CosmosProject {
  id: string
  name: string
  description: string
  bodies: CelestialBody[]
}

CelestialBody {
  id: string
  name: string
  type: 'sun' | 'planet' | 'moon' | 'galaxy'
  orbitRadius: number
  size: number
  description: string
  visual: VisualSettings
}

VisualSettings {
  coreType, surfaceType, atmosphereType, ringType,
  energyType, lightingType, lifeType,
  surfaceColor, atmosphereColor, ringColor,
  rotationSpeed, axialTilt, cloudDensity, ...
}
```

### 7.2 Welten-Daten (v2)

```typescript
WorldData {
  planetId: string
  cells: Record<string, WorldCell>  // Key: "col,row"
  gridSize: number
}

WorldCell {
  terrain: 'land'
  modifier?: {
    type: ModifierType      // 'forest' | 'mountain' | 'wetland' | 'lake'
    density: ModifierDensity // 'light' | 'medium' | 'dense'
  }
  heightLevel?: HeightLevel  // 0–3
}
```

### 7.3 Regionen

```typescript
Region {
  id: number
  type: 'land' | 'modifier'
  modifierType?: ModifierType
  modifierDensity?: ModifierDensity
  tileIds: Set<string>
  boundingBox: RegionBounds
}
```

### 7.4 Lore

```typescript
LoreEntry {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  createdAt: string
}
```

### 7.5 Oberflächen-Themes

Jeder `SurfaceType` (rocky, lava, ice, ocean, sand, metal, crystal, organic, gaseous) hat ein vollständiges `SurfaceTheme` mit Farben für Land, Modifier, Hintergrund, Gitternetz, Ozean und Striche. Modifier-Farben und Schraffur-Patterns werden pro Modifier-Typ definiert.

---

## 8. Rendering-Pipelines

### 8.1 3D-Rendering (React Three Fiber)

- **AmbientScene:** Globale 3D-Hintergrundszene mit Stars, Post-Processing (Bloom, Noise)
- **CosmosCanvas:** Pro Himmelskörper eine `CelestialBody`-Instanz mit Orbit-Animation, Surface-Material und optionaler Welten-Textur
- **PlanetViewCanvas:** Offscreen-Canvas → Three.js `CanvasTexture` → Kugel mit OrbitControls

### 8.2 2D-Canvas-Rendering (Kartographisch)

```
Store (worldsData)
  → RegionEngine (BFS, Caching, ID-Stabilisierung)
    → RenderPipeline (Batching, Microtask-Flushing)
      → RegionCanvasRenderer
          ├── Ozean & Küsten-Flachwasser
          ├── Land-Fills (geglättete Outlines)
          ├── Modifier-Fills & Biom-Blending
          ├── Küstenlinien (Multi-Fringe)
          ├── Wash-Overlay
          ├── Illustriertes Terrain (Seen, Sümpfe, Wälder, Berge)
          └── Atlas-Assets (optional, aus public/atlas/)
```

### 8.3 2D-Canvas-Rendering (Isometrisch)

```
Store (worldsData)
  → IsometricCanvas (Brush/Stamp-Logik, Pan/Zoom)
    → IsometricCanvasRenderer
        ├── Ozean-Hintergrund
        ├── Grid-Zeichnung
        ├── Sortierte Tiles (Diamond-Projektion)
        ├── Elevation für Berge
        ├── Küstenlinien
        └── Illustriertes Terrain (Bäume, Hachuren, direktionales Licht)
```

### 8.4 Welten-Texturen für 3D-Planeten

Der Hook `useWorldTextures` generiert `THREE.CanvasTexture`-Objekte:
1. Erstellt 1024×512 Canvas pro Planet
2. Füllt mit Theme-Hintergrundfarbe
3. Berechnet Regionen via `RegionEngine`
4. Rendert via `drawRegions` (aus `RegionCanvasRenderer`)
5. Liefert Textur an `CelestialBody`-Oberfläche
6. Disposed Texturen bei Änderungen und Unmount

---

## 9. Utility-Module

### 9.1 worldBrush.ts
Brush-Kern-Logik für den Welten-Editor (Strategic API for Creators):
- **Stamp-Keys:** `getStampKeys()` – betroffene Zellen für Brushes (1/3/5/7), Grid-Clipping
- **Landform-Operationen:** `placeLand()` (erstellt Land-Zellen), `eraseLand()` (entfernt Zellen)
- **Modifier-Operationen:** `applyModifier()` (setzt Modifier auf Land), `eraseModifier()` (entfernt Modifier)
- **Height-Level:** `computeHeightLevel()` – automatisch basierend auf Modifier-Typ und Dichte

### 9.2 worldTheme.ts
Farbsystem für neun Oberflächentypen mit:
- Land-, Modifier- und Ozean-Farben
- Schraffur-Patterns (`hatch`, `crosshatch`) als CSS-Hintergrund
- Farbmanipulation (`darkenHex`, `blendHex`, `hexToRgb`)
- Dichte-Opazität (`DENSITY_OPACITY`) für Modifier-Darstellung

### 9.3 worldRegions.ts
Region-Erkennung mittels 4-connected **Breadth-First Search**:
- Erkennt zusammenhängende Land-Regionen und Modifier-Regionen (gleicher Typ + Dichte)
- Berechnet Bounding-Boxes
- Extrahiert Boundary-Polygone (Outlines) im Uhrzeigersinn für Küstenlinien

### 9.4 regionEngine.ts
`RegionEngine`-Klasse – **Kritischer Performance-Layer**:
- Caching: Vermeidet redundante BFS-Berechnungen
- **ID-Stabilisierung:** >50% Tile-Overlap-Matching hält Region-IDs über Recalculations hinweg stabil
- Dirty-Flag: Inkrementelle Updates bei Zelländerungen
- Separater Zugriff auf Land- und Modifier-Regionen

### 9.5 mountainRidge.ts
Topographische Analyse für Bergketten:
- **Distanzfeld:** BFS vom Regionsrand nach innen
- **Grat-Pfad:** Extrahiert medialen Pfad (Bergkamm)
- **Richtungskarte:** Normalisierte Richtungsvektoren pro Tile zum Grat

### 9.6 isometricCoords.ts
Isometrische Koordinaten-Mathematik:
- `gridToIso` / `isoToGrid`: Konvertierung zwischen Grid- und Bildschirmkoordinaten
- Diamond-Pfade und erhöhte Tiles (Seitenflächen für Elevation)
- Canvas-Path-Helfer (`traceDiamond`, `traceQuad`)

### 9.7 worldRenderPipeline.ts
Render-Optimierung:
- Batched `requestRender` mit `queueMicrotask`
- Preview-State für Brush-Vorschau
- Inkrementeller `renderVersion`-Counter

### 9.8 atlasAssets.ts
Asset-Management für illustrierte Terrain-Elemente:
- Pfade pro `ModifierType` und `ModifierDensity` unter `/atlas`
- `HTMLImageElement`-Caching und Preloading
- Optionales Forest-Tileset (5×10 Grid)

### 9.9 worldMigration.ts
Datenmigration für Welten-Daten:
- **v0 → v2:** `terrain`/`height`-basiertes Format zu `WorldCell`
- **v1 → v2:** Alte Modifier-Typen (vegetation, arid, elevation, frozen) zu neuen (forest, mountain)
- Wird automatisch beim Store-Laden (Version < 2) ausgeführt

---

## 10. Custom Hooks

### useWorldTextures(bodies: CelestialBody[])
Generiert `THREE.CanvasTexture`-Map für Himmelskörper:
- Fingerprint-basiertes Caching (ID, Zellanzahl, Oberflächentyp, Gridgröße)
- Offscreen-Canvas-Rendering via `RegionEngine` + `drawRegions`
- SRGB-Farbraum, Repeat-S / Clamp-T
- Muss im DOM (außerhalb des R3F-Canvas) ausgeführt werden

### useReducedMotion()
Accessibility-Hook:
- Abonniert `prefers-reduced-motion: reduce` Media-Query
- Gibt `boolean` zurück, aktualisiert bei Änderung
- Wird in `AmbientScene` zur Reduzierung von Animationen genutzt

### useRegionEngine()
Region-Engine-Instanz pro Komponentenbaum (aus `regionEngine.ts`).

### useRenderPipeline()
Render-Pipeline-Instanz mit Batching (aus `worldRenderPipeline.ts`).

---

## 11. Testing

### Framework & Konfiguration

- **Runner:** Vitest ^4.0.18
- **Pattern:** `src/**/__tests__/**/*.test.ts`
- **Colocation:** Tests liegen neben den Modulen (`src/utils/__tests__/`) – kein separates `src/tests/`
- **Stil:** Unit-Tests mit `describe` / `it` / `expect`

### Testabdeckung

| Modul | Getestete Bereiche |
|---|---|
| **worldBrush** | Stamp-Keys, Grid-Clipping, filterLandKeys, placeLand/eraseLand, applyModifier/eraseModifier, Height-Level, Phasen-Szenarien (Lifecycle) |
| **worldRegions** | Land-/Modifier-Erkennung, Bounding-Box, findAffectedRegions, extractRegionOutlines (einzeln, Linien, L-Form, 2×2, disjunkt) |
| **worldMigration** | Legacy- und v1-Zellmigration, vollständige `migrateWorldsData`, v2-Passthrough, gridSize/planetId-Erhaltung |
| **regionEngine** | Recalculate, Cache, Dirty-Flag, getAffectedRegions, Land-/Modifier-Regionen, ID-Stabilität |
| **mountainRidge** | Distanzfeld (Einzel, Linie, 3×3, 5×5), Grat-Pfad, tileRidgeDir-Abdeckung, Normalisierung, Determinismus |

Keine UI-Tests oder E2E-Tests vorhanden.

---

## 12. Build & Tooling

### Scripts

| Script | Befehl | Beschreibung |
|---|---|---|
| `dev` | `vite` | Startet Entwicklungsserver mit HMR |
| `build` | `tsc -b && vite build` | TypeScript-Prüfung + Produktions-Build |
| `lint` | `eslint .` | Code-Analyse |
| `preview` | `vite preview` | Vorschau des Produktions-Builds |

### Tailwind-Konfiguration

- **Content:** `index.html` + `./src/**/*.{js,ts,jsx,tsx}`
- **Custom Colors:** `cosmic-dark`, `cosmic-dust`
- **Font:** `Inter` als Standard-Sans-Serif

### TypeScript-Konfiguration

- **App:** ES2022, ESNext Module, strict, JSX, `verbatimModuleSyntax`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
- **Node:** ES2023, nur `vite.config.ts`

### ESLint-Konfiguration

Flat Config mit:
- `@eslint/js` (Basis)
- `typescript-eslint` (TypeScript-Regeln)
- `eslint-plugin-react-hooks` (Hook-Regeln)
- `eslint-plugin-react-refresh` (Fast Refresh Kompatibilität)

---

## 13. Persistenz & Migration

### Storage

- **Mechanismus:** `localStorage` via Zustand `persist`-Middleware
- **Schlüssel:** `project-one-storage`
- **Aktuelle Version:** 2

### Migrationslogik

Beim Laden des Stores wird automatisch migriert, wenn die gespeicherte Version < 2 ist:

1. **v0 → v2:** `terrain`/`height`-Felder werden zu `WorldCell` konvertiert (grass→forest, rock→mountain, water→entfernt)
2. **v1 → v2:** Alte Modifier-Typen werden gemappt (vegetation→forest, elevation→mountain; arid/frozen→entfernt)
3. **v2:** Keine Migration nötig (Passthrough)

Die Migration ist rückwärtskompatibel und erhält `gridSize` sowie `planetId` pro `WorldData`.

### Nicht persistierte Zustände

Folgende Zustände leben nur im Arbeitsspeicher und werden bei Seitenreload zurückgesetzt:
- `transitionProgress` und `scrollProgress`
- Region-Engine-Cache
- Render-Pipeline-State
- Geladene Atlas-Assets (werden bei Bedarf neu geladen)
