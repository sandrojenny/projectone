import type { Region } from './worldRegions';
import { extractRegionOutlines, parseKey } from './worldRegions';
import type { WorldCell, ModifierType, ModifierDensity } from './worldBrush';
import type { SurfaceTheme } from './worldTheme';
import { DENSITY_OPACITY } from './worldTheme';
import { computeDistanceField, extractRidgePath } from './mountainRidge';
import { getAssetPath, getCachedImage, getCachedForestTileset, getCachedEarthTile, assetWidth, assetHeight } from './atlasAssets';
import { PerlinNoise } from './noiseField';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
    const h = hex.replace('#', '');
    return [
        parseInt(h.substring(0, 2), 16),
        parseInt(h.substring(2, 4), 16),
        parseInt(h.substring(4, 6), 16),
    ];
}

function rgbaString(hex: string, alpha: number): string {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
}

function adjustedRgba(hex: string, brightnessFactor: number, alpha: number): string {
    const [r, g, b] = hexToRgb(hex);
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v * brightnessFactor)));
    return `rgba(${clamp(r)},${clamp(g)},${clamp(b)},${alpha})`;
}

function blendHex(a: string, b: string, weightA: number): string {
    const [ar, ag, ab] = hexToRgb(a);
    const [br, bg, bb] = hexToRgb(b);
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    const r = clamp(ar * weightA + br * (1 - weightA));
    const g = clamp(ag * weightA + bg * (1 - weightA));
    const bVal = clamp(ab * weightA + bb * (1 - weightA));
    return '#' + [r, g, bVal].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ATLAS_PHASE = 3;
const LAND_FILL_OPACITY = 0.90;
/** Reduces pixel work for SDF, noise, elevation (2 = half-res, 4 = quarter-res). Higher = faster, slightly softer. */
const PIXEL_RESOLUTION_SCALE = 4;
const TONE_MODULATION_RANGE = 0.03;
const GRADIENT_DELTA = 0.02;
const COASTLINE_SUBDIVISIONS = 3;
const WASH_EXPANSION = 10;
const WASH_OPACITY = 0.07;
const BIOME_BLEND_ALPHA = 0.14;
const LIGHT_BRIGHT_ALPHA = 0.03;
const LIGHT_SHADOW_ALPHA = 0.02;

const COASTAL_SHALLOWS_WIDTH = 18;
const COASTAL_SHALLOWS_ALPHA = 0.22;
const OCEAN_CURRENT_MAX_ALPHA = 0.06;

const ILLUSTRATED_FILL_ALPHA = 0.08;
void ILLUSTRATED_FILL_ALPHA;

interface FringeLayer {
    width: number;
    opacity: number;
    amplitude: number;
    seedOffset: number;
}

const FRINGE_LAYERS: FringeLayer[] = [
    { width: 2.5, opacity: 0.10, amplitude: 4,   seedOffset: 1000 },
    { width: 1.5, opacity: 0.22, amplitude: 2.5, seedOffset: 2000 },
    { width: 0.8, opacity: 0.45, amplitude: 1.5, seedOffset: 0    },
];

// ---------------------------------------------------------------------------
// Procedural helpers
// ---------------------------------------------------------------------------

function seededRandom(seed: number): number {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

function hashRegionId(id: string): number {
    let h = 0;
    for (let i = 0; i < id.length; i++) {
        h = (h * 31 + id.charCodeAt(i)) | 0;
    }
    return h;
}

// ---------------------------------------------------------------------------
// Coastline wobble & tracing
// ---------------------------------------------------------------------------

function wobbleLoops(
    loops: Array<Array<[number, number]>>,
    regionId: string,
    amplitude: number = 2.5,
    seedOffset: number = 0,
): Array<Array<[number, number]>> {
    const regionSeed = hashRegionId(regionId) + seedOffset;
    const result: Array<Array<[number, number]>> = [];

    for (const loop of loops) {
        if (loop.length < 3) { result.push(loop); continue; }

        const wobbled: Array<[number, number]> = [];
        const len = loop.length;

        for (let i = 0; i < len; i++) {
            const p0 = loop[i];
            const p1 = loop[(i + 1) % len];
            wobbled.push(p0);

            const dx = p1[0] - p0[0];
            const dy = p1[1] - p0[1];
            const segLen = Math.sqrt(dx * dx + dy * dy);
            if (segLen < 1) continue;

            const nx = -dy / segLen;
            const ny = dx / segLen;

            for (let j = 1; j <= COASTLINE_SUBDIVISIONS; j++) {
                const t = j / (COASTLINE_SUBDIVISIONS + 1);
                const baseSeed = regionSeed + p0[0] * 7919 + p0[1] * 104729 + j * 31;
                const rnd = seededRandom(baseSeed) * 2 - 1;
                const offset = rnd * amplitude;

                wobbled.push([
                    p0[0] + dx * t + nx * offset,
                    p0[1] + dy * t + ny * offset,
                ]);
            }
        }

        result.push(wobbled);
    }

    return result;
}

function traceLoops(ctx: CanvasRenderingContext2D, loops: Array<Array<[number, number]>>) {
    for (const loop of loops) {
        if (loop.length < 3) continue;
        ctx.moveTo(loop[0][0], loop[0][1]);
        for (let i = 1; i < loop.length; i++) {
            ctx.lineTo(loop[i][0], loop[i][1]);
        }
        ctx.closePath();
    }
}

const CORNER_RADIUS = 3;

function traceRoundedLoops(
    ctx: CanvasRenderingContext2D,
    loops: Array<Array<[number, number]>>,
    radius: number,
) {
    for (const loop of loops) {
        const n = loop.length;
        if (n < 3) continue;

        const cuts: Array<{ before: [number, number]; after: [number, number]; corner: [number, number] }> = [];

        for (let i = 0; i < n; i++) {
            const prev = loop[(i - 1 + n) % n];
            const curr = loop[i];
            const next = loop[(i + 1) % n];

            const dxIn = curr[0] - prev[0];
            const dyIn = curr[1] - prev[1];
            const lenIn = Math.hypot(dxIn, dyIn);

            const dxOut = next[0] - curr[0];
            const dyOut = next[1] - curr[1];
            const lenOut = Math.hypot(dxOut, dyOut);

            if (lenIn < 1 || lenOut < 1) {
                cuts.push({ before: curr, after: curr, corner: curr });
                continue;
            }

            const r = Math.min(radius, lenIn / 2, lenOut / 2);

            cuts.push({
                before: [curr[0] - (dxIn / lenIn) * r, curr[1] - (dyIn / lenIn) * r],
                after:  [curr[0] + (dxOut / lenOut) * r, curr[1] + (dyOut / lenOut) * r],
                corner: curr,
            });
        }

        ctx.moveTo(cuts[0].after[0], cuts[0].after[1]);

        for (let i = 1; i < n; i++) {
            ctx.lineTo(cuts[i].before[0], cuts[i].before[1]);
            ctx.quadraticCurveTo(
                cuts[i].corner[0], cuts[i].corner[1],
                cuts[i].after[0], cuts[i].after[1],
            );
        }

        ctx.lineTo(cuts[0].before[0], cuts[0].before[1]);
        ctx.quadraticCurveTo(
            cuts[0].corner[0], cuts[0].corner[1],
            cuts[0].after[0], cuts[0].after[1],
        );
        ctx.closePath();
    }
}

// ---------------------------------------------------------------------------
// Organic contour smoothing (Chaikin corner-cutting)
// ---------------------------------------------------------------------------

function chaikinSmooth(loop: Array<[number, number]>, iterations: number): Array<[number, number]> {
    let current = loop;
    for (let iter = 0; iter < iterations; iter++) {
        const n = current.length;
        if (n < 3) return current;
        const next: Array<[number, number]> = [];
        for (let i = 0; i < n; i++) {
            const p0 = current[i];
            const p1 = current[(i + 1) % n];
            next.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25]);
            next.push([p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]);
        }
        current = next;
    }
    return current;
}

