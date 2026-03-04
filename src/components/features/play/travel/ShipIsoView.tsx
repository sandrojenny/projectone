import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { clsx } from 'clsx';

const GRID_COLS = 30;
const GRID_ROWS = 24;
const TILE_W = 84;
const TILE_H = 42;

const ROOMS = [
    { id: 'bridge', label: 'Bridge', tiles: [[14, 5], [15, 5], [14, 6], [15, 6]] },
    { id: 'engineering', label: 'Engineering', tiles: [[9, 13], [10, 13], [9, 14], [10, 14]] },
    { id: 'strategy', label: 'Strategy Room', tiles: [[18, 12], [19, 12], [18, 13], [19, 13]] },
    { id: 'hangar', label: 'Hangar', tiles: [[14, 18], [15, 18], [14, 19], [15, 19]] },
] as const;

const roomByTile = new Map<string, (typeof ROOMS)[number]>();
for (const room of ROOMS) {
    for (const [c, r] of room.tiles) {
        roomByTile.set(`${c},${r}`, room);
    }
}

function isoTileCenter(col: number, row: number): { x: number; y: number } {
    return {
        x: (col - row) * (TILE_W / 2),
        y: (col + row) * (TILE_H / 2),
    };
}

function isoDiamondPoints(col: number, row: number): string {
    const { x, y } = isoTileCenter(col, row);
    return [
        `${x},${y - TILE_H / 2}`,
        `${x + TILE_W / 2},${y}`,
        `${x},${y + TILE_H / 2}`,
        `${x - TILE_W / 2},${y}`,
    ].join(' ');
}

export const ShipIsoView = () => {
    const [selectedRoom, setSelectedRoom] = useState<string>('strategy');
    const [zoom, setZoom] = useState(0.95);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const isDraggingRef = useRef(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    const panStartRef = useRef({ x: 0, y: 0 });

    const floorTiles = useMemo(() => {
        const tiles: Array<[number, number]> = [];
        for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
                tiles.push([c, r]);
            }
        }
        return tiles;
    }, []);

    const clampZoom = (value: number) => Math.max(0.45, Math.min(2.8, value));

    const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
        isDraggingRef.current = true;
        dragStartRef.current = { x: event.clientX, y: event.clientY };
        panStartRef.current = { ...pan };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
        if (!isDraggingRef.current) return;
        const dx = event.clientX - dragStartRef.current.x;
        const dy = event.clientY - dragStartRef.current.y;
        setPan({
            x: panStartRef.current.x + dx,
            y: panStartRef.current.y + dy,
        });
    };

    const handlePointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
        isDraggingRef.current = false;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
        event.preventDefault();
        const factor = event.deltaY > 0 ? 0.92 : 1.08;
        setZoom((prev) => clampZoom(prev * factor));
    };

    return (
        <div className="fixed inset-0 bg-[#0a0f18]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(160,200,255,0.15),transparent_45%)]" />

            <div className="absolute inset-0 flex items-center justify-center">
                <div
                    className="relative w-[98vw] h-[86vh] rounded-3xl border border-white/10 bg-black/28 backdrop-blur-sm overflow-hidden"
                    onWheel={handleWheel}
                >
                    <svg
                        className="absolute inset-0 w-full h-full"
                        viewBox="-1300 -900 2600 1800"
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        onPointerLeave={handlePointerEnd}
                    >
                        <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
                            {floorTiles.map(([c, r]) => {
                                const room = roomByTile.get(`${c},${r}`);
                                const isActive = room?.id === selectedRoom;
                                return (
                                    <polygon
                                        key={`${c},${r}`}
                                        points={isoDiamondPoints(c, r)}
                                        onClick={() => room && setSelectedRoom(room.id)}
                                        className={clsx(room ? 'cursor-pointer' : 'cursor-default')}
                                        fill={
                                            room
                                                ? (isActive ? 'rgba(66,220,255,0.30)' : 'rgba(255,255,255,0.12)')
                                                : 'rgba(255,255,255,0.05)'
                                        }
                                        stroke={room ? (isActive ? 'rgba(160,240,255,0.95)' : 'rgba(255,255,255,0.35)') : 'rgba(255,255,255,0.12)'}
                                        strokeWidth={room ? 2 : 1}
                                    />
                                );
                            })}

                            {ROOMS.map((room) => {
                                const center = room.tiles.reduce(
                                    (acc, [c, r]) => {
                                        const pt = isoTileCenter(c, r);
                                        return { x: acc.x + pt.x, y: acc.y + pt.y };
                                    },
                                    { x: 0, y: 0 },
                                );
                                const x = center.x / room.tiles.length;
                                const y = center.y / room.tiles.length;

                                return (
                                    <text
                                        key={room.id}
                                        x={x}
                                        y={y + 4}
                                        textAnchor="middle"
                                        className="fill-white/90 text-[11px] uppercase tracking-[0.2em] pointer-events-none"
                                    >
                                        {room.label}
                                    </text>
                                );
                            })}
                        </g>
                    </svg>
                </div>
            </div>

            <div className="absolute top-24 right-6 z-50 rounded-xl border border-white/15 bg-black/35 backdrop-blur-sm px-3 py-2 text-xs uppercase tracking-[0.14em] text-white/75">
                <p>Zoom: {Math.round(zoom * 100)}%</p>
                <p className="text-white/45 mt-1">Wheel: Zoom · Drag: Move</p>
            </div>
        </div>
    );
};
