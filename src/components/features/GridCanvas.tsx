import React, { useRef, useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import type { SurfaceType, ModifierType, ModifierDensity } from '../../store/useStore';
import type { BrushSize, LandformType, WorldCell } from '../../utils/worldBrush';
import {
    getStampKeys,
    placeLand,
    eraseLand,
    applyModifier,
    eraseModifier,
} from '../../utils/worldBrush';
import { useRegionEngine } from '../../utils/regionEngine';
import { parseKey } from '../../utils/worldRegions';
import { useRenderPipeline } from '../../utils/worldRenderPipeline';
import { SURFACE_THEMES, DENSITY_OPACITY } from '../../utils/worldTheme';
import type { SurfaceTheme } from '../../utils/worldTheme';
import { RegionCanvasRenderer } from './RegionCanvasRenderer';

const USE_CANVAS_RENDERER = true;

// --- SVG assets --------------------------------------------------------

const MountainAsset = ({ heightLevel, stroke }: { heightLevel: number; stroke: string }) => (
    <svg viewBox="0 0 100 100" className="w-[120%] h-[120%] -translate-x-1 -translate-y-2 drop-shadow-sm opacity-80">
        <path d={`M 15 85 L 50 ${85 - heightLevel * 15} L 85 85 Z`} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        <path d={`M 50 ${85 - heightLevel * 15} L 35 ${85 - heightLevel * 5} L 55 ${85 - heightLevel * 8} L 65 ${85 - heightLevel * 3}`} fill="none" stroke={stroke} strokeWidth="0.8" strokeLinejoin="round" strokeOpacity="0.4" />
        <path d={`M 30 85 L 45 ${85 - heightLevel * 8}`} stroke={stroke} strokeWidth="0.5" strokeOpacity="0.2" />
        <path d={`M 35 85 L 48 ${85 - heightLevel * 10}`} stroke={stroke} strokeWidth="0.5" strokeOpacity="0.2" />
    </svg>
);

const TreeAsset = ({ stroke }: { stroke: string }) => (
    <svg viewBox="0 0 100 100" className="w-[60%] h-[60%] opacity-70">
        <path d="M 50 20 L 30 70 L 70 70 Z" fill="none" stroke={stroke} strokeWidth="2" />
        <path d="M 50 70 L 50 85" stroke={stroke} strokeWidth="2" />
        <path d="M 40 45 L 60 45" stroke={stroke} strokeWidth="1" strokeOpacity="0.3" />
    </svg>
);

const WetlandAsset = ({ stroke }: { stroke: string }) => (
    <svg viewBox="0 0 100 100" className="w-[80%] h-[80%] opacity-60">
        <path d="M 15 55 Q 35 45 55 55 Q 75 65 90 55" fill="none" stroke={stroke} strokeWidth="1" />
        <path d="M 20 70 Q 40 60 60 70 Q 75 78 85 70" fill="none" stroke={stroke} strokeWidth="0.8" strokeOpacity="0.5" />
        <path d="M 35 35 L 35 50" stroke={stroke} strokeWidth="1" strokeOpacity="0.4" />
        <path d="M 60 30 L 60 48" stroke={stroke} strokeWidth="1" strokeOpacity="0.4" />
        <path d="M 32 35 L 35 30 L 38 35" fill="none" stroke={stroke} strokeWidth="0.6" strokeOpacity="0.3" />
        <path d="M 57 30 L 60 25 L 63 30" fill="none" stroke={stroke} strokeWidth="0.6" strokeOpacity="0.3" />
    </svg>
);

const LakeAsset = ({ stroke }: { stroke: string }) => (
    <svg viewBox="0 0 100 100" className="w-[70%] h-[70%] opacity-60">
        <path d="M 20 50 Q 50 35 80 50" fill="none" stroke={stroke} strokeWidth="1" />
        <path d="M 25 60 Q 50 48 75 60" fill="none" stroke={stroke} strokeWidth="0.8" strokeOpacity="0.5" />
        <path d="M 30 70 Q 50 60 70 70" fill="none" stroke={stroke} strokeWidth="0.6" strokeOpacity="0.3" />
    </svg>
);

// --- Coastline geometry ------------------------------------------------

const seededRandom = (seed: number): number => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

const generateCoastalEdgePoints = (
    col: number, row: number, side: 'N' | 'S' | 'E' | 'W', segments: number = 7
): Array<[number, number]> => {
    const sideId = side === 'N' ? 0 : side === 'E' ? 1 : side === 'S' ? 2 : 3;
    const baseSeed = col * 73 + row * 137 + sideId * 331;
    const points: Array<[number, number]> = [];
    const amp = 9;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        if (i === 0 || i === segments) {
            switch (side) {
                case 'N': points.push([t * 100, 0]); break;
                case 'S': points.push([t * 100, 100]); break;
                case 'E': points.push([100, t * 100]); break;
                case 'W': points.push([0, t * 100]); break;
            }
        } else {
            const rnd = seededRandom(baseSeed + i * 17);
            const offset = (rnd * 0.7 + 0.15) * amp;
            switch (side) {
                case 'N': points.push([t * 100, offset]); break;
                case 'S': points.push([t * 100, 100 - offset]); break;
                case 'E': points.push([100 - offset, t * 100]); break;
                case 'W': points.push([offset, t * 100]); break;
            }
        }
    }
    return points;
};

