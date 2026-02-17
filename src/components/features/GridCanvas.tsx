import React, { useRef, useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import type { TerrainType } from '../../store/useStore';

const TERRAIN_COLORS: Record<TerrainType, string> = {
    grass: '#8a9a5b', // Sage Green / Emerald
    sand: '#d4b483',  // Sandy Gold
    rock: '#9a8c98',  // Stony Slate
    snow: '#e9ecef',  // Frost White
    water: '#778da9'  // Azure Blue
};

// Hand-drawn hatched pattern for water
const WATER_HATCH = `repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 8px,
    rgba(58, 53, 47, 0.05) 8px,
    rgba(58, 53, 47, 0.05) 9px
)`;

// Hand-drawn Mountain SVG
const MountainAsset = ({ height }: { height: number }) => (
    <svg viewBox="0 0 100 100" className="w-[120%] h-[120%] -translate-x-1 -translate-y-2 drop-shadow-sm opacity-80">
        <path
            d={`M 15 85 L 50 ${85 - height * 15} L 85 85 Z`}
            fill="none"
            stroke="#3a352f"
            strokeWidth="1.5"
            strokeLinejoin="round"
        />
        <path
            d={`M 50 ${85 - height * 15} L 35 ${85 - height * 5} L 55 ${85 - height * 8} L 65 ${85 - height * 3}`}
            fill="none"
            stroke="#3a352f"
            strokeWidth="0.8"
            strokeLinejoin="round"
            strokeOpacity="0.4"
        />
        {/* Shading lines */}
        <path d={`M 30 85 L 45 ${85 - height * 8}`} stroke="#3a352f" strokeWidth="0.5" strokeOpacity="0.2" />
        <path d={`M 35 85 L 48 ${85 - height * 10}`} stroke="#3a352f" strokeWidth="0.5" strokeOpacity="0.2" />
    </svg>
);

// Hand-drawn Tree Asset
const TreeAsset = () => (
    <svg viewBox="0 0 100 100" className="w-[60%] h-[60%] opacity-70">
        <path d="M 50 20 L 30 70 L 70 70 Z" fill="none" stroke="#3a352f" strokeWidth="2" />
        <path d="M 50 70 L 50 85" stroke="#3a352f" strokeWidth="2" />
        <path d="M 40 45 L 60 45" stroke="#3a352f" strokeWidth="1" strokeOpacity="0.3" />
    </svg>
);

// Hand-drawn Dune Asset
const DuneAsset = () => (
    <svg viewBox="0 0 100 100" className="w-[80%] h-[80%] opacity-60">
        <path d="M 10 80 Q 50 40 90 80" fill="none" stroke="#3a352f" strokeWidth="1" />
        <path d="M 25 75 Q 50 60 75 75" fill="none" stroke="#3a352f" strokeWidth="0.5" strokeOpacity="0.4" />
    </svg>
);

// Coastal Edge Asset - A hand-drawn stroke for the boundary
const CoastalEdge = ({ side }: { side: 'N' | 'S' | 'E' | 'W' }) => {
    const paths = {
        N: "M 0 2 Q 25 0, 50 3 Q 75 -1, 100 2",
        S: "M 0 98 Q 25 102, 50 97 Q 75 101, 100 98",
        E: "M 98 0 Q 102 25, 97 50 Q 101 75, 98 100",
        W: "M 2 0 Q -2 25, 3 50 Q -1 75, 2 100"
    };
    return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <path
                d={paths[side]}
                fill="none"
                stroke="#3a352f"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="opacity-40"
            />
            <path
                d={paths[side]}
                fill="none"
                stroke="#3a352f"
                strokeWidth="1"
                strokeLinecap="round"
                strokeDasharray="4 2"
                className="opacity-20"
                transform={side === 'N' ? 'translate(0, 4)' : side === 'S' ? 'translate(0, -4)' : side === 'E' ? 'translate(-4, 0)' : 'translate(4, 0)'}
            />
        </svg>
    );
};

// Terrain Border Asset - Subtle line between different land types
const TerrainBorder = ({ side }: { side: 'N' | 'S' | 'E' | 'W' }) => {
    const paths = {
        N: "M 5 0 L 95 0",
        S: "M 5 100 L 95 100",
        E: "M 100 5 L 100 95",
        W: "M 0 5 L 0 95"
    };
    return (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
            <path
                d={paths[side]}
                fill="none"
                stroke="#3a352f"
                strokeWidth="1"
                strokeOpacity="0.1"
                strokeDasharray="2 2"
            />
        </svg>
    );
};

