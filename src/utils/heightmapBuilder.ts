import type { WorldCell } from './worldBrush';
import type { Region } from './worldRegions';
import { parseKey } from './worldRegions';
import { computeDistanceField, extractRidgePath } from './mountainRidge';
import { PerlinNoise } from './noiseField';

const HEIGHT_OCEAN = 0.0;
const HEIGHT_LAND_BASE = 0.3;
const HEIGHT_MOUNTAIN_MED = 0.6;
const HEIGHT_MOUNTAIN_DENSE = 1.0;

function cellBaseHeight(cell: WorldCell | undefined): number {
    if (!cell) return HEIGHT_OCEAN;
    if (cell.modifier?.type === 'mountain') {
        return cell.modifier.density === 'dense' ? HEIGHT_MOUNTAIN_DENSE : HEIGHT_MOUNTAIN_MED;
    }
    return HEIGHT_LAND_BASE;
}

/**
 * Build a continuous heightmap from discrete WorldCell data.
 *
 * 1. Assign base height per grid cell (ocean=0, land=0.3, mountains=0.6-1.0)
 * 2. Modulate with per-region distance fields so coastlines slope gently and
 *    mountain peaks follow ridge paths
 * 3. Bilinear-upscale to texture resolution and apply Gaussian blur
 */
export function buildHeightmap(
    cells: Record<string, WorldCell>,
    regions: Region[],
    gridCols: number,
    gridRows: number,
    outWidth: number,
    outHeight: number,
): Float32Array {
    const grid = new Float32Array(gridCols * gridRows);

    for (let r = 0; r < gridRows; r++) {
        for (let c = 0; c < gridCols; c++) {
            grid[r * gridCols + c] = cellBaseHeight(cells[`${c},${r}`]);
        }
    }

    const landRegions = regions.filter((reg) => reg.type === 'land');
    for (const region of landRegions) {
        const distField = computeDistanceField(region.tileIds);
        let maxDist = 0;
        for (const d of distField.values()) {
            if (d > maxDist) maxDist = d;
        }
        if (maxDist === 0) continue;

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const idx = row * gridCols + col;
            const base = grid[idx];
            const dist = distField.get(tileId) ?? 0;
            const t = dist / maxDist;
            grid[idx] = base + t * 0.1;
        }
    }

    const mountainRegions = regions.filter(
        (reg) => reg.type === 'modifier' && reg.modifierType === 'mountain',
    );
    for (const region of mountainRegions) {
        const distField = computeDistanceField(region.tileIds);
        const ridge = extractRidgePath(region.tileIds, distField);
        const maxDist = ridge.maxDistance;
        if (maxDist === 0) continue;

        for (const tileId of region.tileIds) {
            const [col, row] = parseKey(tileId);
            const idx = row * gridCols + col;
            const dist = distField.get(tileId) ?? 0;
            const t = dist / maxDist;
            grid[idx] = Math.max(grid[idx], HEIGHT_MOUNTAIN_MED + t * (HEIGHT_MOUNTAIN_DENSE - HEIGHT_MOUNTAIN_MED));
        }
    }

    const out = bilinearUpscale(grid, gridCols, gridRows, outWidth, outHeight);

    const perlin = new PerlinNoise(7919);
    for (let y = 0; y < outHeight; y++) {
        for (let x = 0; x < outWidth; x++) {
            const i = y * outWidth + x;
            if (out[i] > 0.05) {
                out[i] += perlin.fbm(x * 0.003, y * 0.003, 2, 2.0, 0.5) * 0.05;
            }
        }
    }

    gaussianBlur(out, outWidth, outHeight, 3);
    gaussianBlur(out, outWidth, outHeight, 3);

    return out;
}

function bilinearUpscale(
    src: Float32Array,
    srcW: number,
    srcH: number,
    dstW: number,
    dstH: number,
): Float32Array {
    const dst = new Float32Array(dstW * dstH);
    const xRatio = srcW / dstW;
    const yRatio = srcH / dstH;

    for (let y = 0; y < dstH; y++) {
        const srcY = y * yRatio;
        const y0 = Math.floor(srcY);
        const y1 = Math.min(y0 + 1, srcH - 1);
        const fy = srcY - y0;

        for (let x = 0; x < dstW; x++) {
            const srcX = x * xRatio;
            const x0 = Math.floor(srcX);
            const x1 = Math.min(x0 + 1, srcW - 1);
            const fx = srcX - x0;

            const v00 = src[y0 * srcW + x0];
            const v10 = src[y0 * srcW + x1];
            const v01 = src[y1 * srcW + x0];
            const v11 = src[y1 * srcW + x1];

            dst[y * dstW + x] =
                v00 * (1 - fx) * (1 - fy) +
                v10 * fx * (1 - fy) +
                v01 * (1 - fx) * fy +
                v11 * fx * fy;
        }
    }

    return dst;
}

function gaussianBlur(data: Float32Array, w: number, h: number, radius: number): void {
    const kernel = buildGaussianKernel(radius);
    const kLen = kernel.length;
    const kHalf = (kLen - 1) / 2;

    const tmp = new Float32Array(w * h);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let sum = 0;
            for (let k = 0; k < kLen; k++) {
                const sx = Math.min(w - 1, Math.max(0, x + k - kHalf));
                sum += data[y * w + sx] * kernel[k];
            }
            tmp[y * w + x] = sum;
        }
    }

    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
            let sum = 0;
            for (let k = 0; k < kLen; k++) {
                const sy = Math.min(h - 1, Math.max(0, y + k - kHalf));
                sum += tmp[sy * w + x] * kernel[k];
            }
            data[y * w + x] = sum;
        }
    }
}

function buildGaussianKernel(radius: number): Float32Array {
    const size = radius * 2 + 1;
    const kernel = new Float32Array(size);
    const sigma = radius / 2;
    let sum = 0;

    for (let i = 0; i < size; i++) {
        const x = i - radius;
        kernel[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
        sum += kernel[i];
    }

    for (let i = 0; i < size; i++) {
        kernel[i] /= sum;
    }

    return kernel;
}
