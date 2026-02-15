import React, { useRef, useState } from 'react';
import { useStore } from '../../store/useStore';
import type { TerrainType } from '../../store/useStore';

const TERRAIN_COLORS: Record<TerrainType, string> = {
    grass: '#e2e8d5', // Soft Sage
    sand: '#f5ead6',  // Warm Sand
    rock: '#dbe0e5',  // Cool Stone
    snow: '#f7f9fa',  // Peak White
    water: '#d1e0eb'  // Modern Atlas Blue
};

// Modern Hatching for water: 10-15% opacity parallel lines
const WATER_PATTERN = `repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 6px,
    rgba(100, 140, 180, 0.12) 6px,
    rgba(100, 140, 180, 0.12) 7px
)`;

const getMapTexture = (noiseOpacity: number, tint: string) =>
    `linear-gradient(${tint}, ${tint}), url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='${noiseOpacity}'/%3E%3C/svg%3E")`;

export const GridCanvas: React.FC = () => {
    const {
        activeWorldPlanetId,
        worldsData,
        setWorldCell,
        activeTerrain,
        activeHeight
    } = useStore();

    // Simplified atlas styles - we use a fixed ivory base now
    // (Removed unused styling logic)

    const world = activeWorldPlanetId ? worldsData[activeWorldPlanetId] : null;
    const gridSize = world?.gridSize || 20;
    const cells = world?.cells || {};
    const { cosmosList } = useStore();
    const planet = cosmosList
        .flatMap(c => c.celestialBodies || [])
        .find(b => b.id === activeWorldPlanetId);

    const containerRef = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [isPainting, setIsPainting] = useState(false);
    const lastMousePos = useRef({ x: 0, y: 0 });

    const cellSize = 60 * zoom;
    const tileWidth = cellSize * 2;
    const tileHeight = tileWidth * Math.tan(30 * (Math.PI / 180)); // Strict 30°

    const gridToScreen = (col: number, row: number) => {
        const x = (col - row) * (tileWidth / 2);
        const y = (col + row) * (tileHeight / 2);
        return { x, y };
    };

    const screenToGrid = (clientX: number, clientY: number) => {
        if (!containerRef.current) return { col: -1, row: -1 };
        const rect = containerRef.current.getBoundingClientRect();

        // Remove pan and center offset
        const x = clientX - rect.left - rect.width / 2 - pan.x;
        const y = clientY - rect.top - rect.height / 2 - pan.y;

        // Inverse iso projection
        const col = Math.floor((y / (tileHeight / 2) + x / (tileWidth / 2)) / 2);
        const row = Math.floor((y / (tileHeight / 2) - x / (tileWidth / 2)) / 2);

        return { col, row };
    };

    // Handle Zoom (Google Maps style)
    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            const delta = e.deltaY > 0 ? 0.95 : 1.05;
            setZoom(prev => Math.min(Math.max(prev * delta, 0.4), 4));
        } else {
            setPan(prev => ({
                x: prev.x - e.deltaX,
                y: prev.y - e.deltaY
            }));
        }
    };

    // Handle Pan & Interaction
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
            setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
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

    const handleDoubleClick = () => {
        setZoom(1);
        setPan({ x: 0, y: 0 });
    };

    return (
        <div
            ref={containerRef}
            className="w-full h-full relative cursor-default overflow-hidden touch-none select-none transition-colors duration-500 bg-[#fdfbf7]"
            style={{
                backgroundImage: getMapTexture(0.03, 'transparent')
            }}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDoubleClick={handleDoubleClick}
        >
            <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{
                    transform: `translate(${pan.x}px, ${pan.y}px)`
                }}
            >
                <div
                    className="relative group/map"
                    style={{
                        width: gridSize * tileWidth,
                        height: gridSize * tileHeight,
                    }}
                >
                    {Array.from({ length: gridSize * gridSize }).map((_, i) => {
                        const col = i % gridSize;
                        const row = Math.floor(i / gridSize);
                        const cell = cells[`${col},${row}`];
                        if (!cell) return null;

                        const { x, y } = gridToScreen(col, row);
                        const isWater = cell.terrain === 'water';
                        const isRock = cell.terrain === 'rock';
                        const isGrass = cell.terrain === 'grass';

                        // Relief Shading: Tonal shift based on height
                        const heightOpacity = cell.height * 0.05;
                        const bgColor = TERRAIN_COLORS[cell.terrain];

                        return (
                            <React.Fragment key={`${col}-${row}`}>
                                <div
                                    className="absolute transition-all duration-300"
                                    style={{
                                        width: tileWidth + 1,
                                        height: tileHeight + 1,
                                        left: x,
                                        top: y,
                                        backgroundColor: bgColor,
                                        backgroundImage: isWater ? WATER_PATTERN : 'none',
                                        clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
                                        transform: `translate(-50%, -50%)`,
                                        filter: cell.height > 0 ? `brightness(${1 - heightOpacity}) contrast(${1 + heightOpacity})` : 'none',
                                        zIndex: col + row
                                    }}
                                >
                                    {/* Grid Line Overlay */}
                                    <div className="absolute inset-0 border-[0.5px] border-black/[0.04] opacity-0 group-hover/map:opacity-100 transition-opacity pointer-events-none"
                                        style={{ clipPath: 'inherit' }} />

                                    {/* CARTOGRAPHIC SYMBOLS */}
                                    {isRock && cell.height >= 2 && (
                                        <div className="absolute inset-0 flex items-center justify-center opacity-60">
                                            <svg width="65%" height="65%" viewBox="0 0 40 40" fill="none" className="text-neutral-900/40">
                                                {/* Mountain Base */}
                                                <path d="M8 32 L20 12 L32 32" stroke="currentColor" strokeWidth="0.75" />
                                                <path d="M20 12 L14 22 L20 20 L26 26" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.5" />
                                                <path d="M8 32 H32" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 2" strokeOpacity="0.3" />
                                            </svg>
                                        </div>
                                    )}

                                    {isGrass && cell.height <= 1 && (
                                        <div className="absolute inset-0 flex items-center justify-center p-4">
                                            <div className="grid grid-cols-2 gap-4 opacity-40">
                                                {[...Array(2)].map((_, idx) => (
                                                    <svg key={idx} width="12" height="12" viewBox="0 0 20 20" fill="none" className="text-neutral-900/30">
                                                        <path d="M10 4 V16 M6 10 L10 6 L14 10" stroke="currentColor" strokeWidth="1" />
                                                    </svg>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* EDITORIAL LABELS - Only on higher peaks or clusters */}
                                {cell.height >= 3 && col % 6 === 0 && row % 6 === 0 && (
                                    <div
                                        className="absolute pointer-events-none select-none text-center"
                                        style={{
                                            left: x,
                                            top: y - tileHeight / 2 - 15,
                                            zIndex: 1000,
                                            transform: 'translate(-50%, -50%)'
                                        }}
                                    >
                                        <span className="text-[6px] font-bold tracking-[0.4em] uppercase text-neutral-900/60 font-sans whitespace-nowrap">
                                            The {planet?.name.split(' ')[0] || 'Unknown'} Highlands
                                        </span>
                                        <div className="h-[0.5px] w-8 mx-auto mt-1 bg-neutral-900/20" />
                                    </div>
                                )}

                                {isWater && col % 8 === 0 && row % 8 === 0 && (
                                    <div
                                        className="absolute pointer-events-none select-none text-center"
                                        style={{
                                            left: x,
                                            top: y,
                                            zIndex: 500,
                                            transform: 'translate(-50%, -50%) rotate(-30deg)'
                                        }}
                                    >
                                        <span className="text-[6px] italic tracking-[0.3em] text-neutral-500/40 font-serif">
                                            Abyssal Plane
                                        </span>
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>

            {/* Subtle scale/info indicator */}
            <div className="absolute bottom-6 left-6 flex flex-col gap-1 pointer-events-none">
                <div className="h-px w-24 bg-neutral-900/10" />
                <span className="text-[8px] text-neutral-400 font-semibold tracking-widest uppercase">
                    Scale: 1:25000 // 40m/Cell
                </span>
            </div>

            {/* Help hint minimized */}
            <div className="absolute bottom-6 right-6 text-[8px] text-neutral-400 font-semibold tracking-widest uppercase flex gap-4 opacity-50">
                <span>Pan: Drag</span>
                <span>Zoom: Ctrl+Scroll</span>
                <span>Reset: Dbl-Click</span>
            </div>
        </div>
    );
};
