export type BrushSize = 1 | 3 | 5 | 7;
export type LandformType = 'plain' | 'earth';

export type ModifierType = 'forest' | 'mountain' | 'wetland' | 'lake';
export type ModifierDensity = 'light' | 'medium' | 'dense';
export type HeightLevel = 0 | 1 | 2 | 3;

export interface WorldCellModifier {
    type: ModifierType;
    density: ModifierDensity;
}

export interface WorldCell {
    terrain: 'land' | 'water';
    modifier?: WorldCellModifier;
    heightLevel: HeightLevel;
    textureId?: 'earth';
}

/**
 * Derives the structural height level from a modifier.
 * Mountain density drives height (light→2, medium→2, dense→3); everything else stays at base level 1.
 * Kept as computeHeightLevel for precision in the strategic API.
 */
export function computeHeightLevel(
    modType?: ModifierType,
    density?: ModifierDensity,
): HeightLevel {
    if (!modType || modType !== 'mountain') return 1;
    return density === 'dense' ? 3 : 2;
}

/**
 * Returns the grid keys ("col,row") covered by a square stamp of the given
 * size centred on (centerCol, centerRow), clipped to [0, gridCols) x [0, gridRows).
 */
export function getStampKeys(
    centerCol: number,
    centerRow: number,
    size: BrushSize,
    gridCols: number,
    gridRows: number,
): string[] {
    const half = Math.floor(size / 2);
    const keys: string[] = [];

    for (let dc = -half; dc <= half; dc++) {
        for (let dr = -half; dr <= half; dr++) {
            const c = centerCol + dc;
            const r = centerRow + dr;
            if (c >= 0 && c < gridCols && r >= 0 && r < gridRows) {
                keys.push(`${c},${r}`);
            }
        }
    }

    return keys;
}

/**
 * Filters stamp keys to only those that already contain land cells.
 * Used by the Modifier brush (modifiers only apply on existing land).
 */
export function filterLandKeys(
    keys: string[],
    existingCells: Record<string, WorldCell>,
): string[] {
    return keys.filter((k) => k in existingCells);
}

/**
 * Strategic API for Creators: Place land cells on the grid.
 * Creates plain land cells (heightLevel 1, no modifier) for every key.
 * Clears any existing modifiers on cells that are already land.
 * Use with setWorldCells to apply the batch update.
 */
export function placeLand(
    keys: string[],
    _existingCells: Record<string, WorldCell>,
    landformType: LandformType = 'plain',
): Record<string, WorldCell> {
    const update: Record<string, WorldCell> = {};
    for (const key of keys) {
        update[key] = landformType === 'earth'
            ? { terrain: 'land', heightLevel: 1, textureId: 'earth' }
            : { terrain: 'land', heightLevel: 1 };
    }
    return update;
}

/**
 * Strategic API for Creators: Return keys to erase (remove) from the grid.
 * Use with clearWorldCells to apply the batch deletion.
 */
export function eraseLand(keys: string[]): string[] {
    return keys;
}

/**
 * Strategic API for Creators: Apply a modifier (forest, mountain, wetland, lake) to land cells.
 * Only touches cells that are already land; sets the modifier and recomputes heightLevel.
 * Use with setWorldCells to apply the batch update.
 */
export function applyModifier(
    keys: string[],
    existingCells: Record<string, WorldCell>,
    modType: ModifierType,
    density: ModifierDensity,
): Record<string, WorldCell> {
    const landKeys = filterLandKeys(keys, existingCells);
    const update: Record<string, WorldCell> = {};
    for (const key of landKeys) {
        update[key] = {
            terrain: 'land',
            modifier: { type: modType, density },
            heightLevel: computeHeightLevel(modType, density),
        };
    }
    return update;
}

/**
 * Strategic API for Creators: Erase modifiers from land cells.
 * Removes modifiers but keeps the cell as land with heightLevel 1.
 * Use with setWorldCells to apply the batch update.
 */
export function eraseModifier(
    keys: string[],
    existingCells: Record<string, WorldCell>,
): Record<string, WorldCell> {
    const landKeys = filterLandKeys(keys, existingCells);
    const update: Record<string, WorldCell> = {};
    for (const key of landKeys) {
        update[key] = { terrain: 'land', heightLevel: 1 };
    }
    return update;
}