function perturbContour(
    loop: Array<[number, number]>,
    amplitude: number,
    seed: number,
): Array<[number, number]> {
    const n = loop.length;
    if (n < 4 || amplitude < 0.1) return loop;
    const result: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
        const prev = loop[(i - 1 + n) % n];
        const next = loop[(i + 1) % n];
        const dx = next[0] - prev[0];
        const dy = next[1] - prev[1];
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.01) { result.push(loop[i]); continue; }
        const nx = -dy / len;
        const ny = dx / len;
        const rnd = seededRandom(seed + i * 7919) * 2 - 1;
        result.push([
            loop[i][0] + nx * rnd * amplitude,
            loop[i][1] + ny * rnd * amplitude,
        ]);
    }
    return result;
}

function smoothOutlines(
    loops: Array<Array<[number, number]>>,
    tileSize: number,
    regionSeed: number,
): Array<Array<[number, number]>> {
    return loops.map((rawLoop, loopIdx) => {
        if (rawLoop.length < 4) return rawLoop;
        const smoothed = chaikinSmooth(rawLoop, 2);
        return perturbContour(smoothed, tileSize * 0.06, regionSeed + loopIdx * 3571);
    });
}

function traceSmoothLoops(
    ctx: CanvasRenderingContext2D,
    loops: Array<Array<[number, number]>>,
) {
    for (const pts of loops) {
        const n = pts.length;
        if (n < 3) continue;
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < n; i++) {
            ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
    }
}

// ---------------------------------------------------------------------------
// Biome transition blending
// ---------------------------------------------------------------------------

const NEIGHBORS_4: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];

function drawBiomeTransitions(
    ctx: CanvasRenderingContext2D,
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    const ts = tileSize;
    const half = ts / 2;

    for (const key of Object.keys(cells)) {
        const [col, row] = parseKey(key);
        const cell = cells[key];
        const myColor = cell.modifier ? theme.modColor[cell.modifier.type] : theme.land;

        const tx = col * ts;
        const ty = row * ts;

        for (const [dc, dr] of NEIGHBORS_4) {
            const nKey = `${col + dc},${row + dr}`;
            const neighbor = cells[nKey];
            if (!neighbor) continue;

            const nColor = neighbor.modifier ? theme.modColor[neighbor.modifier.type] : theme.land;
            if (nColor === myColor) continue;

            const grad = ctx.createLinearGradient(
                tx + half, ty + half,
                tx + half + dc * half, ty + half + dr * half,
            );
            grad.addColorStop(0, rgbaString(nColor, 0));
            grad.addColorStop(1, rgbaString(nColor, BIOME_BLEND_ALPHA));

            const fx = dc === -1 ? tx : dc === 1 ? tx + half : tx;
            const fy = dr === -1 ? ty : dr === 1 ? ty + half : ty;
            const fw = dc === 0 ? ts : half;
            const fh = dr === 0 ? ts : half;

            ctx.fillStyle = grad;
            ctx.fillRect(fx, fy, fw, fh);
        }
    }
}

// ---------------------------------------------------------------------------
// Directional light overlay
// ---------------------------------------------------------------------------

