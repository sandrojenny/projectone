import { useRef, useEffect, useState, useCallback } from 'react';
import type { WorldCell } from '../utils/worldBrush';
import type { SurfaceTheme } from '../utils/worldTheme';
import type { WorkerInMessage, WorkerOutMessage } from '../workers/world.worker';

export interface WorldWorkerResult {
    colorBitmap: ImageBitmap | null;
    normalBitmap: ImageBitmap | null;
    version: number;
}

export function useWorldWorker(
    cells: Record<string, WorldCell>,
    gridSize: number,
    theme: SurfaceTheme,
    texWidth: number,
    texHeight: number,
): WorldWorkerResult {
    const workerRef = useRef<Worker | null>(null);
    const idRef = useRef(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [result, setResult] = useState<WorldWorkerResult>({
        colorBitmap: null,
        normalBitmap: null,
        version: 0,
    });

    useEffect(() => {
        const worker = new Worker(
            new URL('../workers/world.worker.ts', import.meta.url),
            { type: 'module' },
        );

        worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
            const msg = e.data;
            if (msg.type === 'result') {
                setResult((prev) => ({
                    colorBitmap: msg.colorBitmap,
                    normalBitmap: msg.normalBitmap,
                    version: prev.version + 1,
                }));
            }
        };

        workerRef.current = worker;

        return () => {
            worker.terminate();
            workerRef.current = null;
        };
    }, []);

    const scheduleRender = useCallback(() => {
        if (timerRef.current !== null) {
            clearTimeout(timerRef.current);
        }

        timerRef.current = setTimeout(() => {
            timerRef.current = null;
            const worker = workerRef.current;
            if (!worker) return;

            const id = ++idRef.current;
            const msg: WorkerInMessage = {
                type: 'render',
                id,
                cells,
                gridSize,
                theme,
                texWidth,
                texHeight,
            };
            worker.postMessage(msg);
        }, 50);
    }, [cells, gridSize, theme, texWidth, texHeight]);

    useEffect(() => {
        if (Object.keys(cells).length > 0) {
            scheduleRender();
        }
    }, [cells, gridSize, theme, texWidth, texHeight, scheduleRender]);

    return result;
}
