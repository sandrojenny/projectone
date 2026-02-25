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
    modifier?: WorldCellModifier;
    heightLevel: HeightLevel;
    textureId?: 'earth';
}

/**
 * Derives the structural height level from a modifier.
 * Mountain density drives height; everything else stays at base level 1.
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
 * Build a batch of cell updates for a Landform Place stamp.
 * Creates plain land cells (heightLevel 1, no modifier) for every key.
 * Clears any existing modifiers on cells that are already land.
 */
export function buildLandformPlaceUpdate(
    keys: string[],
    _existingCells: Record<string, WorldCell>,
    landformType: LandformType = 'plain',
): Record<string, WorldCell> {
    const update: Record<string, WorldCell> = {};
    for (const key of keys) {
        update[key] = landformType === 'earth'
            ? { heightLevel: 1, textureId: 'earth' }
            : { heightLevel: 1 };
    }
    return update;
}

/**
 * Build a list of keys to delete for a Landform Erase stamp.
 */
export function buildLandformEraseKeys(keys: string[]): string[] {
    return keys;
}

/**
 * Build a batch of cell updates for a Modifier Apply stamp.
 * Only touches cells that are already land; sets the modifier and recomputes heightLevel.
 */
export function buildModifierApplyUpdate(
    keys: string[],
    existingCells: Record<string, WorldCell>,
    modType: ModifierType,
    density: ModifierDensity,
): Record<string, WorldCell> {
    const landKeys = filterLandKeys(keys, existingCells);
    const update: Record<string, WorldCell> = {};
    for (const key of landKeys) {
        update[key] = {
            modifier: { type: modType, density },
            heightLevel: computeHeightLevel(modType, density),
        };
    }
    return update;
}

/**
 * Build a batch of cell updates for a Modifier Erase stamp.
 * Removes modifiers from land cells but keeps the cell as land with heightLevel 1.
 */
export function buildModifierEraseUpdate(
    keys: string[],
    existingCells: Record<string, WorldCell>,
): Record<string, WorldCell> {
    const landKeys = filterLandKeys(keys, existingCells);
    const update: Record<string, WorldCell> = {};
    for (const key of landKeys) {
        update[key] = { heightLevel: 1 };
    }
    return update;
}
