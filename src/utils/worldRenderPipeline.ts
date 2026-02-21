import { useCallback, useRef, useState } from 'react';
import type { Region } from './worldRegions';

/**
 * Contract for the render pipeline.
 * The placeholder implementation below uses queue-batching via queueMicrotask;
 * a future atlas / watercolor renderer will replace the `requestRender`
 * body while keeping the same interface.
 */
export interface RenderPipelineAPI {
    beginPreview(footprintKeys: string[]): void;
    updatePreview(footprintKeys: string[]): void;
    endPreview(): void;
    requestRender(dirtyRegions: Region[]): void;
    renderVersion: number;
}

/**
 * Hook that satisfies the RenderPipelineAPI contract with microtask-based
 * queue batching. Multiple rapid `requestRender` calls within the same
 * microtask cycle are coalesced into a single flush.
 */
export function useRenderPipeline(): RenderPipelineAPI {
    const [renderVersion, setRenderVersion] = useState(0);
    const previewRef = useRef<string[]>([]);
    const pendingRef = useRef<Set<string>>(new Set());
    const pendingRegionsRef = useRef<Region[]>([]);
    const flushScheduledRef = useRef(false);

    const beginPreview = useCallback((footprintKeys: string[]) => {
        previewRef.current = footprintKeys;
    }, []);

    const updatePreview = useCallback((footprintKeys: string[]) => {
        previewRef.current = footprintKeys;
    }, []);

    const endPreview = useCallback(() => {
        previewRef.current = [];
    }, []);

    const flush = useCallback(() => {
        const ids = pendingRef.current;
        const regions = pendingRegionsRef.current;

        if (import.meta.env.DEV && ids.size > 0) {
            // eslint-disable-next-line no-console
            console.debug(
                `[RenderPipeline] flush — ${ids.size} dirty region(s):`,
                regions
                    .filter((r) => ids.has(r.id))
                    .map((r) => `${r.id} (${r.type}, ${r.tileIds.length} tiles)`),
            );
        }

        pendingRef.current = new Set();
        pendingRegionsRef.current = [];
        flushScheduledRef.current = false;
        setRenderVersion((v) => v + 1);
    }, []);

    const requestRender = useCallback((dirtyRegions: Region[]) => {
        for (const r of dirtyRegions) {
            pendingRef.current.add(r.id);
            pendingRegionsRef.current.push(r);
        }

        if (!flushScheduledRef.current) {
            flushScheduledRef.current = true;
            queueMicrotask(flush);
        }
    }, [flush]);

    return { beginPreview, updatePreview, endPreview, requestRender, renderVersion };
}
