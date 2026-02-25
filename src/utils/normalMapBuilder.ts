/**
 * Generates a tangent-space normal map from a heightmap using the Sobel operator.
 * Returns RGBA ImageData suitable for OffscreenCanvas → ImageBitmap transfer.
 */
export function buildNormalMap(
    heightmap: Float32Array,
    width: number,
    height: number,
    strength: number = 4.0,
): ImageData {
    const data = new Uint8ClampedArray(width * height * 4);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const xPrev = Math.max(0, x - 1);
            const xNext = Math.min(width - 1, x + 1);
            const yPrev = Math.max(0, y - 1);
            const yNext = Math.min(height - 1, y + 1);

            const dX = heightmap[y * width + xNext] - heightmap[y * width + xPrev];
            const dY = heightmap[yNext * width + x] - heightmap[yPrev * width + x];

            const nx = -dX * strength;
            const ny = -dY * strength;
            const nz = 1.0;
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

            const i = (y * width + x) * 4;
            data[i]     = ((nx / len) * 0.5 + 0.5) * 255;
            data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
            data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
            data[i + 3] = 255;
        }
    }

    return new ImageData(data, width, height);
}