function drawDirectionalLightSmooth(
    ctx: CanvasRenderingContext2D,
    landRegions: Region[],
    smoothedByRegionId: Map<string, Array<Array<[number, number]>>>,
    canvasW: number,
    canvasH: number,
) {
    if (landRegions.length === 0) return;

    ctx.save();

    ctx.beginPath();
    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id);
        if (smooth) {
            traceSmoothLoops(ctx, smooth);
        }
    }
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, `rgba(255,255,255,${LIGHT_BRIGHT_ALPHA})`);
    grad.addColorStop(1, `rgba(0,0,0,${LIGHT_SHADOW_ALPHA})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.restore();
}

// ---------------------------------------------------------------------------
// Atlas-based rendering
// ---------------------------------------------------------------------------

const ASSET_SIZE_FACTOR = 0.9;

function drawModifierAssets(
    ctx: CanvasRenderingContext2D,
    regions: Region[],
    tileSize: number,
) {
    const ts = tileSize;
    const size = ts * ASSET_SIZE_FACTOR;
    const offset = (ts - size) / 2;

    for (const region of regions) {
        const modType = region.modifierType as ModifierType;
        const density = region.modifierDensity as ModifierDensity;
        if (!modType) continue;

        const path = getAssetPath(modType, density);
        const img = path ? getCachedImage(path) : null;
        if (!img) continue;

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const x = col * ts + offset;
            const y = row * ts + offset;
            ctx.drawImage(img, x, y, size, size);
        }
    }
}

function regionsWithAssets(regions: Region[], modType: ModifierType): Region[] {
    return regions.filter((r) => {
        const path = getAssetPath(modType, r.modifierDensity as ModifierDensity);
        return path !== null && getCachedImage(path) !== null;
    });
}

function regionsWithoutAssets(regions: Region[], modType: ModifierType): Region[] {
    return regions.filter((r) => {
        const path = getAssetPath(modType, r.modifierDensity as ModifierDensity);
        return path === null || getCachedImage(path) === null;
    });
}

const FOREST_TILESET_COLS = 10;
const FOREST_TILESET_ROWS = 5;
const FOREST_TILESET_CELLS = FOREST_TILESET_COLS * FOREST_TILESET_ROWS;

function drawForestTileset(
    ctx: CanvasRenderingContext2D,
    regions: Region[],
    tileSize: number,
) {
    const img = getCachedForestTileset();
    if (!img) return;

    const ts = tileSize;
    const size = ts * ASSET_SIZE_FACTOR;
    const offset = (ts - size) / 2;

    const cellW = assetWidth(img) / FOREST_TILESET_COLS;
    const cellH = assetHeight(img) / FOREST_TILESET_ROWS;

    for (const region of regions) {
        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const index = (col * 7 + row * 11) % FOREST_TILESET_CELLS;
            const cellX = index % FOREST_TILESET_COLS;
            const cellY = Math.floor(index / FOREST_TILESET_COLS);

            const sx = cellX * cellW;
            const sy = cellY * cellH;
            const dx = col * ts + offset;
            const dy = row * ts + offset;

            ctx.drawImage(img, sx, sy, cellW, cellH, dx, dy, size, size);
        }
    }
}

// ---------------------------------------------------------------------------
// Mountain hachures
// ---------------------------------------------------------------------------

interface HachureConfig {
    count: number;
    lengthFactor: number;
    alpha: number;
}

const HACHURE_BY_DENSITY: Record<string, HachureConfig> = {
    light:  { count: 1, lengthFactor: 0.22, alpha: 0.18 },
    medium: { count: 2, lengthFactor: 0.30, alpha: 0.22 },
    dense:  { count: 3, lengthFactor: 0.38, alpha: 0.28 },
};

function drawMountainHachures(
    ctx: CanvasRenderingContext2D,
    mountainRegions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    const ts = tileSize;
    const half = ts / 2;

    const inkColor = theme.stroke;
    const [iR, iG, iB] = hexToRgb(inkColor);

    for (const region of mountainRegions) {
        if (region.modifierType !== 'mountain') continue;

        const distField = computeDistanceField(region.tileIds);
        const ridge = extractRidgePath(region.tileIds, distField);
        const maxDist = ridge.maxDistance;

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const cell = cells[tileId];
            const density = cell?.modifier?.density ?? 'medium';
            const cfg = HACHURE_BY_DENSITY[density] ?? HACHURE_BY_DENSITY.medium;

            const cx = col * ts + half;
            const cy = row * ts + half;

            const dir = ridge.tileRidgeDir.get(tileId) ?? [1, 0];
            const perpX = -dir[1];
            const perpY = dir[0];

            const distFromEdge = distField.get(tileId) ?? 0;
            const distFactor = maxDist > 0 ? distFromEdge / maxDist : 0.5;
            const hLen = ts * cfg.lengthFactor * (0.7 + 0.5 * distFactor);

            ctx.lineCap = 'round';
            ctx.lineWidth = 0.6;

            for (let h = 0; h < cfg.count; h++) {
                const seedVal = col * 7919 + row * 104729 + h * 31;
                const variation = 0.85 + seededRandom(seedVal) * 0.30;
                const len = hLen * variation;

                let ox = 0, oy = 0;
                if (cfg.count === 2) {
                    const shift = (h === 0 ? -0.12 : 0.12) * ts;
                    ox = dir[0] * shift;
                    oy = dir[1] * shift;
                } else if (cfg.count === 3) {
                    const shift = (h - 1) * 0.14 * ts;
                    ox = dir[0] * shift;
                    oy = dir[1] * shift;
                }

                const sx = cx + ox;
                const sy = cy + oy;

                const alpha = cfg.alpha * (0.8 + 0.4 * distFactor);
                ctx.strokeStyle = `rgba(${iR},${iG},${iB},${alpha})`;

                ctx.beginPath();
                ctx.moveTo(sx - perpX * len * 0.5, sy - perpY * len * 0.5);
                ctx.lineTo(sx + perpX * len * 0.5, sy + perpY * len * 0.5);
                ctx.stroke();
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Forest trees (procedural fallback)
// ---------------------------------------------------------------------------

interface ForestTreeConfig {
    treesPerTile: number;
    sizeFactor: number;
}

const TREE_BY_DENSITY: Record<string, ForestTreeConfig> = {
    light:  { treesPerTile: 3, sizeFactor: 0.22 },
    medium: { treesPerTile: 5, sizeFactor: 0.20 },
    dense:  { treesPerTile: 8, sizeFactor: 0.18 },
};

function drawForestTrees(
    ctx: CanvasRenderingContext2D,
    forestRegions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    const ts = tileSize;
    const half = ts / 2;

    const forestColor = theme.modColor.forest;
    const landColor = theme.land;
    const [fR, fG, fB] = hexToRgb(forestColor);
    const [lR, lG, lB] = hexToRgb(landColor);

    const treeColorR = Math.round(fR * 0.7 + lR * 0.3);
    const treeColorG = Math.round(fG * 0.7 + lG * 0.3);
    const treeColorB = Math.round(fB * 0.7 + lB * 0.3);

    const allTiles: Array<{ col: number; row: number; density: string }> = [];

    for (const region of forestRegions) {
        if (region.modifierType !== 'forest') continue;
        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const cell = cells[tileId];
            const density = cell?.modifier?.density ?? 'medium';
            allTiles.push({ col, row, density });
        }
    }

    allTiles.sort((a, b) => a.row - b.row || a.col - b.col);

    for (const ft of allTiles) {
        const baseCx = ft.col * ts + half;
        const baseCy = ft.row * ts + half;
        const cfg = TREE_BY_DENSITY[ft.density] ?? TREE_BY_DENSITY.medium;

        for (let t = 0; t < cfg.treesPerTile; t++) {
            const seed = ft.col * 3571 + ft.row * 7919 + t * 131;
            const offX = (seededRandom(seed) * 2 - 1) * ts * 0.38;
            const offY = (seededRandom(seed + 1) * 2 - 1) * ts * 0.38;
            const cx = baseCx + offX;
            const cy = baseCy + offY;

            const sizeVar = 0.75 + seededRandom(seed + 2) * 0.50;
            const h = ts * cfg.sizeFactor * sizeVar;
            const w = h * 0.85;

            const trunkColorR = Math.round(treeColorR * 0.6);
            const trunkColorG = Math.round(treeColorG * 0.55);
            const trunkColorB = Math.round(treeColorB * 0.5);

            ctx.fillStyle = `rgba(${treeColorR},${treeColorG},${treeColorB},0.72)`;
            ctx.strokeStyle = `rgba(${trunkColorR},${trunkColorG},${trunkColorB},0.25)`;
            ctx.lineWidth = 0.4;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            ctx.beginPath();
            ctx.moveTo(cx, cy - h * 0.4);
            ctx.lineTo(cx - w * 0.4, cy + h * 0.15);
            ctx.lineTo(cx + w * 0.4, cy + h * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(cx, cy + h * 0.15);
            ctx.lineTo(cx, cy + h * 0.45);
            ctx.strokeStyle = `rgba(${trunkColorR},${trunkColorG},${trunkColorB},0.45)`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }
    }
}

// ---------------------------------------------------------------------------
// Illustrated wetlands
// ---------------------------------------------------------------------------

function drawIllustratedWetlands(
    ctx: CanvasRenderingContext2D,
    wetlandRegions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    const ts = tileSize;
    const half = ts / 2;
    const wetColor = theme.modColor.wetland;
    const [wR, wG, wB] = hexToRgb(wetColor);
    const inkColor = theme.stroke;

    for (const region of wetlandRegions) {
        if (region.modifierType !== 'wetland') continue;

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const cell = cells[tileId];
            const density = cell?.modifier?.density ?? 'medium';
            const baseCx = col * ts + half;
            const baseCy = row * ts + half;

            const reedCount = density === 'dense' ? 5 : density === 'medium' ? 3 : 2;

            for (let r = 0; r < reedCount; r++) {
                const seed = col * 4793 + row * 8629 + r * 59;
                const ox = (seededRandom(seed) * 2 - 1) * ts * 0.30;
                const oy = (seededRandom(seed + 1) * 2 - 1) * ts * 0.25;
                const reedX = baseCx + ox;
                const reedBaseY = baseCy + oy + ts * 0.15;
                const reedH = ts * (0.25 + seededRandom(seed + 2) * 0.20);
                const lean = (seededRandom(seed + 3) * 2 - 1) * ts * 0.06;

                ctx.beginPath();
                ctx.moveTo(reedX, reedBaseY);
                ctx.quadraticCurveTo(
                    reedX + lean * 0.5, reedBaseY - reedH * 0.5,
                    reedX + lean, reedBaseY - reedH,
                );
                ctx.strokeStyle = `rgba(${Math.round(wR * 0.7)},${Math.round(wG * 0.75)},${Math.round(wB * 0.6)},0.50)`;
                ctx.lineWidth = 1.0;
                ctx.lineCap = 'round';
                ctx.stroke();

                const tipX = reedX + lean;
                const tipY = reedBaseY - reedH;
                ctx.beginPath();
                ctx.arc(tipX, tipY - 1.5, 1.8, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${Math.round(wR * 0.8)},${Math.round(wG * 0.85)},${Math.round(wB * 0.7)},0.40)`;
                ctx.fill();
            }

            ctx.strokeStyle = rgbaString(inkColor, 0.08);
            ctx.lineWidth = 0.5;
            for (let w = 0; w < 2; w++) {
                const wseed = col * 2311 + row * 6173 + w * 43;
                const wx = baseCx + (seededRandom(wseed) * 2 - 1) * ts * 0.25;
                const wy = baseCy + ts * 0.10 + w * ts * 0.15;
                const ww = ts * 0.15;
                ctx.beginPath();
                ctx.moveTo(wx - ww, wy);
                ctx.quadraticCurveTo(wx, wy - 1.5, wx + ww, wy);
                ctx.stroke();
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Illustrated lakes
// ---------------------------------------------------------------------------

function drawIllustratedLakes(
    ctx: CanvasRenderingContext2D,
    lakeRegions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    const ts = tileSize;
    const half = ts / 2;
    const lakeColor = theme.modColor.lake;
    const [lR, lG, lB] = hexToRgb(lakeColor);

    for (const region of lakeRegions) {
        if (region.modifierType !== 'lake') continue;

        const loops = extractRegionOutlines(region.tileIds, ts);
        const bb = region.boundingBox;
        const x0 = bb.minCol * ts;
        const y0 = bb.minRow * ts;
        const x1 = (bb.maxCol + 1) * ts;
        const y1 = (bb.maxRow + 1) * ts;

        const waterGrad = ctx.createLinearGradient(x0, y0, x1, y1);
        waterGrad.addColorStop(0, `rgba(${Math.min(255, lR + 20)},${Math.min(255, lG + 15)},${Math.min(255, lB + 10)},0.55)`);
        waterGrad.addColorStop(1, `rgba(${Math.round(lR * 0.80)},${Math.round(lG * 0.80)},${Math.round(lB * 0.85)},0.65)`);

        ctx.beginPath();
        traceLoops(ctx, loops);
        ctx.fillStyle = waterGrad;
        ctx.fill();

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const cell = cells[tileId];
            const density = cell?.modifier?.density ?? 'medium';
            const cx = col * ts + half;
            const cy = row * ts + half;

            const waveCount = density === 'dense' ? 3 : density === 'medium' ? 2 : 1;

            ctx.strokeStyle = `rgba(${Math.min(255, lR + 30)},${Math.min(255, lG + 25)},${Math.min(255, lB + 20)},0.25)`;
            ctx.lineWidth = 0.6;
            ctx.lineCap = 'round';

            for (let w = 0; w < waveCount; w++) {
                const wseed = col * 5039 + row * 9311 + w * 71;
                const wy = cy - ts * 0.15 + w * ts * 0.15;
                const ww = ts * 0.28;
                const amp = 1.2 + seededRandom(wseed) * 1.0;
                const ox = (seededRandom(wseed + 1) * 2 - 1) * ts * 0.1;

                ctx.beginPath();
                ctx.moveTo(cx - ww + ox, wy);
                ctx.quadraticCurveTo(cx - ww * 0.3 + ox, wy - amp, cx + ox, wy);
                ctx.quadraticCurveTo(cx + ww * 0.3 + ox, wy + amp * 0.6, cx + ww + ox, wy);
                ctx.stroke();
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Ocean rendering
// ---------------------------------------------------------------------------

function drawOceanBase(ctx: CanvasRenderingContext2D, theme: SurfaceTheme, w: number, h: number) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
}

function drawCoastalShallowsSmooth(
    ctx: CanvasRenderingContext2D,
    landRegions: Region[],
    smoothedByRegionId: Map<string, Array<Array<[number, number]>>>,
    theme: SurfaceTheme,
) {
    if (landRegions.length === 0) return;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = COASTAL_SHALLOWS_WIDTH;
    ctx.strokeStyle = rgbaString(theme.oceanShallow, COASTAL_SHALLOWS_ALPHA);

    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id);
        if (!smooth) continue;
        ctx.beginPath();
        traceSmoothLoops(ctx, smooth);
        ctx.stroke();
    }
}

function drawOceanCurrents(
    ctx: CanvasRenderingContext2D,
    theme: SurfaceTheme,
    w: number,
    h: number,
) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, rgbaString(theme.oceanDeep, 0));
    grad.addColorStop(0.5, rgbaString(theme.oceanDeep, OCEAN_CURRENT_MAX_ALPHA * 0.6));
    grad.addColorStop(1, rgbaString(theme.oceanDeep, OCEAN_CURRENT_MAX_ALPHA));

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------
// SDF Coastal Gradient (replaces flat ocean + shallow stroke)
// ---------------------------------------------------------------------------

