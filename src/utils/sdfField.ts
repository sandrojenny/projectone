import type { WorldCell } from './worldBrush';
import { parseKey } from './worldRegions';

const INF = 1e9;

/**
 * Builds a pixel-resolution signed distance field from the WorldCell grid.
 * Positive values = inside land, negative = ocean.
 * Uses a Chamfer 3-4 distance transform (two O(n) passes).
 */
export function buildSdfField(
    cells: Record<string, WorldCell>,
    gridCols: number,
    gridRows: number,
    outWidth: number,
    outHeight: number,
): Float32Array {
    const cellW = outWidth / gridCols;
    const cellH = outHeight / gridRows;

    const land = new Uint8Array(outWidth * outHeight);
    for (const key of Object.keys(cells)) {
        const [col, row] = parseKey(key);
        const x0 = Math.round(col * cellW);
        const y0 = Math.round(row * cellH);
        const x1 = Math.round((col + 1) * cellW);
        const y1 = Math.round((row + 1) * cellH);
        for (let y = y0; y < y1 && y < outHeight; y++) {
            for (let x = x0; x < x1 && x < outWidth; x++) {
                land[y * outWidth + x] = 1;
            }
        }
    }

    const distInside = chamferDT(land, outWidth, outHeight, 1);
    const distOutside = chamferDT(land, outWidth, outHeight, 0);

    const sdf = new Float32Array(outWidth * outHeight);
    for (let i = 0; i < sdf.length; i++) {
        sdf[i] = distInside[i] - distOutside[i];
    }
    return sdf;
}

/**
 * Chamfer 3-4 distance transform.
 * Computes the distance from every pixel with value != targetVal
 * to the nearest pixel with value == targetVal.
 */
function chamferDT(
    mask: Uint8Array,
    w: number,
    h: number,
    targetVal: number,
): Float32Array {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) {
        d[i] = mask[i] === targetVal ? 0 : INF;
    }

    // Forward pass (top-left to bottom-right)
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

    // Backward pass (bottom-right to top-left)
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

    // Normalize: Chamfer 3-4 approximates Euclidean distance when divided by 3
    for (let i = 0; i < d.length; i++) {
        d[i] /= 3;
    }

    return d;
}
