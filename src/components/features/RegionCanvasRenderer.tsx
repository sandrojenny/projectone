import React, { useRef, useEffect, useState } from 'react';
import type { Region } from '../../utils/worldRegions';
import type { WorldCell } from '../../utils/worldBrush';
import type { SurfaceTheme } from '../../utils/worldTheme';
import { preloadAllAssets } from '../../utils/atlasAssets';
import { drawRegions } from '../../utils/drawRegions';

export { drawRegions };

export interface RegionCanvasRendererProps {
    regions: Region[];
    cells: Record<string, WorldCell>;
    gridCols: number;
    gridRows: number;
    tileSize: number;
    theme: SurfaceTheme;
    renderVersion: number;
}

export const RegionCanvasRenderer: React.FC<RegionCanvasRendererProps> = ({
    regions,
    cells,
    gridCols,
    gridRows,
    tileSize,
    theme,
    renderVersion,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [assetsLoaded, setAssetsLoaded] = useState(false);

    const canvasWidth = gridCols * tileSize;
    const canvasHeight = gridRows * tileSize;

    useEffect(() => {
        preloadAllAssets().then(() => setAssetsLoaded(true));
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawRegions(ctx, regions, cells, tileSize, theme, dpr);
    }, [regions, cells, gridCols, gridRows, tileSize, theme, renderVersion, assetsLoaded, canvasWidth, canvasHeight]);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'absolute',
                left: -(gridCols / 2) * tileSize,
                top: -(gridRows / 2) * tileSize,
                width: canvasWidth,
                height: canvasHeight,
                pointerEvents: 'none',
            }}
        />
    );
};