const SDF_INF = 1e9;

function chamferDtInline(mask: Uint8Array, w: number, h: number, target: number): Float32Array {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = mask[i] === target ? 0 : SDF_INF;

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 3);
            if (y > 0) {
                d[i] = Math.min(d[i], d[(y - 1) * w + x] + 3);
                if (x > 0) d[i] = Math.min(d[i], d[(y - 1) * w + x - 1] + 4);
                if (x < w - 1) d[i] = Math.min(d[i], d[(y - 1) * w + x + 1] + 4);
            }
        }
    }
    for (let y = h - 1; y >= 0; y--) {
        for (let x = w - 1; x >= 0; x--) {
            const i = y * w + x;
            if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 3);
            if (y < h - 1) {
                d[i] = Math.min(d[i], d[(y + 1) * w + x] + 3);
                if (x > 0) d[i] = Math.min(d[i], d[(y + 1) * w + x - 1] + 4);
                if (x < w - 1) d[i] = Math.min(d[i], d[(y + 1) * w + x + 1] + 4);
            }
        }
    }
    for (let i = 0; i < d.length; i++) d[i] /= 3;
    return d;
}

function buildContourSdf(
    landRegions: Region[],
    smoothedByRegionId: Map<string, Array<Array<[number, number]>>>,
    w: number,
    h: number,
): { sdf: Float32Array; sdfW: number; sdfH: number } {
    const scale = PIXEL_RESOLUTION_SCALE;
    const sdfW = Math.max(1, Math.floor(w / scale));
    const sdfH = Math.max(1, Math.floor(h / scale));

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = sdfW;
    maskCanvas.height = sdfH;
    const mctx = maskCanvas.getContext('2d')!;
    mctx.scale(1 / scale, 1 / scale);
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, w, h);
    mctx.fillStyle = '#fff';
    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id);
        if (!smooth) continue;
        mctx.beginPath();
        traceSmoothLoops(mctx, smooth);
        mctx.fill();
    }
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    const imgData = mctx.getImageData(0, 0, sdfW, sdfH);
    const binary = new Uint8Array(sdfW * sdfH);
    for (let i = 0; i < binary.length; i++) {
        binary[i] = imgData.data[i * 4] > 128 ? 1 : 0;
    }
    const inside = chamferDtInline(binary, sdfW, sdfH, 1);
    const outside = chamferDtInline(binary, sdfW, sdfH, 0);
    const sdf = new Float32Array(sdfW * sdfH);
    for (let i = 0; i < sdf.length; i++) sdf[i] = inside[i] - outside[i];
    return { sdf, sdfW, sdfH };
}

