/**
 * Classic 2D Perlin noise with seeded permutation table,
 * plus Fractal Brownian Motion (fbm) for multi-octave layering.
 */

const GRAD2: [number, number][] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
];

function buildPerm(seed: number): Uint8Array {
    const p = new Uint8Array(512);
    const base = new Uint8Array(256);
    for (let i = 0; i < 256; i++) base[i] = i;

    let s = seed | 0;
    for (let i = 255; i > 0; i--) {
        s = (s * 1664525 + 1013904223) | 0;
        const j = ((s >>> 0) % (i + 1));
        const tmp = base[i];
        base[i] = base[j];
        base[j] = tmp;
    }
    for (let i = 0; i < 256; i++) {
        p[i] = base[i];
        p[i + 256] = base[i];
    }
    return p;
}

function fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function dot2(g: [number, number], x: number, y: number): number {
    return g[0] * x + g[1] * y;
}

export class PerlinNoise {
    private perm: Uint8Array;

    constructor(seed: number = 0) {
        this.perm = buildPerm(seed);
    }

    noise2d(x: number, y: number): number {
        const p = this.perm;
        const xi = Math.floor(x) & 255;
        const yi = Math.floor(y) & 255;
        const xf = x - Math.floor(x);
        const yf = y - Math.floor(y);
        const u = fade(xf);
        const v = fade(yf);

        const aa = p[p[xi] + yi] & 7;
        const ab = p[p[xi] + yi + 1] & 7;
        const ba = p[p[xi + 1] + yi] & 7;
        const bb = p[p[xi + 1] + yi + 1] & 7;

        const x1 = lerp(dot2(GRAD2[aa], xf, yf), dot2(GRAD2[ba], xf - 1, yf), u);
        const x2 = lerp(dot2(GRAD2[ab], xf, yf - 1), dot2(GRAD2[bb], xf - 1, yf - 1), u);
        return lerp(x1, x2, v);
    }

    fbm(
        x: number,
        y: number,
        octaves: number = 4,
        lacunarity: number = 2.0,
        persistence: number = 0.5,
    ): number {
        let value = 0;
        let amplitude = 1;
        let frequency = 1;
        let maxAmp = 0;

        for (let i = 0; i < octaves; i++) {
            value += this.noise2d(x * frequency, y * frequency) * amplitude;
            maxAmp += amplitude;
            amplitude *= persistence;
            frequency *= lacunarity;
        }
        return value / maxAmp;
    }
}

function lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
}

/**
 * Generates a full-canvas noise field as Float32Array in [-1, 1].
 */
export function buildNoiseField(
    width: number,
    height: number,
    frequency: number,
    octaves: number = 4,
    seed: number = 42,
): Float32Array {
    const perlin = new PerlinNoise(seed);
    const out = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            out[y * width + x] = perlin.fbm(x * frequency, y * frequency, octaves);
        }
    }
    return out;
}
