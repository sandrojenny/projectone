import type { WorldCell } from './worldBrush';
import { parseKey } from './worldRegions';

const ROUGHNESS_OCEAN = 0.05;
const ROUGHNESS_LAKE = 0.10;
const ROUGHNESS_WETLAND = 0.40;
const ROUGHNESS_LAND = 0.70;
const ROUGHNESS_FOREST = 0.75;
const ROUGHNESS_MOUNTAIN = 0.85;

function cellRoughness(cell: WorldCell | undefined): number {
    if (!cell) return ROUGHNESS_OCEAN;
    if (cell.modifier) {
        switch (cell.modifier.type) {
            case 'lake': return ROUGHNESS_LAKE;
            case 'wetland': return ROUGHNESS_WETLAND;
            case 'forest': return ROUGHNESS_FOREST;
            case 'mountain': return ROUGHNESS_MOUNTAIN;
        }
    }
    return ROUGHNESS_LAND;
}

/**
 * Builds a roughness map as ImageData (green channel = roughness value 0-255).
 * MeshStandardMaterial reads the green channel from roughnessMap by default.
 * Uses bilinear upscaling and Gaussian blur for smooth transitions.
 */
export function buildRoughnessMap(
    cells: Record<string, WorldCell>,
    gridCols: number,
    gridRows: number,
    outWidth: number,
    outHeight: number,
): ImageData {
    const grid = new Float32Array(gridCols * gridRows);
    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            grid[r * gridCols + c] = cellRoughness(cells[`${c},${r}`]);
        }
    }

    const upscaled = bilinearUpscale(grid, gridCols, gridRows, outWidth, outHeight);
    gaussBlur(upscaled, outWidth, outHeight, 4);

    const data = new Uint8ClampedArray(outWidth * outHeight * 4);
    for (let i = 0; i < upscaled.length; i++) {
        const v = Math.round(upscaled[i] * 255);
        const j = i * 4;
        data[j] = v;
        data[j + 1] = v;
        data[j + 2] = v;
        data[j + 3] = 255;
    }
    return new ImageData(data, outWidth, outHeight);
}

function bilinearUpscale(
    src: Float32Array, srcW: number, srcH: number,
    dstW: number, dstH: number,
): Float32Array {
    const dst = new Float32Array(dstW * dstH);
    const xR = srcW / dstW;
    const yR = srcH / dstH;
    for (let y = 0; y < dstH; y++) {
        const sy = y * yR;
        const y0 = Math.floor(sy);
        const y1 = Math.min(y0 + 1, srcH - 1);
        const fy = sy - y0;
        for (let x = 0; x < dstW; x++) {
            const sx = x * xR;
            const x0 = Math.floor(sx);
            const x1 = Math.min(x0 + 1, srcW - 1);
            const fx = sx - x0;
            dst[y * dstW + x] =
                src[y0 * srcW + x0] * (1 - fx) * (1 - fy) +
                src[y0 * srcW + x1] * fx * (1 - fy) +
                src[y1 * srcW + x0] * (1 - fx) * fy +
                src[y1 * srcW + x1] * fx * fy;
        }
    }
    return dst;
}

function gaussBlur(data: Float32Array, w: number, h: number, radius: number): void {
    const size = radius * 2 + 1;
    const kernel = new Float32Array(size);
    const sigma = radius / 2;
    let sum = 0;
    for (let i = 0; i < size; i++) {
        const x = i - radius;
        kernel[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
        sum += kernel[i];
    }
    for (let i = 0; i < size; i++) kernel[i] /= sum;

    const tmp = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let k = 0; k < size; k++) {
                const sx = Math.min(w - 1, Math.max(0, x + k - radius));
                s += data[y * w + sx] * kernel[k];
            }
            tmp[y * w + x] = s;
        }
    }
    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
            let s = 0;
            for (let k = 0; k < size; k++) {
                const sy = Math.min(h - 1, Math.max(0, y + k - radius));
                s += tmp[sy * w + x] * kernel[k];
            }
            data[y * w + x] = s;
        }
    }
}