function drawSdfCoastalGradient(
    ctx: CanvasRenderingContext2D,
    sdf: Float32Array,
    sdfW: number,
    sdfH: number,
    canvasW: number,
    canvasH: number,
    theme: SurfaceTheme,
) {
    const [bgR, bgG, bgB] = hexToRgb(theme.bg);
    const [deepR, deepG, deepB] = hexToRgb(theme.oceanDeep);
    const [shR, shG, shB] = hexToRgb(theme.oceanShallow);

    const imgData = ctx.createImageData(sdfW, sdfH);
    const pixels = imgData.data;

    for (let i = 0; i < sdf.length; i++) {
        const d = sdf[i];
        const j = i * 4;

        if (d >= 0) {
            pixels[j] = pixels[j + 1] = pixels[j + 2] = 0;
            pixels[j + 3] = 0;
            continue;
        }

        const absDist = -d * PIXEL_RESOLUTION_SCALE;
        let r: number, g: number, b: number, a: number;

        if (absDist > 30) {
            r = deepR;
            g = deepG;
            b = deepB;
            a = 255;
        } else if (absDist > 12) {
            const t = (absDist - 12) / 18;
            r = shR + (deepR - shR) * t;
            g = shG + (deepG - shG) * t;
            b = shB + (deepB - shB) * t;
            a = 255;
        } else if (absDist > 4) {
            const t = (absDist - 4) / 8;
            r = 255 + (shR - 255) * t;
            g = 255 + (shG - 255) * t;
            b = 255 + (shB - 255) * t;
            a = Math.round(180 + 75 * t);
        } else if (absDist > 1) {
            const t = (absDist - 1) / 3;
            r = bgR + (255 - bgR) * (1 - t) * 0.4;
            g = bgG + (255 - bgG) * (1 - t) * 0.4;
            b = bgB + (255 - bgB) * (1 - t) * 0.4;
            a = Math.round(120 + 60 * t);
        } else {
            r = bgR * 0.8 + 255 * 0.2;
            g = bgG * 0.8 + 255 * 0.2;
            b = bgB * 0.8 + 255 * 0.2;
            a = 80;
        }

        pixels[j] = Math.round(r);
        pixels[j + 1] = Math.round(g);
        pixels[j + 2] = Math.round(b);
        pixels[j + 3] = Math.round(a);
    }

    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = sdfW;
    tmpCanvas.height = sdfH;
    const tmpCtx = tmpCanvas.getContext('2d')!;
    tmpCtx.putImageData(imgData, 0, 0);
    ctx.drawImage(tmpCanvas, 0, 0, sdfW, sdfH, 0, 0, canvasW, canvasH);
}

