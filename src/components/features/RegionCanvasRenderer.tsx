import React, { useRef, useEffect, useState } from 'react';
import type { Region } from '../../utils/worldRegions';
import { extractRegionOutlines, parseKey } from '../../utils/worldRegions';
import type { WorldCell, ModifierType, ModifierDensity } from '../../utils/worldBrush';
import type { SurfaceTheme } from '../../utils/worldTheme';
import { DENSITY_OPACITY } from '../../utils/worldTheme';
import { computeDistanceField, extractRidgePath } from '../../utils/mountainRidge';
import { preloadAllAssets, getAssetPath, getCachedImage, getCachedForestTileset } from '../../utils/atlasAssets';

export interface RegionCanvasRendererProps {
    regions: Region[];
    cells: Record<string, WorldCell>;
    gridSize: number;
    tileSize: number;
    theme: SurfaceTheme;
    renderVersion: number;
}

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

const ATLAS_PHASE = 3;
const LAND_FILL_OPACITY = 0.90;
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

// --- Biome transition blending ---------------------------------------------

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

// --- Directional light overlay ---------------------------------------------

function drawDirectionalLight(
    ctx: CanvasRenderingContext2D,
    landRegions: Region[],
    tileSize: number,
) {
    if (landRegions.length === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const canvasW = ctx.canvas.width / dpr;
    const canvasH = ctx.canvas.height / dpr;

    ctx.save();

    ctx.beginPath();
    for (const region of landRegions) {
        const loops = extractRegionOutlines(region.tileIds, tileSize);
        traceRoundedLoops(ctx, loops, CORNER_RADIUS);
    }
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, `rgba(255,255,255,${LIGHT_BRIGHT_ALPHA})`);
    grad.addColorStop(1, `rgba(0,0,0,${LIGHT_SHADOW_ALPHA})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.restore();
}

// --- External atlas assets -------------------------------------------------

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

    const cellW = img.naturalWidth / FOREST_TILESET_COLS;
    const cellH = img.naturalHeight / FOREST_TILESET_ROWS;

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

// --- Mountain hachures (integrated, hand-drawn style) -----------------------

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

// --- Forest: individual stylized trees (integrated with land) ----------------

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

// --- Illustrated wetland rendering -----------------------------------------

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

                // Tuft at the top
                const tipX = reedX + lean;
                const tipY = reedBaseY - reedH;
                ctx.beginPath();
                ctx.arc(tipX, tipY - 1.5, 1.8, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${Math.round(wR * 0.8)},${Math.round(wG * 0.85)},${Math.round(wB * 0.7)},0.40)`;
                ctx.fill();
            }

            // Subtle water ripple marks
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

// --- Illustrated lake rendering --------------------------------------------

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

        // Draw region-level water fill with gradient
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

        // Horizontal wave lines for water texture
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

// --- Ocean rendering -------------------------------------------------------

function drawOceanBase(ctx: CanvasRenderingContext2D, theme: SurfaceTheme) {
    const dpr = window.devicePixelRatio || 1;
    const w = ctx.canvas.width / dpr;
    const h = ctx.canvas.height / dpr;
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
}

function drawCoastalShallows(
    ctx: CanvasRenderingContext2D,
    landRegions: Region[],
    tileSize: number,
    theme: SurfaceTheme,
) {
    if (landRegions.length === 0) return;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = COASTAL_SHALLOWS_WIDTH;
    ctx.strokeStyle = rgbaString(theme.oceanShallow, COASTAL_SHALLOWS_ALPHA);

    for (const region of landRegions) {
        const loops = extractRegionOutlines(region.tileIds, tileSize);
        ctx.beginPath();
        traceRoundedLoops(ctx, loops, CORNER_RADIUS);
        ctx.stroke();
    }
}

function drawOceanCurrents(
    ctx: CanvasRenderingContext2D,
    theme: SurfaceTheme,
) {
    const dpr = window.devicePixelRatio || 1;
    const w = ctx.canvas.width / dpr;
    const h = ctx.canvas.height / dpr;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, rgbaString(theme.oceanDeep, 0));
    grad.addColorStop(0.5, rgbaString(theme.oceanDeep, OCEAN_CURRENT_MAX_ALPHA * 0.6));
    grad.addColorStop(1, rgbaString(theme.oceanDeep, OCEAN_CURRENT_MAX_ALPHA));

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
}

// --- Region draw pipeline --------------------------------------------------

function drawRegions(
    ctx: CanvasRenderingContext2D,
    regions: Region[],
    cells: Record<string, WorldCell>,
    tileSize: number,
    theme: SurfaceTheme,
) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    const landRegions = regions.filter((r) => r.type === 'land');
    const modRegions = regions.filter((r) => r.type === 'modifier');

    // Pass 0a: Ocean base fill
    if (ATLAS_PHASE >= 2) {
        drawOceanBase(ctx, theme);
    }

    // Pass 0b: Coastal shallows (warm band around land masses)
    if (ATLAS_PHASE >= 2) {
        drawCoastalShallows(ctx, landRegions, tileSize, theme);
    }

    // Pass 0c: Ocean current gradient (subtle diagonal depth)
    if (ATLAS_PHASE >= 2) {
        drawOceanCurrents(ctx, theme);
    }

    // Pass 1: Land fill with per-region tone modulation (rounded corners)
    for (const region of landRegions) {
        const loops = extractRegionOutlines(region.tileIds, tileSize);
        ctx.beginPath();
        traceRoundedLoops(ctx, loops, CORNER_RADIUS);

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

    // Pass 2: Modifier fill (integrated, blended with land for mountain/forest)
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

    // Pass 3: Biome transition blending (soft edges between biome types)
    drawBiomeTransitions(ctx, cells, tileSize, theme);

    // Pass 4: Multi-fringe coastlines
    if (ATLAS_PHASE >= 2) {
        for (const layer of FRINGE_LAYERS) {
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.lineWidth = layer.width;
            ctx.strokeStyle = rgbaString(theme.stroke, layer.opacity);

            for (const region of landRegions) {
                const loops = extractRegionOutlines(region.tileIds, tileSize);
                const wobbled = wobbleLoops(loops, region.id, layer.amplitude, layer.seedOffset);
                ctx.beginPath();
                traceLoops(ctx, wobbled);
                ctx.stroke();
            }
        }
    }

    // Pass 5: Modifier wash overlay (clipped to parent land region)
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

            const landLoops = extractRegionOutlines(parentLand.tileIds, tileSize);
            ctx.beginPath();
            traceRoundedLoops(ctx, landLoops, CORNER_RADIUS);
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

    // --- Phase 3+ passes (illustrated terrain features, external assets or fallback) ---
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

    // Final pass: Directional light (clipped to all land)
    drawDirectionalLight(ctx, landRegions, tileSize);
}

export const RegionCanvasRenderer: React.FC<RegionCanvasRendererProps> = ({
    regions,
    cells,
    gridSize,
    tileSize,
    theme,
    renderVersion,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [assetsLoaded, setAssetsLoaded] = useState(false);

    const canvasWidth = gridSize * tileSize;
    const canvasHeight = gridSize * tileSize;

    useEffect(() => {
        preloadAllAssets().then(() => setAssetsLoaded(true));
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawRegions(ctx, regions, cells, tileSize, theme);
    }, [regions, cells, gridSize, tileSize, theme, renderVersion, assetsLoaded, canvasWidth, canvasHeight]);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'absolute',
                left: -(gridSize / 2) * tileSize,
                top: -(gridSize / 2) * tileSize,
                width: canvasWidth,
                height: canvasHeight,
                pointerEvents: 'none',
            }}
        />
    );
};
