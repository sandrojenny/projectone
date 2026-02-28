/**
 * A* pathfinding on the isometric grid.
 * Walks only on land cells (terrain !== 'water').
 */

export interface GridCell {
    col: number;
    row: number;
}

const NEIGHBORS_4: [number, number][] = [[0, -1], [0, 1], [1, 0], [-1, 0]];

function toKey(col: number, row: number): string {
    return `${col},${row}`;
}

function heuristic(a: GridCell, b: GridCell): number {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

export interface WorldCellLike {
    terrain?: string;
}

/**
 * Find path from start to goal using A*.
 * @param cells - World cells (key: "col,row")
 * @param start - Start grid position
 * @param goal - Goal grid position
 * @param gridCols - Grid width
 * @param gridRows - Grid height
 * @returns Path as array of {col, row} or empty if unreachable
 */
export function findPath(
    cells: Record<string, WorldCellLike>,
    start: GridCell,
    goal: GridCell,
    gridCols: number,
    gridRows: number,
): GridCell[] {
    const isWalkable = (col: number, row: number): boolean => {
        if (col < 0 || col >= gridCols || row < 0 || row >= gridRows) return false;
        const cell = cells[toKey(col, row)];
        return cell != null && cell.terrain !== 'water';
    };

    if (!isWalkable(start.col, start.row) || !isWalkable(goal.col, goal.row)) {
        return [];
    }

    const startKey = toKey(start.col, start.row);
    const goalKey = toKey(goal.col, goal.row);
    if (startKey === goalKey) return [start];

    const openSet = new Map<string, GridCell>();
    openSet.set(startKey, start);
    const cameFrom = new Map<string, GridCell>();
    const gScore = new Map<string, number>();
    gScore.set(startKey, 0);
    const fScore = new Map<string, number>();
    fScore.set(startKey, heuristic(start, goal));

    while (openSet.size > 0) {
        let current: GridCell | null = null;
        let lowestF = Infinity;
        for (const [key, cell] of openSet) {
            const f = fScore.get(key) ?? Infinity;
            if (f < lowestF) {
                lowestF = f;
                current = cell;
            }
        }
        if (!current) break;

        const currentKey = toKey(current.col, current.row);
        if (currentKey === goalKey) {
            const path: GridCell[] = [goal];
            let c: GridCell | undefined = current;
            while (c) {
                const from = cameFrom.get(toKey(c.col, c.row));
                if (from) path.unshift(from);
                c = from;
            }
            return path;
        }

        openSet.delete(currentKey);

        for (const [dc, dr] of NEIGHBORS_4) {
            const nCol = current.col + dc;
            const nRow = current.row + dr;
            if (!isWalkable(nCol, nRow)) continue;

            const nKey = toKey(nCol, nRow);
            const tentativeG = (gScore.get(currentKey) ?? Infinity) + 1;
            if (tentativeG >= (gScore.get(nKey) ?? Infinity)) continue;

            cameFrom.set(nKey, current);
            gScore.set(nKey, tentativeG);
            fScore.set(nKey, tentativeG + heuristic({ col: nCol, row: nRow }, goal));
            openSet.set(nKey, { col: nCol, row: nRow });
        }
    }

    return [];
}
