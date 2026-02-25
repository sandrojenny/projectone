import { useRef, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useStore } from '../store/useStore';
import type { CelestialBody } from '../store/useStore';
import { SURFACE_THEMES } from '../utils/worldTheme';
import type { SurfaceTheme } from '../utils/worldTheme';
import type { WorldCell } from '../utils/worldBrush';
import { RegionEngine } from '../utils/regionEngine';
import { drawRegions } from '../utils/drawRegions';
import { preloadAllAssets } from '../utils/atlasAssets';
import { buildHeightmap } from '../utils/heightmapBuilder';
import { buildNormalMap } from '../utils/normalMapBuilder';
import { buildRoughnessMap } from '../utils/roughnessMapBuilder';
import { buildEarthMaskImage } from '../utils/earthMaskBuilder';

const TEX_W = 1024;
const TEX_H = 512;

export interface WorldTextureSet {
    colorMap: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture | null;
    roughnessMap: THREE.CanvasTexture | null;
    earthMaskMap: THREE.CanvasTexture | null;
}

function renderWorldTexture(
    cells: Record<string, WorldCell>,
    gridSize: number,
    theme: SurfaceTheme,
    engine: RegionEngine,
): WorldTextureSet {
    const gridCols = gridSize * 2;
    const gridRows = gridSize;

    engine.recalculate(cells, gridCols);
    const regions = engine.getAllRegions();

    const tileSize = Math.floor(TEX_H / gridRows);
    const mapW = gridCols * tileSize;
    const mapH = gridRows * tileSize;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = TEX_W;
    colorCanvas.height = TEX_H;
    const colorCtx = colorCanvas.getContext('2d')!;
    colorCtx.fillStyle = theme.bg;
    colorCtx.fillRect(0, 0, TEX_W, TEX_H);

    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = mapW;
    mapCanvas.height = mapH;
    const mapCtx = mapCanvas.getContext('2d')!;
    drawRegions(mapCtx, regions, cells, tileSize, theme, 1);

    const dx = Math.floor((TEX_W - mapW) / 2);
    const dy = Math.floor((TEX_H - mapH) / 2);
    colorCtx.drawImage(mapCanvas, dx, dy);

    const colorMap = new THREE.CanvasTexture(colorCanvas);
    colorMap.colorSpace = THREE.SRGBColorSpace;
    colorMap.wrapS = THREE.RepeatWrapping;
    colorMap.wrapT = THREE.ClampToEdgeWrapping;
    colorMap.minFilter = THREE.LinearMipmapLinearFilter;
    colorMap.magFilter = THREE.LinearFilter;
    colorMap.needsUpdate = true;

    // Normal map
    const heightmap = buildHeightmap(cells, regions, gridCols, gridRows, TEX_W, TEX_H);
    const normalImageData = buildNormalMap(heightmap, TEX_W, TEX_H, 6.0);

    const normalCanvas = document.createElement('canvas');
    normalCanvas.width = TEX_W;
    normalCanvas.height = TEX_H;
    const normalCtx = normalCanvas.getContext('2d')!;
    normalCtx.putImageData(normalImageData, 0, 0);

    const normalMap = new THREE.CanvasTexture(normalCanvas);
    normalMap.colorSpace = THREE.LinearSRGBColorSpace;
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.ClampToEdgeWrapping;
    normalMap.needsUpdate = true;

    // Roughness map
    const roughnessImageData = buildRoughnessMap(cells, gridCols, gridRows, TEX_W, TEX_H);

    const roughnessCanvas = document.createElement('canvas');
    roughnessCanvas.width = TEX_W;
    roughnessCanvas.height = TEX_H;
    const roughnessCtx = roughnessCanvas.getContext('2d')!;
    roughnessCtx.putImageData(roughnessImageData, 0, 0);

    const roughnessMap = new THREE.CanvasTexture(roughnessCanvas);
    roughnessMap.colorSpace = THREE.LinearSRGBColorSpace;
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
    roughnessMap.needsUpdate = true;

    const earthMaskImage = buildEarthMaskImage(cells, gridCols, gridRows, TEX_W, TEX_H);
    const earthMaskCanvas = document.createElement('canvas');
    earthMaskCanvas.width = TEX_W;
    earthMaskCanvas.height = TEX_H;
    const earthMaskCtx = earthMaskCanvas.getContext('2d')!;
    earthMaskCtx.putImageData(earthMaskImage, 0, 0);

    const earthMaskMap = new THREE.CanvasTexture(earthMaskCanvas);
    earthMaskMap.colorSpace = THREE.LinearSRGBColorSpace;
    earthMaskMap.wrapS = THREE.RepeatWrapping;
    earthMaskMap.wrapT = THREE.ClampToEdgeWrapping;
    earthMaskMap.needsUpdate = true;

    return { colorMap, normalMap, roughnessMap, earthMaskMap };
}

/**
 * Generates world textures for all non-sun celestial bodies synchronously.
 * MUST be called in DOM React tree (outside R3F Canvas).
 */
export function useWorldTextures(
    bodies: CelestialBody[],
): Map<string, WorldTextureSet> {
    const worldsData = useStore((s) => s.worldsData);
    const engineRef = useRef(new RegionEngine());
    const [assetsLoaded, setAssetsLoaded] = useState(false);
    const [texMap, setTexMap] = useState<Map<string, WorldTextureSet>>(new Map());
    const texMapRef = useRef(texMap);
    texMapRef.current = texMap;

    useEffect(() => {
        preloadAllAssets().then(() => setAssetsLoaded(true));
    }, []);

    const fingerprint = useMemo(() => {
        return bodies
            .filter((b) => b.type !== 'sun')
            .map((b) => {
                const world = worldsData[b.id] as { cells?: Record<string, unknown>; gridSize?: number } | undefined;
                const cellCount = world?.cells ? Object.keys(world.cells).length : 0;
                const surfaceType = b.visualSettings?.surface?.type ?? 'rocky';
                return `${b.id}:${cellCount}:${surfaceType}:${world?.gridSize ?? 20}`;
            })
            .join('|');
    }, [bodies, worldsData]);

    useEffect(() => {
        if (!assetsLoaded) return;

        const newMap = new Map<string, WorldTextureSet>();

        for (const body of bodies) {
            if (body.type === 'sun') continue;

            const world = worldsData[body.id] as
                | { cells?: Record<string, WorldCell>; gridSize?: number }
                | undefined;
            if (!world?.cells || Object.keys(world.cells).length === 0) continue;

            const surfaceType = body.visualSettings?.surface?.type ?? 'rocky';
            const theme: SurfaceTheme = SURFACE_THEMES[surfaceType];
            const gridSize = world.gridSize || 20;

            const texSet = renderWorldTexture(world.cells, gridSize, theme, engineRef.current);
            newMap.set(body.id, texSet);
        }

        for (const [id, entry] of texMapRef.current.entries()) {
            if (!newMap.has(id)) {
                entry.colorMap.dispose();
                entry.normalMap?.dispose();
                entry.roughnessMap?.dispose();
                entry.earthMaskMap?.dispose();
            }
        }

        setTexMap(newMap);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fingerprint, assetsLoaded]);

    useEffect(() => {
        return () => {
            for (const entry of texMapRef.current.values()) {
                entry.colorMap.dispose();
                entry.normalMap?.dispose();
                entry.roughnessMap?.dispose();
                entry.earthMaskMap?.dispose();
            }
        };
    }, []);

    return texMap;
}
