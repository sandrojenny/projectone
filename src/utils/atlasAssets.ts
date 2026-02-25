import type { ModifierType, ModifierDensity } from './worldBrush';

const BASE_PATH = '/atlas';

export const FOREST_TILESET_PATH = `${BASE_PATH}/forest-tileset.png`;
export const EARTH_TILE_PATH = `${BASE_PATH}/earth-tile.png`;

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

export type DrawableAsset = HTMLImageElement | ImageBitmap;

export function assetWidth(asset: DrawableAsset): number {
    return asset instanceof HTMLImageElement ? asset.naturalWidth : asset.width;
}

export function assetHeight(asset: DrawableAsset): number {
    return asset instanceof HTMLImageElement ? asset.naturalHeight : asset.height;
}

const isWorker = typeof window === 'undefined';

const imageCache = new Map<string, DrawableAsset>();
const loadPromises = new Map<string, Promise<DrawableAsset | null>>();

function loadImage(src: string): Promise<DrawableAsset | null> {
    const cached = imageCache.get(src);
    if (cached) {
        if (cached instanceof HTMLImageElement) {
            if (cached.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
        } else {
            return Promise.resolve(cached);
        }
    }

    let promise = loadPromises.get(src);
    if (promise) return promise;

    if (isWorker) {
        promise = fetch(src)
            .then((res) => {
                if (!res.ok) return null;
                return res.blob();
            })
            .then((blob) => {
                if (!blob) return null;
                return createImageBitmap(blob);
            })
            .then((bitmap) => {
                if (bitmap) imageCache.set(src, bitmap);
                return bitmap;
            })
            .catch(() => null);
    } else {
        promise = new Promise<DrawableAsset | null>((resolve) => {
            const img = new Image();
            img.onload = () => {
                imageCache.set(src, img);
                resolve(img);
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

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

export function preloadAsset(src: string): Promise<DrawableAsset | null> {
    return loadImage(src);
}

export function getCachedImage(src: string): DrawableAsset | null {
    const asset = imageCache.get(src);
    if (!asset) return null;
    if (asset instanceof HTMLImageElement) {
        return asset.complete && asset.naturalWidth > 0 ? asset : null;
    }
    return asset;
}

export function getCachedForestTileset(): DrawableAsset | null {
    return getCachedImage(FOREST_TILESET_PATH);
}

export function getCachedEarthTile(): DrawableAsset | null {
    return getCachedImage(EARTH_TILE_PATH);
}

export async function preloadAllAssets(): Promise<void> {
    const paths = new Set<string>();
    paths.add(FOREST_TILESET_PATH);
    paths.add(EARTH_TILE_PATH);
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
