import type { WorldCell } from './worldBrush';

/**
 * Builds an RGBA mask where Earth-textured cells are white (1.0) and others black (0.0).
 * The mask is generated in world-space and can be sampled directly with vMapUv.
 */
export function buildEarthMaskImage(
    cells: Record<string, WorldCell>,
    gridCols: number,
    gridRows: number,
    outWidth: number,
    outHeight: number,
): ImageData {
    const data = new Uint8ClampedArray(outWidth * outHeight * 4);

    const cellW = outWidth / gridCols;
    const cellH = outHeight / gridRows;
    for (let row = 0; row < gridRows; row++) {
        for (let col = 0; col < gridCols; col++) {
            const cell = cells[`${col},${row}`];
            if (!cell || cell.textureId !== 'earth') continue;

            const x0 = Math.floor(col * cellW);
            const y0 = Math.floor(row * cellH);
            const x1 = Math.ceil((col + 1) * cellW);
            const y1 = Math.ceil((row + 1) * cellH);

            for (let y = y0; y < y1 && y < outHeight; y++) {
                for (let x = x0; x < x1 && x < outWidth; x++) {
                    const i = (y * outWidth + x) * 4;
                    data[i] = 255;
                    data[i + 1] = 255;
                    data[i + 2] = 255;
                    data[i + 3] = 255;
                }
            }
        }
    }

    return new ImageData(data, outWidth, outHeight);
}