// ---------------------------------------------------------------------------
// Noise Material Overlay
// ---------------------------------------------------------------------------

function drawNoiseMaterialOverlay(
    ctx: CanvasRenderingContext2D,
    cells: Record<string, WorldCell>,
    landRegions: Region[],
    smoothedByRegionId: Map<string, Array<Array<[number, number]>>>,
    canvasW: number,
    canvasH: number,
    tileSize: number,
    theme: SurfaceTheme,
) {
    if (landRegions.length === 0) return;

    const scale = PIXEL_RESOLUTION_SCALE;
    const outW = Math.max(1, Math.floor(canvasW / scale));
    const outH = Math.max(1, Math.floor(canvasH / scale));

    const perlin = new PerlinNoise(137);
    const perlinDetail = new PerlinNoise(293);

    const [landR, landG, landB] = hexToRgb(theme.land);
    const [strokeR, strokeG, strokeB] = hexToRgb(theme.stroke);

    const imgData = ctx.createImageData(outW, outH);
    const pixels = imgData.data;

    for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
            const px = x * scale;
            const py = y * scale;
            const col = Math.floor(px / tileSize);
            const row = Math.floor(py / tileSize);
            const key = `${col},${row}`;
            const cell = cells[key];
            if (!cell) continue;

            const coarseNoise = perlin.fbm(px * 0.008, py * 0.008, 3, 2.0, 0.5);
            const fineNoise = perlinDetail.fbm(px * 0.04, py * 0.04, 2, 2.0, 0.5);
            let noiseVal = coarseNoise * 0.7 + fineNoise * 0.3;

            let intensity = 0.12;
            let tintR = strokeR, tintG = strokeG, tintB = strokeB;

            if (cell.modifier) {
                switch (cell.modifier.type) {
                    case 'mountain':
                        intensity = 0.18;
                        noiseVal = Math.abs(noiseVal);
                        break;
                    case 'forest':
                        intensity = 0.10;
                        tintR = Math.round(landR * 0.6);
                        tintG = Math.round(landG * 1.1);
                        tintB = Math.round(landB * 0.6);
                        break;
                    case 'wetland':
                        intensity = 0.08;
                        break;
                    case 'lake':
                        intensity = 0.05;
                        break;
                }
            }

            const mod = noiseVal * intensity;
            const i = (y * outW + x) * 4;

            if (mod > 0) {
                pixels[i] = Math.round(tintR * mod * 0.5);
                pixels[i + 1] = Math.round(tintG * mod * 0.5);
                pixels[i + 2] = Math.round(tintB * mod * 0.5);
                pixels[i + 3] = Math.round(mod * 255);
            } else {
                const absMod = -mod;
                pixels[i] = 255;
                pixels[i + 1] = 255;
                pixels[i + 2] = 245;
                pixels[i + 3] = Math.round(absMod * 200);
            }
        }
    }

    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = outW;
    tmpCanvas.height = outH;
    const tmpCtx = tmpCanvas.getContext('2d')!;
    tmpCtx.putImageData(imgData, 0, 0);

    ctx.save();
    ctx.beginPath();
    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id);
        if (smooth) traceSmoothLoops(ctx, smooth);
    }
    ctx.clip();
    ctx.drawImage(tmpCanvas, 0, 0, outW, outH, 0, 0, canvasW, canvasH);
    ctx.restore();
}

// ---------------------------------------------------------------------------
// Elevation Shadow (Hillshade from heightmap)
// ---------------------------------------------------------------------------

