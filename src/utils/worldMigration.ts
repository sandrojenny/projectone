import type { WorldCell, ModifierDensity, ModifierType } from './worldBrush';
import { computeHeightLevel } from './worldBrush';

// ---------------------------------------------------------------------------
// v0 (legacy) format: terrain string + numeric height
// ---------------------------------------------------------------------------

interface LegacyWorldCell {
    terrain: 'grass' | 'sand' | 'rock' | 'snow' | 'water';
    height: number;
}

interface LegacyWorldData {
    planetId: string;
    cells: Record<string, LegacyWorldCell>;
    gridSize: number;
}

// ---------------------------------------------------------------------------
// v1 format: optional modifier (vegetation/arid/elevation/frozen), no heightLevel
// ---------------------------------------------------------------------------

type V1ModifierType = 'vegetation' | 'arid' | 'elevation' | 'frozen';

interface V1WorldCell {
    modifier?: {
        type: V1ModifierType;
        density: ModifierDensity;
    };
}

interface V1WorldData {
    planetId: string;
    cells: Record<string, V1WorldCell>;
    gridSize: number;
}

// ---------------------------------------------------------------------------
// v2 (current) format: re-exported from worldBrush
// ---------------------------------------------------------------------------

export interface WorldData {
    planetId: string;
    cells: Record<string, WorldCell>;
    gridSize: number;
}

// ---------------------------------------------------------------------------
// v0 -> v2 helpers
// ---------------------------------------------------------------------------

const TERRAIN_TO_V2_MODIFIER: Record<string, ModifierType | null> = {
    grass: 'forest',
    rock: 'mountain',
    sand: null,
    snow: null,
};

function heightToDensity(height: number): ModifierDensity {
    if (height >= 4) return 'dense';
    if (height >= 2) return 'medium';
    return 'light';
}

function isLegacyCell(cell: unknown): cell is LegacyWorldCell {
    return (
        cell !== null &&
        typeof cell === 'object' &&
        'terrain' in (cell as Record<string, unknown>) &&
        'height' in (cell as Record<string, unknown>)
    );
}

/**
 * Migrate a single v0 (legacy) cell directly to v2.
 * Returns `null` when the cell should be removed (water = void).
 */
export function migrateLegacyCell(cell: LegacyWorldCell): WorldCell | null {
    if (cell.terrain === 'water') return null;

    const modType = TERRAIN_TO_V2_MODIFIER[cell.terrain];
    if (!modType) {
        return { terrain: 'land', heightLevel: 1 };
    }

    const density = heightToDensity(cell.height);
    return {
        terrain: 'land',
        modifier: { type: modType, density },
        heightLevel: computeHeightLevel(modType, density),
    };
}

// ---------------------------------------------------------------------------
// v1 -> v2 helpers
// ---------------------------------------------------------------------------

const V1_TO_V2_MODIFIER: Record<V1ModifierType, ModifierType | null> = {
    vegetation: 'forest',
    elevation: 'mountain',
    arid: null,
    frozen: null,
};

function isV1Cell(cell: unknown): cell is V1WorldCell {
    if (cell === null || typeof cell !== 'object') return false;
    const rec = cell as Record<string, unknown>;
    if ('terrain' in rec) return false;
    if ('heightLevel' in rec) return false;
    return true;
}

/**
 * Migrate a single v1 cell to v2.
 * Maps vegetation->forest, elevation->mountain.
 * Drops arid/frozen modifiers (cell becomes plain land).
 */
export function migrateV1Cell(cell: V1WorldCell): WorldCell {
    if (!cell.modifier) {
        return { terrain: 'land', heightLevel: 1 };
    }

    const newType = V1_TO_V2_MODIFIER[cell.modifier.type];
    if (!newType) {
        return { terrain: 'land', heightLevel: 1 };
    }

    const density = cell.modifier.density;
    return {
        terrain: 'land',
        modifier: { type: newType, density },
        heightLevel: computeHeightLevel(newType, density),
    };
}

// ---------------------------------------------------------------------------
// Top-level migration: handles v0, v1, and already-v2 data
// ---------------------------------------------------------------------------

/**
 * Migrate an entire worldsData record to v2.
 * Handles mixed state where some worlds may be v0 (legacy), v1, or already v2.
 */
export function migrateWorldsData(
    worldsData: Record<string, LegacyWorldData | V1WorldData | WorldData>,
): Record<string, WorldData> {
    const result: Record<string, WorldData> = {};

    for (const [planetId, world] of Object.entries(worldsData)) {
        const newCells: Record<string, WorldCell> = {};
        let needsMigration = false;

        for (const [key, cell] of Object.entries(world.cells)) {
            if (isLegacyCell(cell)) {
                needsMigration = true;
                const migrated = migrateLegacyCell(cell as LegacyWorldCell);
                if (migrated !== null) {
                    newCells[key] = migrated;
                }
            } else if (isV1Cell(cell)) {
                needsMigration = true;
                newCells[key] = migrateV1Cell(cell);
            } else {
                newCells[key] = cell as WorldCell;
            }
        }

        const finalCells = needsMigration ? newCells : (world.cells as Record<string, WorldCell>);
        const cellsWithTerrain: Record<string, WorldCell> = {};
        for (const [k, c] of Object.entries(finalCells)) {
            cellsWithTerrain[k] = 'terrain' in c && c.terrain ? c : { ...c, terrain: 'land' as const };
        }
        result[planetId] = {
            planetId: world.planetId,
            gridSize: world.gridSize,
            cells: cellsWithTerrain,
        };
    }

    return result;
}
