import React, { useRef, useEffect, useState } from 'react';
import type { Region } from '../../utils/worldRegions';
import { parseKey } from '../../utils/worldRegions';
import type { WorldCell, ModifierType, ModifierDensity } from '../../utils/worldBrush';
import type { SurfaceTheme } from '../../utils/worldTheme';
import { DENSITY_OPACITY } from '../../utils/worldTheme';
import {
    gridToIso,
    getIsoDiamondPath,
    getIsoElevatedTile,
    traceDiamond,
    traceQuad,
} from '../../utils/isometricCoords';
import type { IsoDiamond } from '../../utils/isometricCoords';

export interface IsometricCanvasRendererProps {
    regions: Region[];
    cells: Record<string, WorldCell>;
    gridCols: number;
    gridRows: number;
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

function seededRandom(seed: number): number {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

const ELEVATION_SCALE = 0.3;
const LAND_FILL_OPACITY = 0.92;
const LEFT_FACE_DARKEN = 0.72;
const RIGHT_FACE_DARKEN = 0.85;

function getElevation(cell: WorldCell | undefined, tileHeight: number): number {
    if (!cell) return 0;
    if (cell.modifier?.type === 'mountain') {
        return cell.heightLevel * tileHeight * ELEVATION_SCALE;
    }
    return 0;
}

function drawIsoOcean(
    ctx: CanvasRenderingContext2D,
    theme: SurfaceTheme,
    canvasW: number,
    canvasH: number,
) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, rgbaString(theme.oceanShallow, 0.06));
    grad.addColorStop(1, rgbaString(theme.oceanDeep, 0.10));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
}

function drawIsoGrid(
    ctx: CanvasRenderingContext2D,
    gridCols: number,
    gridRows: number,
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    ctx.strokeStyle = rgbaString(theme.grid, 0.06);
    ctx.lineWidth = 0.5;

    for (let col = 0; col < gridCols; col++) {
        for (let row = 0; row < gridRows; row++) {
            const diamond = getIsoDiamondPath(col, row, tileWidth, tileHeight);
            ctx.beginPath();
            traceDiamond(ctx, offsetDiamond(diamond, originX, originY));
            ctx.stroke();
        }
    }
}

function offsetDiamond(d: IsoDiamond, ox: number, oy: number): IsoDiamond {
    return {
        top:    { x: d.top.x + ox,    y: d.top.y + oy },
        right:  { x: d.right.x + ox,  y: d.right.y + oy },
        bottom: { x: d.bottom.x + ox, y: d.bottom.y + oy },
        left:   { x: d.left.x + ox,   y: d.left.y + oy },
    };
}

interface SortedTile {
    col: number;
    row: number;
    cell: WorldCell;
    key: string;
}

function getSortedTiles(cells: Record<string, WorldCell>): SortedTile[] {
    const tiles: SortedTile[] = [];
    for (const key of Object.keys(cells)) {
        const [col, row] = parseKey(key);
        tiles.push({ col, row, cell: cells[key], key });
    }
    tiles.sort((a, b) => {
        const sumA = a.col + a.row;
        const sumB = b.col + b.row;
        if (sumA !== sumB) return sumA - sumB;
        return a.col - b.col;
    });
    return tiles;
}