function drawElevationShadow(
    ctx: CanvasRenderingContext2D,
    cells: Record<string, WorldCell>,
    landRegions: Region[],
    smoothedByRegionId: Map<string, Array<Array<[number, number]>>>,
    canvasW: number,
    canvasH: number,
    tileSize: number,
) {
    if (landRegions.length === 0) return;

    const scale = PIXEL_RESOLUTION_SCALE;
    const outW = Math.max(1, Math.floor(canvasW / scale));
    const outH = Math.max(1, Math.floor(canvasH / scale));

    const gridCols = Math.round(canvasW / tileSize);
    const gridRows = Math.round(canvasH / tileSize);

    const grid = new Float32Array(gridCols * gridRows);
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            const cell = cells[`${c},${r}`];
            if (!cell) { grid[r * gridCols + c] = 0; continue; }
            if (cell.modifier?.type === 'mountain') {
                grid[r * gridCols + c] = cell.modifier.density === 'dense' ? 1.0 : 0.6;
            } else {
                grid[r * gridCols + c] = 0.3;
            }
        }
    }

    const azimuth = 315 * Math.PI / 180;
    const zenith = 45 * Math.PI / 180;
    const cosZenith = Math.cos(zenith);
    const sinZenith = Math.sin(zenith);

    const imgData = ctx.createImageData(outW, outH);
    const pixels = imgData.data;

    for (let py = 0; py < outH; py++) {
        for (let px = 0; px < outW; px++) {
            const canvasPx = px * scale;
            const canvasPy = py * scale;
            const gx = (canvasPx / canvasW) * gridCols;
            const gy = (canvasPy / canvasH) * gridRows;
            const gc = Math.floor(gx);
            const gr = Math.floor(gy);

            if (gc <= 0 || gc >= gridCols - 1 || gr <= 0 || gr >= gridRows - 1) continue;

            const idx = gr * gridCols + gc;
            const dzdx = (grid[idx + 1] - grid[idx - 1]) * 0.5;
            const dzdy = (grid[idx + gridCols] - grid[idx - gridCols]) * 0.5;

            const slope = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
            const aspect = Math.atan2(dzdy, -dzdx);
            const shade = cosZenith * Math.cos(slope) + sinZenith * Math.sin(slope) * Math.cos(azimuth - aspect);

            const i = (py * outW + px) * 4;
            if (shade < 0.45) {
                const shadowIntensity = (0.45 - shade) / 0.45;
                pixels[i] = 0;
                pixels[i + 1] = 0;
                pixels[i + 2] = 0;
                pixels[i + 3] = Math.round(shadowIntensity * 55);
            } else if (shade > 0.7) {
                const highlightIntensity = (shade - 0.7) / 0.3;
                pixels[i] = 255;
                pixels[i + 1] = 255;
                pixels[i + 2] = 240;
                pixels[i + 3] = Math.round(highlightIntensity * 25);
            }
        }
    }

    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = outW;
    tmpCanvas.height = outH;
    const tmpCtx = tmpCanvas.getContext('2d')!;
    tmpCtx.putImageData(imgData, 0, 0);

    ctx.save();
    ctx.beginPath();
    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id);
        if (smooth) traceSmoothLoops(ctx, smooth);
    }
    ctx.clip();
    ctx.drawImage(tmpCanvas, 0, 0, outW, outH, 0, 0, canvasW, canvasH);
    ctx.restore();
}

function drawEarthTextureOverlay(
    ctx: CanvasRenderingContext2D,
    cells: Record<string, WorldCell>,
    tileSize: number,
    canvasW: number,
    canvasH: number,
    textureScale: number,
) {
    const earthTile = getCachedEarthTile();
    if (!earthTile) return;

    const patternCanvas = document.createElement('canvas');
    const tilePx = Math.max(64, Math.round(tileSize * textureScale));
    patternCanvas.width = tilePx;
    patternCanvas.height = tilePx;
    const pctx = patternCanvas.getContext('2d');
    if (!pctx) return;
    pctx.drawImage(earthTile, 0, 0, tilePx, tilePx);

    const pattern = ctx.createPattern(patternCanvas, 'repeat');
    if (!pattern) return;

    // Build connected earth regions to avoid rectangular tile borders.
    const earthKeys = Object.keys(cells).filter((k) => cells[k]?.textureId === 'earth');
    if (earthKeys.length === 0) return;

    const earthSet = new Set(earthKeys);
    const visited = new Set<string>();
    const regions: string[][] = [];

    for (const start of earthKeys) {
        if (visited.has(start)) continue;
        const queue = [start];
        const region: string[] = [];
        visited.add(start);

        while (queue.length > 0) {
            const key = queue.pop()!;
            region.push(key);
            const [c, r] = parseKey(key);
            const neighbors = [`${c + 1},${r}`, `${c - 1},${r}`, `${c},${r + 1}`, `${c},${r - 1}`];
            for (const nk of neighbors) {
                if (!visited.has(nk) && earthSet.has(nk)) {
                    visited.add(nk);
                    queue.push(nk);
                }
            }
        }

        regions.push(region);
    }

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < regions.length; i++) {
        const regionId = `earth_${i}`;
        const loops = extractRegionOutlines(regions[i], tileSize);
        const smooth = smoothOutlines(loops, tileSize, hashRegionId(regionId));
        const wobbled = wobbleLoops(smooth, regionId, tileSize * 0.08, 3000);
        traceSmoothLoops(ctx, wobbled);
    }
    ctx.clip();

    // World-space aligned fill so the texture flows seamlessly across cell borders.
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
}

// ---------------------------------------------------------------------------
// Main draw pipeline
// ---------------------------------------------------------------------------