export const GridCanvas: React.FC = () => {
    const {
        activeWorldPlanetId,
        worldsData,
        setWorldCell,
        activeTerrain,
        activeHeight,
        worldZoom,
        setWorldZoom,
        worldPan,
        setWorldPan
    } = useStore();

    const world = activeWorldPlanetId ? worldsData[activeWorldPlanetId] : null;
    const gridSize = world?.gridSize || 20;
    const cells = world?.cells || {};

    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isPainting, setIsPainting] = useState(false);
    const lastMousePos = useRef({ x: 0, y: 0 });

    const tileSize = 64 * worldZoom;

    const gridToScreen = (col: number, row: number) => {
        // Offset by half dimensions to center the grid i relative to the container's center
        const x = (col - gridSize / 2) * tileSize;
        const y = (row - gridSize / 2) * tileSize;
        return { x, y };
    };

    const screenToGrid = (clientX: number, clientY: number) => {
        if (!containerRef.current) return { col: -1, row: -1 };
        const rect = containerRef.current.getBoundingClientRect();

        const x = (clientX - rect.left - rect.width / 2) - worldPan.x;
        const y = (clientY - rect.top - rect.height / 2) - worldPan.y;

        const col = Math.floor(x / tileSize + gridSize / 2);
        const row = Math.floor(y / tileSize + gridSize / 2);

        return { col, row };
    };

    // Use a non-passive event listener for the wheel to allow preventing default behavior
    React.useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? 0.95 : 1.05;
                setWorldZoom(prev => Math.min(Math.max(prev * delta, 0.4), 4));
            } else {
                setWorldPan(prev => ({
                    x: prev.x - e.deltaX,
                    y: prev.y - e.deltaY
                }));
            }
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, [setWorldZoom, setWorldPan]);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
            setIsDragging(true);
        } else if (e.button === 0) {
            setIsPainting(true);
            const { col, row } = screenToGrid(e.clientX, e.clientY);
            if (col >= 0 && col < gridSize && row >= 0 && row < gridSize) {
                setWorldCell(activeWorldPlanetId!, col, row, {
                    terrain: activeTerrain,
                    height: activeHeight
                });
            }
        }
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging) {
            const dx = e.clientX - lastMousePos.current.x;
            const dy = e.clientY - lastMousePos.current.y;
            setWorldPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        } else if (isPainting) {
            const { col, row } = screenToGrid(e.clientX, e.clientY);
            if (col >= 0 && col < gridSize && row >= 0 && row < gridSize) {
                setWorldCell(activeWorldPlanetId!, col, row, {
                    terrain: activeTerrain,
                    height: activeHeight
                });
            }
        }
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsPainting(false);
    };

    // Calculate tile elements
    const tileElements = useMemo(() => {
        return Array.from({ length: gridSize * gridSize }).map((_, i) => {
            const col = i % gridSize;
            const row = Math.floor(i / gridSize);
            const cell = cells[`${col},${row}`];
            if (!cell) return null;

            const { x, y } = gridToScreen(col, row);
            const isWater = cell.terrain === 'water';
            const isRock = cell.terrain === 'rock';
            const isGrass = cell.terrain === 'grass';
            const isSand = cell.terrain === 'sand';
            const isSnow = cell.terrain === 'snow';

            const bgColor = TERRAIN_COLORS[cell.terrain];

            // Neighbor detection for autotiling
            const getNeighbor = (dc: number, dr: number) => cells[`${col + dc},${row + dr}`];

            const n = getNeighbor(0, -1);
            const s = getNeighbor(0, 1);
            const e = getNeighbor(1, 0);
            const w = getNeighbor(-1, 0);

            const isLand = !isWater;

            const needsCoast = (neighbor: any) => isLand && neighbor?.terrain === 'water';
            const needsBorder = (neighbor: any) => isLand && neighbor && neighbor.terrain !== cell.terrain && neighbor.terrain !== 'water';

            return (
                <div key={`${col}-${row}`} className="absolute" style={{ left: x, top: y, width: tileSize, height: tileSize }}>
                    {/* The Base Tile - Simple Square */}
                    <div
                        className="w-full h-full transition-colors duration-700 border border-black/[0.05]"
                        style={{
                            backgroundColor: bgColor,
                            backgroundImage: isWater ? WATER_HATCH : 'none',
                            opacity: 0.85,
                            mixBlendMode: 'multiply'
                        }}
                    />

                    {/* Autotiling Transitions */}
                    {needsCoast(n) && <CoastalEdge side="N" />}
                    {needsCoast(s) && <CoastalEdge side="S" />}
                    {needsCoast(e) && <CoastalEdge side="E" />}
                    {needsCoast(w) && <CoastalEdge side="W" />}

                    {needsBorder(n) && <TerrainBorder side="N" />}
                    {needsBorder(s) && <TerrainBorder side="S" />}
                    {needsBorder(e) && <TerrainBorder side="E" />}
                    {needsBorder(w) && <TerrainBorder side="W" />}

                    {/* Hand-Drawn Decorations */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        {isRock && cell.height > 1 && <MountainAsset height={cell.height} />}
                        {isGrass && cell.height === 1 && <div className="grid grid-cols-2 gap-2"><TreeAsset /><TreeAsset /></div>}
                        {isSand && cell.height >= 1 && <div className="mt-4"><DuneAsset /></div>}
                        {isSnow && cell.height > 2 && <MountainAsset height={cell.height + 1} />}
                    </div>

                    {/* Atmospheric Labels */}
                    {cell.height >= 3 && col % 5 === 0 && row % 5 === 0 && (
                        <div className="absolute inset-x-0 bottom-4 pointer-events-none select-none text-center">
                            <span className="carto-label text-[7px] font-bold text-[#3a352f]/60 uppercase tracking-[0.4em] whitespace-nowrap">
                                {isSnow ? 'The Frostfell' : isRock ? 'Highland' : 'Everwood'}
                            </span>
                        </div>
                    )}
                </div>
            );
        });
    }, [cells, gridSize, tileSize, worldZoom]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full relative cursor-crosshair overflow-hidden touch-none select-none bg-parchment transition-colors duration-1000"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDoubleClick={() => { setWorldZoom(1); setWorldPan({ x: 0, y: 0 }); }}
        >
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    transform: `translate(${worldPan.x}px, ${worldPan.y}px)`,
                    left: '50%',
                    top: '50%'
                }}
            >
                {/* Unified Fine Cartography Grid - Moves with the world */}
                <div
                    className="absolute pointer-events-none"
                    style={{
                        width: gridSize * tileSize,
                        height: gridSize * tileSize,
                        left: -(gridSize / 2) * tileSize,
                        top: -(gridSize / 2) * tileSize,
                        backgroundImage: `linear-gradient(#3a352f 1.5px, transparent 1.5px), linear-gradient(90deg, #3a352f 1.5px, transparent 1.5px)`,
                        backgroundSize: `${tileSize}px ${tileSize}px`,
                        opacity: 0.12,
                    }}
                />

                {/* World Container - Origin at center of viewport + pan */}
                <div style={{ position: 'absolute', left: 0, top: 0 }} className="pointer-events-auto">
                    {tileElements}
                </div>
            </div>

            {/* Scale Bar */}
            <div className="absolute bottom-10 left-10 flex flex-col gap-2">
                <div className="flex items-center gap-px">
                    <div className="h-1.5 w-12 bg-[#3a352f]/80" />
                    <div className="h-1.5 w-12 bg-[#3a352f]/10" />
                    <div className="h-1.5 w-12 bg-[#3a352f]/80" />
                </div>
                <span className="carto-label text-[9px] text-[#3a352f]/80 font-bold uppercase tracking-[0.3em] drop-shadow-sm">
                    Survey Scale: 1:{Math.round(25000 / worldZoom).toLocaleString()}
                </span>
            </div>

            {/* Tool Hints */}
            <div className="absolute bottom-10 right-10 flex gap-8 carto-label text-[8px] text-[#3a352f]/40 font-bold uppercase tracking-widest">
                <span>[Left Click] Draw</span>
                <span>[Alt/Mid Click] Pan</span>
                <span>[Scroll] Zoom</span>
            </div>
        </div>
    );
};
