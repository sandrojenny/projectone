import type { ModifierType, ModifierDensity } from './worldBrush';

const BASE_PATH = '/atlas';

/** Path to forest tileset (5×10 sprite-sheet). Falls back to per-density assets if not present. */
export const FOREST_TILESET_PATH = `${BASE_PATH}/forest-tileset.png`;

export const ATLAS_ASSETS: Record<ModifierType, Partial<Record<ModifierDensity, string>>> = {
    mountain: {
        light: `${BASE_PATH}/mountain-light.svg`,
        medium: `${BASE_PATH}/mountain-medium.svg`,
        dense: `${BASE_PATH}/mountain-dense.svg`,
    },
    forest: {
        light: `${BASE_PATH}/forest-light.svg`,
        medium: `${BASE_PATH}/forest-medium.svg`,
        dense: `${BASE_PATH}/forest-dense.svg`,
    },
    wetland: {
        light: `${BASE_PATH}/wetland-light.svg`,
        medium: `${BASE_PATH}/wetland-medium.svg`,
        dense: `${BASE_PATH}/wetland-dense.svg`,
    },
    lake: {
        light: `${BASE_PATH}/lake-light.svg`,
        medium: `${BASE_PATH}/lake-medium.svg`,
        dense: `${BASE_PATH}/lake-dense.svg`,
    },
};

const imageCache = new Map<string, HTMLImageElement>();
const loadPromises = new Map<string, Promise<HTMLImageElement | null>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
    const cached = imageCache.get(src);
    if (cached?.complete && cached.naturalWidth > 0) {
        return Promise.resolve(cached);
    }

    let promise = loadPromises.get(src);
    if (promise) return promise;

    promise = new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => {
            imageCache.set(src, img);
            resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = src;
    });

    loadPromises.set(src, promise);
    return promise;
}

export function getAssetPath(modType: ModifierType, density?: ModifierDensity): string | null {
    const byType = ATLAS_ASSETS[modType];
    if (!byType) return null;

    if (density && byType[density]) {
        return byType[density] ?? null;
    }

    const fallback = `${BASE_PATH}/${modType}.svg`;
    return fallback;
}

export function preloadAsset(src: string): Promise<HTMLImageElement | null> {
    return loadImage(src);
}

export function getCachedImage(src: string): HTMLImageElement | null {
    const img = imageCache.get(src);
    return img?.complete && img.naturalWidth > 0 ? img : null;
}

export function getCachedForestTileset(): HTMLImageElement | null {
    return getCachedImage(FOREST_TILESET_PATH);
}

export async function preloadAllAssets(): Promise<void> {
    const paths = new Set<string>();
    paths.add(FOREST_TILESET_PATH);
    for (const modType of Object.keys(ATLAS_ASSETS) as ModifierType[]) {
        const byType = ATLAS_ASSETS[modType];
        if (byType) {
            for (const path of Object.values(byType)) {
                if (path) paths.add(path);
            }
            const fallback = `${BASE_PATH}/${modType}.svg`;
            paths.add(fallback);
        }
    }
    await Promise.all([...paths].map(loadImage));
}