function drawLandTiles(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    cells: Record<string, WorldCell>,
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    for (const { col, row, cell } of tiles) {
        const elevation = getElevation(cell, tileHeight);
        const hasMod = !!cell.modifier;

        let fillColor: string;
        let fillAlpha: number;

        if (hasMod) {
            const modColor = theme.modColor[cell.modifier!.type];
            fillAlpha = DENSITY_OPACITY[cell.modifier!.density] * 0.85;
            const landBlend = 0.5;
            const [lr, lg, lb] = hexToRgb(theme.land);
            const [mr, mg, mb] = hexToRgb(modColor);
            const r = Math.round(lr * landBlend + mr * (1 - landBlend));
            const g = Math.round(lg * landBlend + mg * (1 - landBlend));
            const b = Math.round(lb * landBlend + mb * (1 - landBlend));
            fillColor = `rgba(${r},${g},${b},${fillAlpha})`;
        } else {
            fillColor = adjustedRgba(theme.land, 1.0, LAND_FILL_OPACITY);
            fillAlpha = LAND_FILL_OPACITY;
        }

        if (elevation > 0) {
            const elevated = getIsoElevatedTile(col, row, tileWidth, tileHeight, elevation);
            const topD = offsetDiamond(elevated.topFace, originX, originY);
            const leftF = elevated.leftFace.map(p => ({ x: p.x + originX, y: p.y + originY })) as [
                { x: number; y: number }, { x: number; y: number },
                { x: number; y: number }, { x: number; y: number }
            ];
            const rightF = elevated.rightFace.map(p => ({ x: p.x + originX, y: p.y + originY })) as [
                { x: number; y: number }, { x: number; y: number },
                { x: number; y: number }, { x: number; y: number }
            ];

            ctx.beginPath();
            traceQuad(ctx, leftF);
            ctx.fillStyle = hasMod
                ? adjustedRgba(theme.modColor[cell.modifier!.type], LEFT_FACE_DARKEN, fillAlpha)
                : adjustedRgba(theme.land, LEFT_FACE_DARKEN, LAND_FILL_OPACITY);
            ctx.fill();

            ctx.beginPath();
            traceQuad(ctx, rightF);
            ctx.fillStyle = hasMod
                ? adjustedRgba(theme.modColor[cell.modifier!.type], RIGHT_FACE_DARKEN, fillAlpha)
                : adjustedRgba(theme.land, RIGHT_FACE_DARKEN, LAND_FILL_OPACITY);
            ctx.fill();

            ctx.beginPath();
            traceDiamond(ctx, topD);
            ctx.fillStyle = fillColor;
            ctx.fill();
        } else {
            const diamond = getIsoDiamondPath(col, row, tileWidth, tileHeight);
            const d = offsetDiamond(diamond, originX, originY);

            ctx.beginPath();
            traceDiamond(ctx, d);
            ctx.fillStyle = fillColor;
            ctx.fill();
        }
    }
}

function drawCoastlines(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    cells: Record<string, WorldCell>,
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    const cellSet = new Set(Object.keys(cells));

    for (const { col, row, cell } of tiles) {
        const elevation = getElevation(cell, tileHeight);
        const diamond = getIsoDiamondPath(col, row, tileWidth, tileHeight, elevation);
        const d = offsetDiamond(diamond, originX, originY);

        const hasN = cellSet.has(`${col},${row - 1}`);
        const hasS = cellSet.has(`${col},${row + 1}`);
        const hasE = cellSet.has(`${col + 1},${row}`);
        const hasW = cellSet.has(`${col - 1},${row}`);

        if (hasN && hasS && hasE && hasW) continue;

        ctx.lineWidth = 1.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = rgbaString(theme.stroke, 0.35);

        if (!hasN) {
            ctx.beginPath();
            ctx.moveTo(d.left.x, d.left.y);
            ctx.lineTo(d.top.x, d.top.y);
            ctx.stroke();
        }
        if (!hasE) {
            ctx.beginPath();
            ctx.moveTo(d.top.x, d.top.y);
            ctx.lineTo(d.right.x, d.right.y);
            ctx.stroke();
        }
        if (!hasS) {
            ctx.beginPath();
            ctx.moveTo(d.right.x, d.right.y);
            ctx.lineTo(d.bottom.x, d.bottom.y);
            ctx.stroke();
        }
        if (!hasW) {
            ctx.beginPath();
            ctx.moveTo(d.bottom.x, d.bottom.y);
            ctx.lineTo(d.left.x, d.left.y);
            ctx.stroke();
        }
    }

    ctx.lineWidth = 0.6;
    ctx.strokeStyle = rgbaString(theme.stroke, 0.15);

    for (const { col, row, cell } of tiles) {
        const elevation = getElevation(cell, tileHeight);
        const diamond = getIsoDiamondPath(col, row, tileWidth, tileHeight, elevation);
        const d = offsetDiamond(diamond, originX, originY);

        const hasN = cellSet.has(`${col},${row - 1}`);
        const hasS = cellSet.has(`${col},${row + 1}`);
        const hasE = cellSet.has(`${col + 1},${row}`);
        const hasW = cellSet.has(`${col - 1},${row}`);

        if (hasN && hasS && hasE && hasW) continue;

        const offset = 2.5;

        if (!hasN) {
            ctx.beginPath();
            ctx.moveTo(d.left.x - offset * 0.5, d.left.y + offset);
            ctx.lineTo(d.top.x, d.top.y + offset * 1.5);
            ctx.stroke();
        }
        if (!hasE) {
            ctx.beginPath();
            ctx.moveTo(d.top.x + offset * 0.5, d.top.y + offset);
            ctx.lineTo(d.right.x + offset * 0.5, d.right.y + offset);
            ctx.stroke();
        }
        if (!hasS) {
            ctx.beginPath();
            ctx.moveTo(d.right.x + offset * 0.5, d.right.y + offset);
            ctx.lineTo(d.bottom.x, d.bottom.y + offset * 1.5);
            ctx.stroke();
        }
        if (!hasW) {
            ctx.beginPath();
            ctx.moveTo(d.bottom.x - offset * 0.5, d.bottom.y + offset);
            ctx.lineTo(d.left.x - offset * 0.5, d.left.y + offset);
            ctx.stroke();
        }
    }
}

