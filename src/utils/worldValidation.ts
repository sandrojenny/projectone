/**
 * Phase 5: Governance & Quality Control
 * Validates worlds on load for API version and technical limits.
 */

export const WORLD_API_VERSION = 2;
export const MAX_GRID_SIZE = 60;
export const MAX_CELL_COUNT = 10000;

export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
}

export function validateWorld(data: {
    gridSize?: number;
    cells?: Record<string, unknown>;
    version?: number;
}): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const version = data.version ?? 1;
    if (version > WORLD_API_VERSION) {
        errors.push(`Inkompatible API-Version: ${version} (erwartet ≤ ${WORLD_API_VERSION})`);
    }

    const gridSize = data.gridSize ?? 20;
    if (gridSize < 1 || gridSize > MAX_GRID_SIZE) {
        errors.push(`Ungültige Grid-Größe: ${gridSize} (erlaubt: 1–${MAX_GRID_SIZE})`);
    }

    const cells = data.cells ?? {};
    const cellCount = Object.keys(cells).length;
    if (cellCount > MAX_CELL_COUNT) {
        errors.push(`Zu viele Zellen: ${cellCount} (Limit: ${MAX_CELL_COUNT})`);
    }

    if (version < WORLD_API_VERSION) {
        warnings.push(`Welt nutzt ältere Version (${version}). Migration wird angewendet.`);
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings,
    };
}
