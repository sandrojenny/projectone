import { RegionEngine } from '../utils/regionEngine';
import { drawRegions } from '../utils/drawRegions';
import { preloadAllAssets } from '../utils/atlasAssets';
import { buildHeightmap } from '../utils/heightmapBuilder';
import { buildNormalMap } from '../utils/normalMapBuilder';
import type { WorldCell } from '../utils/worldBrush';
import type { SurfaceTheme } from '../utils/worldTheme';

const engine = new RegionEngine();
let assetsReady = false;

preloadAllAssets().then(() => {
    assetsReady = true;
});

export interface WorkerRenderMessage {
    type: 'render';
    id: number;
    cells: Record<string, WorldCell>;
    gridSize: number;
    theme: SurfaceTheme;
    texWidth: number;
    texHeight: number;
}

export type WorkerInMessage = WorkerRenderMessage;

export interface WorkerResultMessage {
    type: 'result';
    id: number;
    colorBitmap: ImageBitmap;
    normalBitmap: ImageBitmap;
}

export interface WorkerErrorMessage {
    type: 'error';
    id: number;
    error: string;
}

export interface WorkerReadyMessage {
    type: 'ready';
}

export type WorkerOutMessage = WorkerResultMessage | WorkerErrorMessage | WorkerReadyMessage;

async function handleRender(msg: WorkerRenderMessage) {
    if (!assetsReady) {
        await preloadAllAssets();
        assetsReady = true;
    }

    const { cells, gridSize, theme, texWidth, texHeight, id } = msg;
    const gridCols = gridSize * 2;
    const gridRows = gridSize;

    engine.recalculate(cells, gridCols);
    const regions = engine.getAllRegions();

    const tileSize = Math.floor(texHeight / gridRows);
    const mapW = gridCols * tileSize;
    const mapH = gridRows * tileSize;

    // --- Color map ---
    const colorCanvas = new OffscreenCanvas(texWidth, texHeight);
    const colorCtx = colorCanvas.getContext('2d')!;

    colorCtx.fillStyle = theme.bg;
    colorCtx.fillRect(0, 0, texWidth, texHeight);

    const mapCanvas = new OffscreenCanvas(mapW, mapH);
    const mapCtx = mapCanvas.getContext('2d')!;

    drawRegions(
        mapCtx as unknown as CanvasRenderingContext2D,
        regions,
        cells,
        tileSize,
        theme,
        1,
    );

    const dx = Math.floor((texWidth - mapW) / 2);
    const dy = Math.floor((texHeight - mapH) / 2);
    colorCtx.drawImage(mapCanvas, dx, dy);

    const colorBitmap = colorCanvas.transferToImageBitmap();

    // --- Heightmap → Normal map ---
    const heightmap = buildHeightmap(cells, regions, gridCols, gridRows, texWidth, texHeight);
    const normalImageData = buildNormalMap(heightmap, texWidth, texHeight, 4.0);

    const normalCanvas = new OffscreenCanvas(texWidth, texHeight);
    const normalCtx = normalCanvas.getContext('2d')!;
    normalCtx.putImageData(normalImageData, 0, 0);
    const normalBitmap = normalCanvas.transferToImageBitmap();

    const result: WorkerResultMessage = {
        type: 'result',
        id,
        colorBitmap,
        normalBitmap,
    };

    self.postMessage(result, [colorBitmap, normalBitmap] as unknown as Transferable[]);
}

self.onmessage = (e: MessageEvent<WorkerInMessage>) => {
    const msg = e.data;
    if (msg.type === 'render') {
        handleRender(msg).catch((err) => {
            const errorMsg: WorkerErrorMessage = {
                type: 'error',
                id: msg.id,
                error: String(err),
            };
            self.postMessage(errorMsg);
        });
    }
};

self.postMessage({ type: 'ready' } satisfies WorkerReadyMessage);