function drawIsoForestTrees(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    const forestColor = theme.modColor.forest;
    const [fR, fG, fB] = hexToRgb(forestColor);
    const [lR, lG, lB] = hexToRgb(theme.land);
    const treeR = Math.round(fR * 0.7 + lR * 0.3);
    const treeG = Math.round(fG * 0.7 + lG * 0.3);
    const treeB = Math.round(fB * 0.7 + lB * 0.3);

    const treesPerDensity: Record<string, number> = { light: 2, medium: 4, dense: 6 };
    const treeScale: Record<string, number> = { light: 0.18, medium: 0.16, dense: 0.14 };

    for (const { col, row, cell } of tiles) {
        if (cell.modifier?.type !== 'forest') continue;
        const density = cell.modifier.density;
        const count = treesPerDensity[density] ?? 3;
        const scale = treeScale[density] ?? 0.16;

        const center = gridToIso(col, row, tileWidth, tileHeight);
        const cx = center.x + originX;
        const cy = center.y + originY;

        for (let t = 0; t < count; t++) {
            const seed = col * 3571 + row * 7919 + t * 131;
            const offX = (seededRandom(seed) * 2 - 1) * tileWidth * 0.28;
            const offY = (seededRandom(seed + 1) * 2 - 1) * tileHeight * 0.28;
            const tx = cx + offX;
            const ty = cy + offY;

            const sizeVar = 0.75 + seededRandom(seed + 2) * 0.50;
            const h = tileHeight * scale * sizeVar * 3;
            const w = h * 0.7;

            ctx.fillStyle = `rgba(${treeR},${treeG},${treeB},0.75)`;
            ctx.strokeStyle = `rgba(${Math.round(treeR * 0.6)},${Math.round(treeG * 0.55)},${Math.round(treeB * 0.5)},0.30)`;
            ctx.lineWidth = 0.5;
            ctx.lineJoin = 'round';

            ctx.beginPath();
            ctx.moveTo(tx, ty - h * 0.5);
            ctx.lineTo(tx - w * 0.4, ty + h * 0.1);
            ctx.lineTo(tx + w * 0.4, ty + h * 0.1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(tx, ty + h * 0.1);
            ctx.lineTo(tx, ty + h * 0.35);
            ctx.strokeStyle = `rgba(${Math.round(treeR * 0.5)},${Math.round(treeG * 0.45)},${Math.round(treeB * 0.4)},0.45)`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
        }
    }
}

function drawIsoMountainHachures(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    const [iR, iG, iB] = hexToRgb(theme.stroke);

    const hachureCfg: Record<string, { count: number; len: number; alpha: number }> = {
        light:  { count: 2, len: 0.20, alpha: 0.18 },
        medium: { count: 3, len: 0.26, alpha: 0.22 },
        dense:  { count: 4, len: 0.32, alpha: 0.28 },
    };

    for (const { col, row, cell } of tiles) {
        if (cell.modifier?.type !== 'mountain') continue;
        const density = cell.modifier.density;
        const cfg = hachureCfg[density] ?? hachureCfg.medium;
        const elevation = getElevation(cell, tileHeight);

        const center = gridToIso(col, row, tileWidth, tileHeight);
        const cx = center.x + originX;
        const cy = center.y + originY - elevation;

        ctx.lineCap = 'round';
        ctx.lineWidth = 0.7;

        for (let h = 0; h < cfg.count; h++) {
            const seedVal = col * 7919 + row * 104729 + h * 31;
            const variation = 0.8 + seededRandom(seedVal) * 0.4;
            const len = tileWidth * cfg.len * variation;

            const shift = (h - (cfg.count - 1) / 2) * tileHeight * 0.12;
            const sx = cx;
            const sy = cy + shift;

            ctx.strokeStyle = `rgba(${iR},${iG},${iB},${cfg.alpha})`;
            ctx.beginPath();
            ctx.moveTo(sx - len * 0.5, sy);
            ctx.lineTo(sx + len * 0.5, sy);
            ctx.stroke();
        }
    }
}

function drawIsoWetlands(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    const wetColor = theme.modColor.wetland;
    const [wR, wG, wB] = hexToRgb(wetColor);

    const reedCounts: Record<string, number> = { light: 2, medium: 3, dense: 5 };

    for (const { col, row, cell } of tiles) {
        if (cell.modifier?.type !== 'wetland') continue;
        const density = cell.modifier.density;
        const count = reedCounts[density] ?? 3;

        const center = gridToIso(col, row, tileWidth, tileHeight);
        const cx = center.x + originX;
        const cy = center.y + originY;

        for (let r = 0; r < count; r++) {
            const seed = col * 4793 + row * 8629 + r * 59;
            const ox = (seededRandom(seed) * 2 - 1) * tileWidth * 0.22;
            const oy = (seededRandom(seed + 1) * 2 - 1) * tileHeight * 0.22;
            const rx = cx + ox;
            const ry = cy + oy + tileHeight * 0.1;
            const rH = tileHeight * (0.4 + seededRandom(seed + 2) * 0.3);
            const lean = (seededRandom(seed + 3) * 2 - 1) * tileWidth * 0.04;

            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.quadraticCurveTo(rx + lean * 0.5, ry - rH * 0.5, rx + lean, ry - rH);
            ctx.strokeStyle = `rgba(${Math.round(wR * 0.7)},${Math.round(wG * 0.75)},${Math.round(wB * 0.6)},0.50)`;
            ctx.lineWidth = 0.8;
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(rx + lean, ry - rH - 1, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${Math.round(wR * 0.8)},${Math.round(wG * 0.85)},${Math.round(wB * 0.7)},0.40)`;
            ctx.fill();
        }

        ctx.strokeStyle = rgbaString(theme.stroke, 0.07);
        ctx.lineWidth = 0.4;
        for (let w = 0; w < 2; w++) {
            const wseed = col * 2311 + row * 6173 + w * 43;
            const wx = cx + (seededRandom(wseed) * 2 - 1) * tileWidth * 0.18;
            const wy = cy + tileHeight * 0.08 + w * tileHeight * 0.12;
            const ww = tileWidth * 0.12;
            ctx.beginPath();
            ctx.moveTo(wx - ww, wy);
            ctx.quadraticCurveTo(wx, wy - 1.2, wx + ww, wy);
            ctx.stroke();
        }
    }
}

function drawIsoLakes(
    ctx: CanvasRenderingContext2D,
    tiles: SortedTile[],
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
) {
    const lakeColor = theme.modColor.lake;
    const [lR, lG, lB] = hexToRgb(lakeColor);

    for (const { col, row, cell } of tiles) {
        if (cell.modifier?.type !== 'lake') continue;
        const density = cell.modifier.density;
        const waveCount = density === 'dense' ? 3 : density === 'medium' ? 2 : 1;

        const diamond = getIsoDiamondPath(col, row, tileWidth, tileHeight);
        const d = offsetDiamond(diamond, originX, originY);

        ctx.beginPath();
        traceDiamond(ctx, d);
        const grad = ctx.createLinearGradient(d.left.x, d.top.y, d.right.x, d.bottom.y);
        grad.addColorStop(0, `rgba(${Math.min(255, lR + 20)},${Math.min(255, lG + 15)},${Math.min(255, lB + 10)},0.45)`);
        grad.addColorStop(1, `rgba(${Math.round(lR * 0.8)},${Math.round(lG * 0.8)},${Math.round(lB * 0.85)},0.55)`);
        ctx.fillStyle = grad;
        ctx.fill();

        const center = gridToIso(col, row, tileWidth, tileHeight);
        const cx = center.x + originX;
        const cy = center.y + originY;

        ctx.strokeStyle = `rgba(${Math.min(255, lR + 30)},${Math.min(255, lG + 25)},${Math.min(255, lB + 20)},0.22)`;
        ctx.lineWidth = 0.5;
        ctx.lineCap = 'round';

        for (let w = 0; w < waveCount; w++) {
            const wseed = col * 5039 + row * 9311 + w * 71;
            const wy = cy - tileHeight * 0.1 + w * tileHeight * 0.12;
            const ww = tileWidth * 0.18;
            const amp = 0.8 + seededRandom(wseed) * 0.6;
            const ox = (seededRandom(wseed + 1) * 2 - 1) * tileWidth * 0.06;

            ctx.beginPath();
            ctx.moveTo(cx - ww + ox, wy);
            ctx.quadraticCurveTo(cx - ww * 0.3 + ox, wy - amp, cx + ox, wy);
            ctx.quadraticCurveTo(cx + ww * 0.3 + ox, wy + amp * 0.6, cx + ww + ox, wy);
            ctx.stroke();
        }
    }
}

function drawDirectionalLight(
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
) {
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, 'rgba(255,255,255,0.025)');
    grad.addColorStop(1, 'rgba(0,0,0,0.018)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
}

function drawIsometricScene(
    ctx: CanvasRenderingContext2D,
    regions: Region[],
    cells: Record<string, WorldCell>,
    gridCols: number,
    gridRows: number,
    tileWidth: number,
    tileHeight: number,
    originX: number,
    originY: number,
    theme: SurfaceTheme,
    canvasW: number,
    canvasH: number,
) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    drawIsoOcean(ctx, theme, canvasW, canvasH);
    drawIsoGrid(ctx, gridCols, gridRows, tileWidth, tileHeight, originX, originY, theme);

    const sortedTiles = getSortedTiles(cells);

    drawLandTiles(ctx, sortedTiles, cells, tileWidth, tileHeight, originX, originY, theme);
    drawCoastlines(ctx, sortedTiles, cells, tileWidth, tileHeight, originX, originY, theme);

    drawIsoLakes(ctx, sortedTiles, tileWidth, tileHeight, originX, originY, theme);
    drawIsoWetlands(ctx, sortedTiles, tileWidth, tileHeight, originX, originY, theme);
    drawIsoForestTrees(ctx, sortedTiles, tileWidth, tileHeight, originX, originY, theme);
    drawIsoMountainHachures(ctx, sortedTiles, tileWidth, tileHeight, originX, originY, theme);

    drawDirectionalLight(ctx, canvasW, canvasH);

    void regions;
}

export const IsometricCanvasRenderer: React.FC<IsometricCanvasRendererProps> = ({
    regions,
    cells,
    gridCols,
    gridRows,
    tileSize,
    theme,
    renderVersion,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [ready, setReady] = useState(false);

    const tileWidth = tileSize;
    const tileHeight = tileSize / 2;

    const maxElevation = tileHeight * 3 * ELEVATION_SCALE;

    const canvasWidth = (gridCols + gridRows) * tileWidth / 2 + tileWidth;
    const canvasHeight = (gridCols + gridRows) * tileHeight / 2 + tileHeight + maxElevation;

    const originX = canvasWidth / 2;
    const originY = tileHeight / 2 + maxElevation;

    useEffect(() => {
        setReady(true);
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !ready) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawIsometricScene(
            ctx, regions, cells, gridCols, gridRows,
            tileWidth, tileHeight,
            originX, originY,
            theme, canvasWidth, canvasHeight,
        );
    }, [regions, cells, gridCols, gridRows, tileSize, theme, renderVersion, ready, canvasWidth, canvasHeight, tileWidth, tileHeight, originX, originY]);

    const isoCenter = gridToIso(gridCols / 2, gridRows / 2, tileWidth, tileHeight);
    const leftOffset = -(originX + isoCenter.x);
    const topOffset = -(originY + isoCenter.y);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'absolute',
                left: leftOffset,
                top: topOffset,
                width: canvasWidth,
                height: canvasHeight,
                pointerEvents: 'none',
            }}
        />
    );
};