export function drawRegions(
    ctx: CanvasRenderingContext2D,
    regions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
    dpr: number = 1,
) {
    const canvasW = ctx.canvas.width / dpr;
    const canvasH = ctx.canvas.height / dpr;

    ctx.clearRect(0, 0, canvasW, canvasH);

    const landRegions = regions.filter((r) => r.type === 'land');
    const modRegions = regions.filter((r) => r.type === 'modifier');

    const smoothedByRegionId = new Map<string, Array<Array<[number, number]>>>();
    for (const region of landRegions) {
        const raw = extractRegionOutlines(region.tileIds, tileSize);
        const seed = hashRegionId(region.id);
        smoothedByRegionId.set(region.id, smoothOutlines(raw, tileSize, seed));
    }

    // Pass 0: SDF-based coastal gradient (replaces flat ocean + shallows + currents)
    const sdfResult = landRegions.length > 0
        ? buildContourSdf(landRegions, smoothedByRegionId, canvasW, canvasH)
        : null;
    if (sdfResult) {
        drawOceanBase(ctx, theme, canvasW, canvasH);
        drawSdfCoastalGradient(ctx, sdfResult.sdf, sdfResult.sdfW, sdfResult.sdfH, canvasW, canvasH, theme);
    } else if (ATLAS_PHASE >= 2) {
        drawOceanBase(ctx, theme, canvasW, canvasH);
    }

    // Pass 1: Land fill with per-region tone modulation
    for (const region of landRegions) {
        const smooth = smoothedByRegionId.get(region.id)!;
        ctx.beginPath();
        traceSmoothLoops(ctx, smooth);

        const regionHash = hashRegionId(region.id);
        const toneOffset = (seededRandom(regionHash) * 2 - 1) * TONE_MODULATION_RANGE;
        const baseFactor = 1 + toneOffset;

        const bb = region.boundingBox;
        const x0 = bb.minCol * tileSize;
        const y0 = bb.minRow * tileSize;
        const x1 = (bb.maxCol + 1) * tileSize;
        const y1 = (bb.maxRow + 1) * tileSize;

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        grad.addColorStop(0, adjustedRgba(theme.land, baseFactor + GRADIENT_DELTA, LAND_FILL_OPACITY));
        grad.addColorStop(1, adjustedRgba(theme.land, baseFactor - GRADIENT_DELTA, LAND_FILL_OPACITY));

        ctx.fillStyle = grad;
        ctx.fill();
    }

    // Pass 1a: Earth biome texture overlay (world-space tiled)
    drawEarthTextureOverlay(ctx, cells, tileSize, canvasW, canvasH, 0.9);

    // Pass 1b: Noise material overlay for surface texture
    drawNoiseMaterialOverlay(ctx, cells, landRegions, smoothedByRegionId, canvasW, canvasH, tileSize, theme);

    // Pass 2: Modifier fill
    for (const region of modRegions) {
        if (!region.modifierType || !region.modifierDensity) continue;

        const modColor = theme.modColor[region.modifierType as ModifierType];
        let opacity = DENSITY_OPACITY[region.modifierDensity as ModifierDensity];
        let color = modColor;

        if (ATLAS_PHASE >= 3) {
            if (region.modifierType === 'mountain') {
                color = blendHex(theme.land, modColor ?? theme.land, 0.88);
                opacity = 0.14;
            } else if (region.modifierType === 'forest') {
                opacity = 0.04;
            } else if (region.modifierType === 'lake') {
                opacity = 0.04;
            }
        }
        if (!color) continue;

        const loops = extractRegionOutlines(region.tileIds, tileSize);
        ctx.beginPath();
        traceLoops(ctx, loops);
        ctx.fillStyle = rgbaString(color, opacity);
        ctx.fill();
    }

    // Pass 3: Biome transition blending
    drawBiomeTransitions(ctx, cells, tileSize, theme);

    // Pass 4: Multi-fringe coastlines
    if (ATLAS_PHASE >= 2) {
        for (const layer of FRINGE_LAYERS) {
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.lineWidth = layer.width;
            ctx.strokeStyle = rgbaString(theme.stroke, layer.opacity);

            for (const region of landRegions) {
                const smooth = smoothedByRegionId.get(region.id)!;
                const wobbled = wobbleLoops(smooth, region.id, layer.amplitude * 0.6, layer.seedOffset);
                ctx.beginPath();
                traceSmoothLoops(ctx, wobbled);
                ctx.stroke();
            }
        }
    }

    // Pass 5: Modifier wash overlay
    if (ATLAS_PHASE >= 2) {
        const landByTile = new Map<string, Region>();
        for (const lr of landRegions) {
            for (const tid of lr.tileIds) landByTile.set(tid, lr);
        }

        for (const region of modRegions) {
            if (!region.modifierType || !region.modifierDensity) continue;
            if (region.modifierType === 'mountain' || region.modifierType === 'forest') continue;

            const color = theme.modColor[region.modifierType as ModifierType];
            if (!color) continue;

            const parentLand = landByTile.get(region.tileIds[0]);
            if (!parentLand) continue;

            ctx.save();

            const smoothLand = smoothedByRegionId.get(parentLand.id);
            ctx.beginPath();
            if (smoothLand) {
                traceSmoothLoops(ctx, smoothLand);
            } else {
                const landLoops = extractRegionOutlines(parentLand.tileIds, tileSize);
                traceRoundedLoops(ctx, landLoops, CORNER_RADIUS);
            }
            ctx.clip();

            const modLoops = extractRegionOutlines(region.tileIds, tileSize);
            ctx.beginPath();
            traceLoops(ctx, modLoops);
            ctx.lineWidth = WASH_EXPANSION;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.strokeStyle = rgbaString(color, WASH_OPACITY);
            ctx.stroke();

            ctx.restore();
        }
    }

    // Phase 3+ illustrated terrain features
    if (ATLAS_PHASE >= 3) {
        const lakeRegions = modRegions.filter(r => r.modifierType === 'lake');
        drawModifierAssets(ctx, regionsWithAssets(lakeRegions, 'lake'), tileSize);
        drawIllustratedLakes(ctx, regionsWithoutAssets(lakeRegions, 'lake'), cells, tileSize, theme);

        const wetlandRegions = modRegions.filter(r => r.modifierType === 'wetland');
        drawModifierAssets(ctx, regionsWithAssets(wetlandRegions, 'wetland'), tileSize);
        drawIllustratedWetlands(ctx, regionsWithoutAssets(wetlandRegions, 'wetland'), cells, tileSize, theme);

        const forestRegions = modRegions.filter(r => r.modifierType === 'forest');
        if (getCachedForestTileset()) {
            drawForestTileset(ctx, forestRegions, tileSize);
        } else {
            drawModifierAssets(ctx, regionsWithAssets(forestRegions, 'forest'), tileSize);
            drawForestTrees(ctx, regionsWithoutAssets(forestRegions, 'forest'), cells, tileSize, theme);
        }

        const mountainRegions = modRegions.filter(r => r.modifierType === 'mountain');
        drawModifierAssets(ctx, regionsWithAssets(mountainRegions, 'mountain'), tileSize);
        drawMountainHachures(ctx, regionsWithoutAssets(mountainRegions, 'mountain'), cells, tileSize, theme);
    }

    // Elevation shadow pass (hillshade)
    drawElevationShadow(ctx, cells, landRegions, smoothedByRegionId, canvasW, canvasH, tileSize);

    // Final pass: Directional light
    drawDirectionalLightSmooth(ctx, landRegions, smoothedByRegionId, canvasW, canvasH);
}
