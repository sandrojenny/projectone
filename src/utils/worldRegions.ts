import type { WorldCell, ModifierType, ModifierDensity } from './worldBrush';

export interface RegionBounds {
    minCol: number;
    maxCol: number;
    minRow: number;
    maxRow: number;
}

export interface Region {
    id: string;
    type: 'land' | 'modifier';
    modifierType?: ModifierType;
    modifierDensity?: ModifierDensity;
    tileIds: string[];
    boundingBox: RegionBounds;
}

const NEIGHBORS: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0]];

export function parseKey(key: string): [number, number] {
    const idx = key.indexOf(',');
    return [Number(key.slice(0, idx)), Number(key.slice(idx + 1))];
}

function computeBounds(keys: string[]): RegionBounds {
    let minCol = Infinity, maxCol = -Infinity;
    let minRow = Infinity, maxRow = -Infinity;
    for (const key of keys) {
        const [col, row] = parseKey(key);
        if (col < minCol) minCol = col;
        if (col > maxCol) maxCol = col;
        if (row < minRow) minRow = row;
        if (row > maxRow) maxRow = row;
    }
    return { minCol, maxCol, minRow, maxRow };
}

/**
 * Detects connected land regions via 4-connected BFS.
 * All land cells belong to land regions regardless of their modifier.
 */
export function detectLandRegions(
    cells: Record<string, WorldCell>,
): Region[] {
    const visited = new Set<string>();
    const regions: Region[] = [];
    let nextId = 0;

    for (const startKey of Object.keys(cells)) {
        if (visited.has(startKey)) continue;
        const startCell = cells[startKey];
        if (startCell.terrain === 'water') continue;

        const regionKeys: string[] = [];
        const queue: string[] = [startKey];
        visited.add(startKey);

        while (queue.length > 0) {
            const key = queue.pop()!;
            regionKeys.push(key);

            const [col, row] = parseKey(key);
            for (const [dc, dr] of NEIGHBORS) {
                const nk = `${col + dc},${row + dr}`;
                if (visited.has(nk) || !(nk in cells)) continue;
                const nCell = cells[nk];
                if (nCell.terrain === 'water') continue;
                visited.add(nk);
                queue.push(nk);
            }
        }

        regions.push({
            id: `land_${nextId++}`,
            type: 'land',
            tileIds: regionKeys,
            boundingBox: computeBounds(regionKeys),
        });
    }

    return regions;
}

/**
 * Detects modifier regions via 4-connected BFS.
 * Groups by modifierType AND modifierDensity.
 * Only cells WITH a modifier are included.
 */
export function detectModifierRegions(
    cells: Record<string, WorldCell>,
): Region[] {
    const visited = new Set<string>();
    const regions: Region[] = [];
    let nextId = 0;

    for (const startKey of Object.keys(cells)) {
        const startCell = cells[startKey];
        if (startCell.terrain === 'water' || !startCell.modifier || visited.has(startKey)) continue;

        const targetType = startCell.modifier.type;
        const targetDensity = startCell.modifier.density;

        const regionKeys: string[] = [];
        const queue: string[] = [startKey];
        visited.add(startKey);

        while (queue.length > 0) {
            const key = queue.pop()!;
            regionKeys.push(key);

            const [col, row] = parseKey(key);
            for (const [dc, dr] of NEIGHBORS) {
                const nk = `${col + dc},${row + dr}`;
                if (visited.has(nk)) continue;

                const neighbor = cells[nk];
                if (!neighbor || neighbor.terrain === 'water' || !neighbor.modifier) continue;
                if (neighbor.modifier.type !== targetType) continue;
                if (neighbor.modifier.density !== targetDensity) continue;

                visited.add(nk);
                queue.push(nk);
            }
        }

        regions.push({
            id: `mod_${nextId++}`,
            type: 'modifier',
            modifierType: targetType,
            modifierDensity: targetDensity,
            tileIds: regionKeys,
            boundingBox: computeBounds(regionKeys),
        });
    }

    return regions;
}

/**
 * Runs both land and modifier detection, returns the combined list.
 */
export function detectAllRegions(
    cells: Record<string, WorldCell>,
): Region[] {
    return [
        ...detectLandRegions(cells),
        ...detectModifierRegions(cells),
    ];
}

/**
 * Returns only the regions that contain at least one key from `dirtyKeys`.
 */
export function findAffectedRegions(
    allRegions: Region[],
    dirtyKeys: Set<string>,
): Region[] {
    return allRegions.filter((r) => r.tileIds.some((k) => dirtyKeys.has(k)));
}

/**
 * Extracts the outer boundary of a set of tiles as one or more closed polygon
 * loops in pixel coordinates. Uses directed boundary-edge detection with
 * clockwise winding (screen coords, Y-down) and contour chaining.
 *
 * For 4-connected regions this always produces exactly one loop.
 * Disjoint tile groups produce multiple loops.
 */
export function extractRegionOutlines(
    tileIds: string[],
    tileSize: number,
): Array<Array<[number, number]>> {
    if (tileIds.length === 0) return [];

    const tileSet = new Set(tileIds);
    const edgeMap = new Map<string, string>();

    const cornerKey = (x: number, y: number) => `${x},${y}`;

    for (const tileId of tileIds) {
        const [col, row] = parseKey(tileId);

        if (!tileSet.has(`${col},${row - 1}`)) {
            edgeMap.set(cornerKey(col, row), cornerKey(col + 1, row));
        }
        if (!tileSet.has(`${col + 1},${row}`)) {
            edgeMap.set(cornerKey(col + 1, row), cornerKey(col + 1, row + 1));
        }
        if (!tileSet.has(`${col},${row + 1}`)) {
            edgeMap.set(cornerKey(col + 1, row + 1), cornerKey(col, row + 1));
        }
        if (!tileSet.has(`${col - 1},${row}`)) {
            edgeMap.set(cornerKey(col, row + 1), cornerKey(col, row));
        }
    }

    const loops: Array<Array<[number, number]>> = [];
    const visited = new Set<string>();

    for (const startKey of edgeMap.keys()) {
        if (visited.has(startKey)) continue;

        const loop: Array<[number, number]> = [];
        let currentKey = startKey;

        while (!visited.has(currentKey)) {
            visited.add(currentKey);
            const [cx, cy] = currentKey.split(',').map(Number);
            loop.push([cx * tileSize, cy * tileSize]);

            const nextKey = edgeMap.get(currentKey);
            if (!nextKey) break;
            currentKey = nextKey;
        }

        if (loop.length >= 3) {
            loops.push(loop);
        }
    }

    return loops;
}
