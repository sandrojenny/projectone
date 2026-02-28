import React, { useRef, useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import type { SurfaceType, ModifierType, ModifierDensity } from '../../store/useStore';
import type { BrushSize, LandformType } from '../../utils/worldBrush';
import {
    getStampKeys,
    placeLand,
    eraseLand,
    applyModifier,
    eraseModifier,
} from '../../utils/worldBrush';
import { useRegionEngine } from '../../utils/regionEngine';
import { useRenderPipeline } from '../../utils/worldRenderPipeline';
import { SURFACE_THEMES } from '../../utils/worldTheme';
import { isoToGrid, getIsoDiamondPath } from '../../utils/isometricCoords';
import { IsometricCanvasRenderer } from './IsometricCanvasRenderer';
import { CharacterController } from './CharacterController';

export type EditorTool = 'landform' | 'modifier';
export type BrushMode = 'place' | 'erase';

export interface IsometricCanvasProps {
    activeTool: EditorTool;
    brushSize: BrushSize;
    brushMode: BrushMode;
    modifierType: ModifierType;
    modifierDensity: ModifierDensity;
    landformType: LandformType;
    isPlayMode?: boolean;
}

export const IsometricCanvas: React.FC<IsometricCanvasProps> = ({
    activeTool,
    brushSize,
    brushMode,
    modifierType,
    modifierDensity,
    landformType,
    isPlayMode = false,
}) => {
    const {
        activeWorldPlanetId,
        worldsData,
        cosmosList,
        setWorldCells,
        clearWorldCells,
        worldZoom,
        setWorldZoom,
        worldPan,
        setWorldPan,
    } = useStore();

    const world = activeWorldPlanetId ? worldsData[activeWorldPlanetId] : null;
    const gridSize = world?.gridSize || 20;
    const gridCols = gridSize * 2;
    const gridRows = gridSize;
    const cells = world?.cells || {};

    const cellsRef = useRef(cells);
    cellsRef.current = cells;

    const surfaceType: SurfaceType = useMemo(() => {
        if (!activeWorldPlanetId) return 'rocky';
        for (const cosmos of cosmosList) {
            const body = cosmos.bodies?.find(b => b.id === activeWorldPlanetId);
            if (body) return body.visual?.surface?.type ?? 'rocky';
        }
        return 'rocky';
    }, [activeWorldPlanetId, cosmosList]);

    const theme = SURFACE_THEMES[surfaceType];

    const pipeline = useRenderPipeline();
    const engine = useRegionEngine();

    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isStamping, setIsStamping] = useState(false);
    const [hoverGrid, setHoverGrid] = useState<{ col: number; row: number } | null>(null);
    const lastMousePos = useRef({ x: 0, y: 0 });
    const lastStampKey = useRef<string>('');
    const dirtyKeysRef = useRef<Set<string>>(new Set());

    const tileWidth = 64 * worldZoom;
    const tileHeight = tileWidth / 2;

    const screenToGrid = React.useCallback((clientX: number, clientY: number) => {
        if (!containerRef.current) return { col: -1, row: -1 };
        const rect = containerRef.current.getBoundingClientRect();
        const x = (clientX - rect.left - rect.width / 2) - worldPan.x;
        const y = (clientY - rect.top - rect.height / 2) - worldPan.y;
        return isoToGrid(x, y, tileWidth, tileHeight);
    }, [worldPan, tileWidth, tileHeight]);

    React.useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? 0.95 : 1.05;
                setWorldZoom(prev => Math.min(Math.max(prev * delta, 0.4), 4));
            } else {
                setWorldPan(prev => ({ x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
            }
        };
        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, [setWorldZoom, setWorldPan]);

    React.useEffect(() => {
        if (Object.keys(cells).length > 0) {
            engine.recalculate(cellsRef.current, gridCols);
            pipeline.requestRender(engine.getAllRegions());
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cells, gridCols]);

    const executeStamp = React.useCallback((col: number, row: number) => {
        if (!activeWorldPlanetId) return;
        const stampKey = `${col},${row}`;
        if (stampKey === lastStampKey.current) return;
        lastStampKey.current = stampKey;

        const keys = getStampKeys(col, row, brushSize, gridCols, gridRows);
        if (keys.length === 0) return;

        const current = cellsRef.current;

        if (activeTool === 'landform') {
            if (brushMode === 'place') {
                setWorldCells(activeWorldPlanetId, placeLand(keys, current, landformType));
            } else {
                clearWorldCells(activeWorldPlanetId, eraseLand(keys));
            }
        } else {
            if (brushMode === 'place') {
                const update = applyModifier(keys, current, modifierType, modifierDensity);
                if (Object.keys(update).length > 0) setWorldCells(activeWorldPlanetId, update);
            } else {
                const update = eraseModifier(keys, current);
                if (Object.keys(update).length > 0) setWorldCells(activeWorldPlanetId, update);
            }
        }

        for (const k of keys) dirtyKeysRef.current.add(k);
    }, [activeWorldPlanetId, activeTool, brushSize, brushMode, modifierType, modifierDensity, landformType, gridCols, gridRows, setWorldCells, clearWorldCells]);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (isPlayMode) return;
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
            setIsDragging(true);
        } else if (e.button === 0) {
            setIsStamping(true);
            lastStampKey.current = '';
            dirtyKeysRef.current = new Set();
            const { col, row } = screenToGrid(e.clientX, e.clientY);
            const footprint = getStampKeys(col, row, brushSize, gridCols, gridRows);
            pipeline.beginPreview(footprint);
            executeStamp(col, row);
        }
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        const { col, row } = screenToGrid(e.clientX, e.clientY);
        if (col >= 0 && col < gridCols && row >= 0 && row < gridRows) {
            setHoverGrid({ col, row });
        } else {
            setHoverGrid(null);
        }

        if (isPlayMode) {
            lastMousePos.current = { x: e.clientX, y: e.clientY };
            return;
        }
        if (isDragging) {
            const dx = e.clientX - lastMousePos.current.x;
            const dy = e.clientY - lastMousePos.current.y;
            setWorldPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        } else if (isStamping) {
            const footprint = getStampKeys(col, row, brushSize, gridCols, gridRows);
            pipeline.updatePreview(footprint);
            executeStamp(col, row);
        }
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
        if (isStamping && dirtyKeysRef.current.size > 0) {
            pipeline.endPreview();
            engine.recalculate(cellsRef.current, gridCols);
            const affected = engine.getAffectedRegions(dirtyKeysRef.current);
            pipeline.requestRender(affected);
            dirtyKeysRef.current = new Set();
        }
        setIsDragging(false);
        setIsStamping(false);
        lastStampKey.current = '';
    };

    const previewKeys = useMemo(() => {
        if (!hoverGrid) return new Set<string>();
        return new Set(getStampKeys(hoverGrid.col, hoverGrid.row, brushSize, gridCols, gridRows));
    }, [hoverGrid, brushSize, gridCols, gridRows]);

    const previewElements = useMemo(() => {
        if (!hoverGrid || previewKeys.size === 0) return null;
        const isErase = brushMode === 'erase';
        const previewFill = isErase ? 'rgba(200,60,60,0.18)' : 'rgba(60,180,90,0.18)';
        const previewStroke = isErase ? 'rgba(200,60,60,0.45)' : 'rgba(60,180,90,0.45)';

        return (
            <svg
                className="absolute pointer-events-none"
                style={{ left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible' }}
            >
                <g transform={`translate(${worldPan.x}, ${worldPan.y})`}>
                    {Array.from(previewKeys).map(key => {
                        const [c, r] = key.split(',').map(Number);
                        const d = getIsoDiamondPath(c, r, tileWidth, tileHeight);
                        const points = `${d.top.x},${d.top.y} ${d.right.x},${d.right.y} ${d.bottom.x},${d.bottom.y} ${d.left.x},${d.left.y}`;
                        return (
                            <polygon
                                key={`preview-${key}`}
                                points={points}
                                fill={previewFill}
                                stroke={previewStroke}
                                strokeWidth="1.2"
                            />
                        );
                    })}
                </g>
            </svg>
        );
    }, [previewKeys, hoverGrid, brushMode, tileWidth, tileHeight, worldPan]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full relative cursor-crosshair overflow-hidden touch-none select-none transition-colors duration-1000"
            style={{ backgroundColor: theme.bg }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => { handleMouseUp(); setHoverGrid(null); }}
            onDoubleClick={() => { setWorldZoom(1); setWorldPan({ x: 0, y: 0 }); }}
        >
            <div
                className="absolute inset-0 pointer-events-none"
                style={{ transform: `translate(${worldPan.x}px, ${worldPan.y}px)`, left: '50%', top: '50%' }}
            >
                <IsometricCanvasRenderer
                    regions={engine.getAllRegions()}
                    cells={cells}
                    gridCols={gridCols}
                    gridRows={gridRows}
                    tileSize={tileWidth}
                    theme={theme}
                    renderVersion={pipeline.renderVersion}
                />
            </div>

            {!isPlayMode && previewElements}

            {isPlayMode && (
                <CharacterController
                    activeWorldPlanetId={activeWorldPlanetId}
                    cells={cells}
                    gridCols={gridCols}
                    gridRows={gridRows}
                    tileWidth={tileWidth}
                    tileHeight={tileHeight}
                    worldPan={worldPan}
                    screenToGrid={screenToGrid}
                />
            )}

            <div className="absolute bottom-10 left-10 flex flex-col gap-2">
                <div className="flex items-center gap-px">
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}cc` }} />
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}1a` }} />
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}cc` }} />
                </div>
                <span className="carto-label text-[9px] font-bold uppercase tracking-[0.3em] drop-shadow-sm" style={{ color: `${theme.stroke}cc` }}>
                    Isometric Survey: 1:{Math.round(25000 / worldZoom).toLocaleString()}
                </span>
            </div>

            <div className="absolute bottom-10 right-10 flex gap-8 carto-label text-[8px] font-bold uppercase tracking-widest" style={{ color: `${theme.stroke}66` }}>
                {isPlayMode ? (
                    <>
                        <span>[Click] Move</span>
                        <span>[WASD] Walk</span>
                        <span>[Scroll] Zoom</span>
                    </>
                ) : (
                    <>
                        <span>[Left Click] Stamp</span>
                        <span>[Alt/Mid Click] Pan</span>
                        <span>[Scroll] Zoom</span>
                    </>
                )}
            </div>
        </div>
    );
};
