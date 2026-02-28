import { useState } from 'react';
import { clsx } from 'clsx';
import { GlassPanel } from '../../../ui/GlassPanel';
import { useStore } from '../../../../store/useStore';

const GRID_COLS = 10;
const GRID_ROWS = 8;
const TILE_W = 84;
const TILE_H = 42;

const ROOMS = [
    { id: 'bridge', label: 'Bridge', tiles: [[4, 1], [5, 1], [4, 2], [5, 2]] },
    { id: 'engineering', label: 'Engineering', tiles: [[1, 4], [2, 4], [1, 5], [2, 5]] },
    { id: 'strategy', label: 'Strategy Room', tiles: [[6, 4], [7, 4], [6, 5], [7, 5]] },
    { id: 'hangar', label: 'Hangar', tiles: [[4, 6], [5, 6], [4, 7], [5, 7]] },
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
    const tribe = useStore((s) => s.tribe);
    const setTribeName = useStore((s) => s.setTribeName);
    const setTribeFocus = useStore((s) => s.setTribeFocus);
    const [selectedRoom, setSelectedRoom] = useState<string>('strategy');

    const floorTiles: Array<[number, number]> = [];
    for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
            floorTiles.push([c, r]);
        }
    }

    return (
        <div className="fixed inset-0 bg-[#0a0f18]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(160,200,255,0.15),transparent_45%)]" />

            <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative w-[980px] h-[620px] max-w-[94vw] max-h-[86vh] rounded-3xl border border-white/10 bg-black/30 backdrop-blur-sm overflow-hidden">
                    <svg
                        className="absolute inset-0 w-full h-full"
                        viewBox="-460 -250 920 700"
                    >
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
                    </svg>
                </div>
            </div>

            {selectedRoom === 'strategy' && (
                <div className="absolute right-6 top-24 z-50 w-[340px] max-w-[88vw]">
                    <GlassPanel className="p-5" intensity="medium">
                        <h3 className="text-white text-lg mb-1">Strategy Room</h3>
                        <p className="text-white/55 text-sm mb-4">Konfiguriere den Stamm für den Reisebeginn.</p>

                        <label className="block text-xs uppercase tracking-[0.2em] text-white/50 mb-2">Tribe Name</label>
                        <input
                            value={tribe.name}
                            onChange={(e) => setTribeName(e.target.value)}
                            className="w-full bg-black/35 border border-white/20 rounded-lg px-3 py-2 text-white mb-4 outline-none focus:border-cyan-300/70"
                            placeholder="Name deiner Sippe"
                        />

                        <label className="block text-xs uppercase tracking-[0.2em] text-white/50 mb-2">Focus</label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['expansion', 'science', 'trade', 'military'] as const).map((focus) => (
                                <button
                                    key={focus}
                                    onClick={() => setTribeFocus(focus)}
                                    className={clsx(
                                        'px-3 py-2 rounded-lg text-xs uppercase tracking-[0.14em] border transition-all',
                                        tribe.focus === focus
                                            ? 'bg-cyan-400/20 border-cyan-300/70 text-white'
                                            : 'bg-black/25 border-white/20 text-white/70 hover:text-white hover:bg-white/10',
                                    )}
                                >
                                    {focus}
                                </button>
                            ))}
                        </div>
                    </GlassPanel>
                </div>
            )}
        </div>
    );
};
