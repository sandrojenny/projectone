import { parseKey } from './worldRegions';

const NEIGHBORS: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0]];

function toKey(col: number, row: number): string {
    return `${col},${row}`;
}

/**
 * BFS distance from region boundary inward.
 * Boundary tiles (those with at least one missing 4-neighbour) get distance 0.
 */
export function computeDistanceField(tileIds: string[]): Map<string, number> {
    const tileSet = new Set(tileIds);
    const dist = new Map<string, number>();
    const queue: string[] = [];

    for (const id of tileIds) {
        const [col, row] = parseKey(id);
        let isBoundary = false;
        for (const [dc, dr] of NEIGHBORS) {
            if (!tileSet.has(toKey(col + dc, row + dr))) {
                isBoundary = true;
                break;
            }
        }
        if (isBoundary) {
            dist.set(id, 0);
            queue.push(id);
        }
    }

    // If every tile is interior (shouldn't happen for finite regions) mark all 0
    if (queue.length === 0) {
        for (const id of tileIds) dist.set(id, 0);
        return dist;
    }

    let head = 0;
    while (head < queue.length) {
        const cur = queue[head++];
        const d = dist.get(cur)!;
        const [col, row] = parseKey(cur);
        for (const [dc, dr] of NEIGHBORS) {
            const nk = toKey(col + dc, row + dr);
            if (tileSet.has(nk) && !dist.has(nk)) {
                dist.set(nk, d + 1);
                queue.push(nk);
            }
        }
    }

    return dist;
}

export interface RidgeResult {
    ridgePath: Array<[number, number]>;
    tileRidgeDir: Map<string, [number, number]>;
    maxDistance: number;
}

/**
 * Extract an ordered ridge (medial) path through a set of tiles.
 *
 * 1. Find medial tiles (local distance maxima among 4-neighbours).
 *    For 1-tile-wide chains (maxDistance == 0) all tiles are medial.
 * 2. Chain medial tiles into an ordered path via BFS from an endpoint.
 * 3. Compute per-tile direction toward nearest ridge tile.
 */
export function extractRidgePath(
    tileIds: string[],
    distanceField: Map<string, number>,
): RidgeResult {
    const tileSet = new Set(tileIds);
    const maxDist = Math.max(...distanceField.values(), 0);

    // --- Step 1: find medial (ridge candidate) tiles ---
    const medialSet = new Set<string>();

    if (maxDist === 0) {
        // All tiles are boundary — thin chain, treat all as ridge
        for (const id of tileIds) medialSet.add(id);
    } else {
        for (const id of tileIds) {
            const d = distanceField.get(id) ?? 0;
            if (d === 0) continue;
            const [col, row] = parseKey(id);
            let isLocalMax = true;
            for (const [dc, dr] of NEIGHBORS) {
                const nk = toKey(col + dc, row + dr);
                const nd = distanceField.get(nk);
                if (nd !== undefined && nd > d) {
                    isLocalMax = false;
                    break;
                }
            }
            if (isLocalMax) medialSet.add(id);
        }
        // Fallback: if no medial tiles found, use tiles with max distance
        if (medialSet.size === 0) {
            for (const id of tileIds) {
                if ((distanceField.get(id) ?? 0) === maxDist) medialSet.add(id);
            }
        }
    }

    // --- Step 2: order medial tiles into a path ---
    // Build adjacency among medial tiles
    const medialAdj = new Map<string, string[]>();
    for (const id of medialSet) {
        const [col, row] = parseKey(id);
        const nbrs: string[] = [];
        for (const [dc, dr] of NEIGHBORS) {
            const nk = toKey(col + dc, row + dr);
            if (medialSet.has(nk)) nbrs.push(nk);
        }
        medialAdj.set(id, nbrs);
    }

    // Find an endpoint (degree <= 1) or pick any tile as start
    let startTile = medialSet.values().next().value as string;
    for (const [id, nbrs] of medialAdj) {
        if (nbrs.length <= 1) { startTile = id; break; }
    }

    // BFS/DFS to build ordered path (longest chain from start)
    const visited = new Set<string>();
    const orderedPath: Array<[number, number]> = [];

    // Use iterative DFS for longest-first traversal
    const stack: string[] = [startTile];
    visited.add(startTile);
    while (stack.length > 0) {
        const cur = stack.pop()!;
        orderedPath.push(parseKey(cur));
        const nbrs = medialAdj.get(cur) ?? [];
        // Sort neighbours for determinism; prefer unvisited with most connections
        const unvisited = nbrs.filter(n => !visited.has(n));
        if (unvisited.length > 0) {
            // Pick the neighbour deterministically (lowest key)
            unvisited.sort();
            const next = unvisited[0];
            visited.add(next);
            stack.push(next);
        }
    }

    // If not all medial tiles were reached (disconnected medial), add remaining
    for (const id of medialSet) {
        if (!visited.has(id)) {
            orderedPath.push(parseKey(id));
        }
    }

    // --- Step 3: per-tile ridge direction ---
    // BFS from medial tiles outward to compute direction toward nearest ridge tile
    const ridgeCoords = new Map<string, [number, number]>();
    for (const id of medialSet) {
        ridgeCoords.set(id, parseKey(id));
    }

    const tileRidgeDir = new Map<string, [number, number]>();
    // For medial tiles: direction along the ridge path (tangent)
    for (let i = 0; i < orderedPath.length; i++) {
        const [col, row] = orderedPath[i];
        const key = toKey(col, row);
        let dx = 0, dy = 0;
        if (orderedPath.length >= 2) {
            const prev = i > 0 ? orderedPath[i - 1] : orderedPath[i];
            const next = i < orderedPath.length - 1 ? orderedPath[i + 1] : orderedPath[i];
            dx = next[0] - prev[0];
            dy = next[1] - prev[1];
        }
        const len = Math.hypot(dx, dy);
        if (len < 0.001) {
            tileRidgeDir.set(key, [1, 0]);
        } else {
            tileRidgeDir.set(key, [dx / len, dy / len]);
        }
    }

    // BFS from medial tiles to assign direction to non-medial tiles
    const dirQueue: string[] = [...medialSet];
    const dirVisited = new Set<string>(medialSet);

    let dHead = 0;
    while (dHead < dirQueue.length) {
        const cur = dirQueue[dHead++];
        const [cc, cr] = parseKey(cur);
        const curCoord = ridgeCoords.get(cur)!;

        for (const [dc, dr] of NEIGHBORS) {
            const nk = toKey(cc + dc, cr + dr);
            if (tileSet.has(nk) && !dirVisited.has(nk)) {
                dirVisited.add(nk);
                dirQueue.push(nk);
                ridgeCoords.set(nk, curCoord);
                const [nc, nr] = parseKey(nk);
                const rdx = curCoord[0] - nc;
                const rdy = curCoord[1] - nr;
                const rlen = Math.hypot(rdx, rdy) || 1;
                tileRidgeDir.set(nk, [rdx / rlen, rdy / rlen]);
            }
        }
    }

    // Tiles that are their own ridge tile get a default direction
    for (const id of tileIds) {
        if (!tileRidgeDir.has(id)) {
            tileRidgeDir.set(id, [1, 0]);
        }
    }

    return { ridgePath: orderedPath, tileRidgeDir, maxDistance: maxDist };
}