const buildCoastalClipPath = (
    col: number, row: number,
    coastN: boolean, coastS: boolean, coastE: boolean, coastW: boolean
): string => {
    const pts: Array<[number, number]> = [];
    if (coastN) { pts.push(...generateCoastalEdgePoints(col, row, 'N')); } else { pts.push([0, 0], [100, 0]); }
    if (coastE) { pts.push(...generateCoastalEdgePoints(col, row, 'E').slice(1)); } else { pts.push([100, 100]); }
    if (coastS) { const sp = generateCoastalEdgePoints(col, row, 'S'); pts.push(...sp.reverse().slice(1)); } else { pts.push([0, 100]); }
    if (coastW) { const wp = generateCoastalEdgePoints(col, row, 'W'); pts.push(...wp.reverse().slice(1, -1)); }
    return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(', ')})`;
};

const CoastalEdge = ({ side, col, row, stroke }: { side: 'N' | 'S' | 'E' | 'W'; col: number; row: number; stroke: string }) => {
    const points = generateCoastalEdgePoints(col, row, side);
    if (points.length < 2) return null;
    let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
    for (let i = 1; i < points.length; i++) {
        if (i < points.length - 1) {
            const mx = (points[i][0] + points[i + 1][0]) / 2;
            const my = (points[i][1] + points[i + 1][1]) / 2;
            d += ` Q ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)}, ${mx.toFixed(1)} ${my.toFixed(1)}`;
        } else {
            d += ` L ${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)}`;
        }
    }
    const offsetTransform = side === 'N' ? 'translate(0, 3)' : side === 'S' ? 'translate(0, -3)' : side === 'E' ? 'translate(-3, 0)' : 'translate(3, 0)';
    return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <path d={d} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-40" />
            <path d={d} fill="none" stroke={stroke} strokeWidth="1" strokeLinecap="round" strokeDasharray="4 2" className="opacity-20" transform={offsetTransform} />
        </svg>
    );
};

const TerrainBorder = ({ side, stroke }: { side: 'N' | 'S' | 'E' | 'W'; stroke: string }) => {
    const paths = { N: "M 5 0 L 95 0", S: "M 5 100 L 95 100", E: "M 100 5 L 100 95", W: "M 0 5 L 0 95" };
    return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
            <path d={paths[side]} fill="none" stroke={stroke} strokeWidth="1" strokeOpacity="0.1" strokeDasharray="2 2" />
        </svg>
    );
};

// --- Debug overlay colors -----------------------------------------------

const DEBUG_REGION_COLORS: Record<string, string> = {
    land: 'rgba(60,120,220,0.5)',
    forest: 'rgba(80,160,60,0.6)',
    mountain: 'rgba(140,100,160,0.6)',
    wetland: 'rgba(60,160,120,0.6)',
    lake: 'rgba(60,120,200,0.6)',
};

// --- Props for brush state (owned by WorldsEditor) ---------------------

export type EditorTool = 'landform' | 'modifier';
export type BrushMode = 'place' | 'erase';

export interface GridCanvasProps {
    activeTool: EditorTool;
    brushSize: BrushSize;
    brushMode: BrushMode;
    modifierType: ModifierType;
    modifierDensity: ModifierDensity;
    landformType: LandformType;
}

// --- Main component ----------------------------------------------------

export const GridCanvas: React.FC<GridCanvasProps> = ({
    activeTool,
    brushSize,
    brushMode,
    modifierType,
    modifierDensity,
    landformType,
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
    const [showDebugOverlay, setShowDebugOverlay] = useState(false);
    const lastMousePos = useRef({ x: 0, y: 0 });
    const lastStampKey = useRef<string>('');
    const dirtyKeysRef = useRef<Set<string>>(new Set());
    const pendingStampsRef = useRef<Array<{ col: number; row: number }>>([]);

    const tileSize = 64 * worldZoom;

    const gridToScreen = React.useCallback((col: number, row: number) => ({
        x: (col - gridCols / 2) * tileSize,
        y: (row - gridRows / 2) * tileSize,
    }), [gridCols, gridRows, tileSize]);

    const screenToGrid = React.useCallback((clientX: number, clientY: number) => {
        if (!containerRef.current) return { col: -1, row: -1 };
        const rect = containerRef.current.getBoundingClientRect();
        const x = (clientX - rect.left - rect.width / 2) - worldPan.x;
        const y = (clientY - rect.top - rect.height / 2) - worldPan.y;
        return {
            col: Math.floor(x / tileSize + gridCols / 2),
            row: Math.floor(y / tileSize + gridRows / 2),
        };
    }, [worldPan, tileSize, gridCols, gridRows]);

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
        if (!import.meta.env.DEV) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.shiftKey && e.key === 'D') {
                setShowDebugOverlay((v) => !v);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    React.useEffect(() => {
        if (USE_CANVAS_RENDERER && Object.keys(cells).length > 0) {
            engine.recalculate(cellsRef.current, gridCols);
            pipeline.requestRender(engine.getAllRegions());
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cells, gridCols]);

    const flushPendingStamps = React.useCallback(() => {
        const pending = pendingStampsRef.current;
        if (pending.length === 0 || !activeWorldPlanetId) return;
        pendingStampsRef.current = [];

        let current = { ...cellsRef.current };
        const allEraseKeys: string[] = [];

        for (const { col, row } of pending) {
            const keys = getStampKeys(col, row, brushSize, gridCols, gridRows);
            if (keys.length === 0) continue;

            for (const k of keys) dirtyKeysRef.current.add(k);

            if (activeTool === 'landform') {
                if (brushMode === 'place') {
                    const update = placeLand(keys, current, landformType);
                    current = { ...current, ...update };
                } else {
                    allEraseKeys.push(...eraseLand(keys));
                }
            } else {
                if (brushMode === 'place') {
                    const update = applyModifier(keys, current, modifierType, modifierDensity);
                    if (Object.keys(update).length > 0) {
                        current = { ...current, ...update };
                    }
                } else {
                    const update = eraseModifier(keys, current);
                    if (Object.keys(update).length > 0) {
                        current = { ...current, ...update };
                    }
                }
            }
        }

        const eraseSet = new Set(allEraseKeys);
        if (eraseSet.size > 0) {
            clearWorldCells(activeWorldPlanetId, [...eraseSet]);
        }
        const placeUpdate = Object.keys(current).reduce<Record<string, typeof current[string]>>((acc, k) => {
            if (!eraseSet.has(k) && current[k] !== cellsRef.current[k]) acc[k] = current[k];
            return acc;
        }, {});
        if (Object.keys(placeUpdate).length > 0) {
            setWorldCells(activeWorldPlanetId, placeUpdate);
        }
    }, [activeWorldPlanetId, activeTool, brushSize, brushMode, modifierType, modifierDensity, landformType, gridCols, gridRows, setWorldCells, clearWorldCells]);

    const executeStamp = React.useCallback((col: number, row: number) => {
        if (!activeWorldPlanetId) return;
        const stampKey = `${col},${row}`;
        if (stampKey === lastStampKey.current) return;
        lastStampKey.current = stampKey;

        const keys = getStampKeys(col, row, brushSize, gridCols, gridRows);
        if (keys.length === 0) return;

        pendingStampsRef.current.push({ col, row });
    }, [activeWorldPlanetId, brushSize, gridCols, gridRows]);

    const handleMouseDown = (e: React.MouseEvent) => {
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
        flushPendingStamps();
        if (isStamping) {
            pipeline.endPreview();
            dirtyKeysRef.current = new Set();
        }
        setIsDragging(false);
        setIsStamping(false);
        lastStampKey.current = '';
    };

    // --- Brush preview keys -----------------------------------------------

    const previewKeys = useMemo(() => {
        if (!hoverGrid) return new Set<string>();
        return new Set(getStampKeys(hoverGrid.col, hoverGrid.row, brushSize, gridCols, gridRows));
    }, [hoverGrid, brushSize, gridCols, gridRows]);

    // --- Resolve a cell to its visual colour + hatch ----------------------

    const resolveTileVisuals = React.useCallback((cell: WorldCell) => {
        if (!cell.modifier) {
            return { color: theme.land, hatchImg: 'none', opacity: 0.72 };
        }
        return {
            color: theme.modColor[cell.modifier.type],
            hatchImg: theme.modHatch[cell.modifier.type],
            opacity: DENSITY_OPACITY[cell.modifier.density],
        };
    }, [theme]);

    // --- Tile elements ----------------------------------------------------

    const tileElements = useMemo(() => {
        if (USE_CANVAS_RENDERER) return null;
        return Array.from({ length: gridCols * gridRows }).map((_, i) => {
            const col = i % gridCols;
            const row = Math.floor(i / gridCols);
            const key = `${col},${row}`;
            const cell = cells[key];
            if (!cell) return null;

            const { x, y } = gridToScreen(col, row);
            const { color, hatchImg, opacity } = resolveTileVisuals(cell);

            const mod = cell.modifier;
            const isMountain = mod?.type === 'mountain';
            const isForest = mod?.type === 'forest';
            const isWetland = mod?.type === 'wetland';
            const isLake = mod?.type === 'lake';
            const showMediumAssets = mod && (mod.density === 'medium' || mod.density === 'dense');
            const showDenseAssets = mod?.density === 'dense';

            const getNeighbor = (dc: number, dr: number) => cells[`${col + dc},${row + dr}`];
            const n = getNeighbor(0, -1);
            const s = getNeighbor(0, 1);
            const e = getNeighbor(1, 0);
            const w = getNeighbor(-1, 0);

            const isCoastal = (neighbor: WorldCell | undefined) => !neighbor;
            const needsBorder = (neighbor: WorldCell | undefined) => {
                if (!neighbor) return false;
                const myMod = cell.modifier?.type;
                const theirMod = neighbor.modifier?.type;
                return myMod !== theirMod;
            };

            const coastN = isCoastal(n);
            const coastS = isCoastal(s);
            const coastE = isCoastal(e);
            const coastW = isCoastal(w);
            const hasCoast = coastN || coastS || coastE || coastW;

            return (
                <div key={key} className="absolute" style={{ left: x, top: y, width: tileSize, height: tileSize }}>
                    <div
                        className="w-full h-full transition-colors duration-700 border border-black/[0.05]"
                        style={{
                            backgroundColor: color,
                            backgroundImage: hatchImg,
                            opacity,
                            mixBlendMode: 'multiply',
                            ...(hasCoast ? { clipPath: buildCoastalClipPath(col, row, coastN, coastS, coastE, coastW) } : {}),
                        }}
                    />

                    {coastN && <CoastalEdge side="N" col={col} row={row} stroke={theme.stroke} />}
                    {coastS && <CoastalEdge side="S" col={col} row={row} stroke={theme.stroke} />}
                    {coastE && <CoastalEdge side="E" col={col} row={row} stroke={theme.stroke} />}
                    {coastW && <CoastalEdge side="W" col={col} row={row} stroke={theme.stroke} />}

                    {needsBorder(n) && <TerrainBorder side="N" stroke={theme.stroke} />}
                    {needsBorder(s) && <TerrainBorder side="S" stroke={theme.stroke} />}
                    {needsBorder(e) && <TerrainBorder side="E" stroke={theme.stroke} />}
                    {needsBorder(w) && <TerrainBorder side="W" stroke={theme.stroke} />}

                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        {isMountain && showMediumAssets && <MountainAsset heightLevel={cell.heightLevel} stroke={theme.stroke} />}
                        {isForest && showMediumAssets && (
                            <div className="grid grid-cols-2 gap-2">
                                <TreeAsset stroke={theme.stroke} />
                                {showDenseAssets && <TreeAsset stroke={theme.stroke} />}
                            </div>
                        )}
                        {isWetland && showMediumAssets && <WetlandAsset stroke={theme.stroke} />}
                        {isLake && showMediumAssets && <LakeAsset stroke={theme.stroke} />}
                    </div>
                </div>
            );
        });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cells, gridCols, gridRows, tileSize, gridToScreen, resolveTileVisuals, theme, pipeline.renderVersion]);

    // --- Brush preview overlay tiles ---------------------------------------

    const previewElements = useMemo(() => {
        if (!hoverGrid || previewKeys.size === 0) return null;
        const isErase = brushMode === 'erase';
        const previewColor = isErase ? 'rgba(200,60,60,0.2)' : 'rgba(60,180,90,0.2)';
        const borderColor = isErase ? 'rgba(200,60,60,0.5)' : 'rgba(60,180,90,0.5)';

        return Array.from(previewKeys).map((key) => {
            const [c, r] = key.split(',').map(Number);
            const { x, y } = gridToScreen(c, r);
            return (
                <div
                    key={`preview-${key}`}
                    className="absolute pointer-events-none"
                    style={{
                        left: x, top: y, width: tileSize, height: tileSize,
                        backgroundColor: previewColor,
                        border: `1.5px solid ${borderColor}`,
                    }}
                />
            );
        });
    }, [previewKeys, hoverGrid, brushMode, gridToScreen, tileSize]);

    // --- Debug overlay (DEV only, Shift+D) ---------------------------------

    const debugElements = useMemo(() => {
        if (!showDebugOverlay) return null;
        const regions = engine.getAllRegions();
        if (regions.length === 0) return null;

        const elements: React.ReactNode[] = [];

        for (const region of regions) {
            const tileSet = new Set(region.tileIds);
            const borderColor = region.type === 'land'
                ? DEBUG_REGION_COLORS.land
                : DEBUG_REGION_COLORS[region.modifierType ?? 'land'];

            let sumCol = 0, sumRow = 0;

            for (const tileId of region.tileIds) {
                const [col, row] = parseKey(tileId);
                sumCol += col;
                sumRow += row;

                const hasN = tileSet.has(`${col},${row - 1}`);
                const hasS = tileSet.has(`${col},${row + 1}`);
                const hasE = tileSet.has(`${col + 1},${row}`);
                const hasW = tileSet.has(`${col - 1},${row}`);

                if (hasN && hasS && hasE && hasW) continue;

                const { x, y } = gridToScreen(col, row);
                elements.push(
                    <div
                        key={`dbg-${region.id}-${tileId}`}
                        className="absolute pointer-events-none"
                        style={{
                            left: x, top: y, width: tileSize, height: tileSize,
                            borderTop: hasN ? 'none' : `2px solid ${borderColor}`,
                            borderBottom: hasS ? 'none' : `2px solid ${borderColor}`,
                            borderRight: hasE ? 'none' : `2px solid ${borderColor}`,
                            borderLeft: hasW ? 'none' : `2px solid ${borderColor}`,
                        }}
                    />,
                );
            }

            const centerCol = sumCol / region.tileIds.length;
            const centerRow = sumRow / region.tileIds.length;
            const { x: cx, y: cy } = gridToScreen(centerCol, centerRow);
            const label = region.type === 'land'
                ? `${region.id} (${region.tileIds.length})`
                : `${region.id} ${region.modifierDensity ?? ''} (${region.tileIds.length})`;

            elements.push(
                <div
                    key={`dbg-lbl-${region.id}`}
                    className="absolute pointer-events-none flex items-center justify-center"
                    style={{
                        left: cx, top: cy, width: tileSize, height: tileSize,
                    }}
                >
                    <span
                        className="text-[8px] font-mono font-bold px-1 rounded whitespace-nowrap"
                        style={{ backgroundColor: 'rgba(0,0,0,0.7)', color: '#fff' }}
                    >
                        {label}
                    </span>
                </div>,
            );
        }

        return elements;
    }, [showDebugOverlay, engine, gridToScreen, tileSize]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full relative cursor-crosshair overflow-hidden touch-none select-none bg-parchment transition-colors duration-1000"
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
                <div
                    className="absolute pointer-events-none"
                    style={{
                        width: gridCols * tileSize, height: gridRows * tileSize,
                        left: -(gridCols / 2) * tileSize, top: -(gridRows / 2) * tileSize,
                        backgroundImage: `linear-gradient(${theme.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${theme.grid} 1.5px, transparent 1.5px)`,
                        backgroundSize: `${tileSize}px ${tileSize}px`,
                        opacity: 0.12,
                    }}
                />

                {USE_CANVAS_RENDERER && (
                    <RegionCanvasRenderer
                        regions={engine.getAllRegions()}
                        cells={cells}
                        gridCols={gridCols}
                        gridRows={gridRows}
                        tileSize={tileSize}
                        theme={theme}
                        renderVersion={pipeline.renderVersion}
                    />
                )}

                {!USE_CANVAS_RENDERER && (
                    <div style={{ position: 'absolute', left: 0, top: 0 }} className="pointer-events-auto">
                        {tileElements}
                    </div>
                )}

                {showDebugOverlay && (
                    <div style={{ position: 'absolute', left: 0, top: 0 }} className="pointer-events-none">
                        {debugElements}
                    </div>
                )}

                <div style={{ position: 'absolute', left: 0, top: 0 }} className="pointer-events-none">
                    {previewElements}
                </div>
            </div>

            <div className="absolute bottom-10 left-10 flex flex-col gap-2">
                <div className="flex items-center gap-px">
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}cc` }} />
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}1a` }} />
                    <div className="h-1.5 w-12" style={{ backgroundColor: `${theme.stroke}cc` }} />
                </div>
                <span className="carto-label text-[9px] font-bold uppercase tracking-[0.3em] drop-shadow-sm" style={{ color: `${theme.stroke}cc` }}>
                    Survey Scale: 1:{Math.round(25000 / worldZoom).toLocaleString()}
                </span>
            </div>

            <div className="absolute bottom-10 right-10 flex gap-8 carto-label text-[8px] font-bold uppercase tracking-widest" style={{ color: `${theme.stroke}66` }}>
                <span>[Left Click] Stamp</span>
                <span>[Alt/Mid Click] Pan</span>
                <span>[Scroll] Zoom</span>
            </div>
        </div>
    );
};
