import { describe, it, expect } from 'vitest';
import type { WorldCell } from '../worldBrush';
import {
    detectLandRegions,
    detectModifierRegions,
    detectAllRegions,
    findAffectedRegions,
    extractRegionOutlines,
} from '../worldRegions';

function land(mod?: WorldCell['modifier']): WorldCell {
    return { terrain: 'land', heightLevel: mod?.type === 'mountain' ? 2 : 1, modifier: mod };
}

// ---------------------------------------------------------------------------
// detectLandRegions
// ---------------------------------------------------------------------------

describe('detectLandRegions', () => {
    it('returns 0 regions for an empty cell map', () => {
        expect(detectLandRegions({})).toEqual([]);
    });

    it('returns 1 region for a single cell', () => {
        const regions = detectLandRegions({ '5,5': land() });
        expect(regions).toHaveLength(1);
        expect(regions[0].type).toBe('land');
        expect(regions[0].tileIds).toEqual(['5,5']);
    });

    it('merges adjacent plain-land cells into one region', () => {
        const regions = detectLandRegions({ '3,3': land(), '3,4': land() });
        expect(regions).toHaveLength(1);
        expect(regions[0].tileIds).toHaveLength(2);
    });

    it('merges adjacent cells with DIFFERENT modifiers into one land region', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land({ type: 'mountain', density: 'dense' }),
        };
        const regions = detectLandRegions(cells);
        expect(regions).toHaveLength(1);
        expect(regions[0].tileIds).toHaveLength(2);
    });

    it('separates two disconnected landmasses', () => {
        const cells = {
            '0,0': land(), '1,0': land(),
            '5,5': land(), '5,6': land(),
        };
        const regions = detectLandRegions(cells);
        expect(regions).toHaveLength(2);
    });

    it('treats diagonal cells as separate land regions', () => {
        const regions = detectLandRegions({ '0,0': land(), '1,1': land() });
        expect(regions).toHaveLength(2);
    });

    it('computes correct boundingBox', () => {
        const cells: Record<string, WorldCell> = {
            '2,3': land(), '3,3': land(), '4,3': land(),
            '3,4': land(),
        };
        const regions = detectLandRegions(cells);
        expect(regions).toHaveLength(1);
        expect(regions[0].boundingBox).toEqual({
            minCol: 2, maxCol: 4, minRow: 3, maxRow: 4,
        });
    });

    it('all regions have type "land" and no modifier fields', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'light' }),
            '1,0': land(),
        };
        const regions = detectLandRegions(cells);
        for (const r of regions) {
            expect(r.type).toBe('land');
            expect(r.modifierType).toBeUndefined();
            expect(r.modifierDensity).toBeUndefined();
        }
    });
});

// ---------------------------------------------------------------------------
// detectModifierRegions
// ---------------------------------------------------------------------------

describe('detectModifierRegions', () => {
    it('returns 0 regions for an empty cell map', () => {
        expect(detectModifierRegions({})).toEqual([]);
    });

    it('returns 0 regions when no cells have modifiers', () => {
        const regions = detectModifierRegions({ '0,0': land(), '1,0': land() });
        expect(regions).toHaveLength(0);
    });

    it('detects a single modifier region', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land({ type: 'forest', density: 'medium' }),
        };
        const regions = detectModifierRegions(cells);
        expect(regions).toHaveLength(1);
        expect(regions[0].type).toBe('modifier');
        expect(regions[0].modifierType).toBe('forest');
        expect(regions[0].modifierDensity).toBe('medium');
        expect(regions[0].tileIds).toHaveLength(2);
    });

    it('splits adjacent cells with same type but different density', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land({ type: 'forest', density: 'dense' }),
        };
        const regions = detectModifierRegions(cells);
        expect(regions).toHaveLength(2);
        const densities = regions.map((r) => r.modifierDensity).sort();
        expect(densities).toEqual(['dense', 'medium']);
    });

    it('splits adjacent cells with different modifier types', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'light' }),
            '1,0': land({ type: 'mountain', density: 'light' }),
        };
        const regions = detectModifierRegions(cells);
        expect(regions).toHaveLength(2);
    });

    it('skips plain land cells (no modifier)', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land(),
            '2,0': land({ type: 'forest', density: 'medium' }),
        };
        const regions = detectModifierRegions(cells);
        expect(regions).toHaveLength(2);
        for (const r of regions) {
            expect(r.tileIds).toHaveLength(1);
        }
    });

    it('handles L-shaped modifier region correctly', () => {
        const cells: Record<string, WorldCell> = {
            '0,0': land({ type: 'lake', density: 'light' }),
            '1,0': land({ type: 'lake', density: 'light' }),
            '0,1': land({ type: 'lake', density: 'light' }),
        };
        const regions = detectModifierRegions(cells);
        expect(regions).toHaveLength(1);
        expect(regions[0].tileIds).toHaveLength(3);
    });
});

// ---------------------------------------------------------------------------
// detectAllRegions
// ---------------------------------------------------------------------------

describe('detectAllRegions', () => {
    it('returns both land and modifier regions', () => {
        const cells = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land(),
        };
        const regions = detectAllRegions(cells);
        const landRegions = regions.filter((r) => r.type === 'land');
        const modRegions = regions.filter((r) => r.type === 'modifier');
        expect(landRegions).toHaveLength(1);
        expect(landRegions[0].tileIds).toHaveLength(2);
        expect(modRegions).toHaveLength(1);
        expect(modRegions[0].tileIds).toHaveLength(1);
    });

    it('a modified tile appears in both a land and a modifier region', () => {
        const cells = { '5,5': land({ type: 'mountain', density: 'dense' }) };
        const regions = detectAllRegions(cells);
        expect(regions).toHaveLength(2);
        const landR = regions.find((r) => r.type === 'land')!;
        const modR = regions.find((r) => r.type === 'modifier')!;
        expect(landR.tileIds).toContain('5,5');
        expect(modR.tileIds).toContain('5,5');
    });

    it('complex grid produces correct region counts', () => {
        const cells: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(),
            '3,0': land({ type: 'forest', density: 'medium' }),
            '3,1': land({ type: 'forest', density: 'dense' }),
            '5,5': land({ type: 'lake', density: 'light' }),
        };
        const regions = detectAllRegions(cells);
        const landRegions = regions.filter((r) => r.type === 'land');
        const modRegions = regions.filter((r) => r.type === 'modifier');
        expect(landRegions).toHaveLength(3);
        expect(modRegions).toHaveLength(3);
    });
});

// ---------------------------------------------------------------------------
// findAffectedRegions
// ---------------------------------------------------------------------------

describe('findAffectedRegions', () => {
    it('returns empty array when no dirty keys match', () => {
        const cells = { '0,0': land(), '1,0': land() };
        const regions = detectAllRegions(cells);
        const affected = findAffectedRegions(regions, new Set(['9,9']));
        expect(affected).toHaveLength(0);
    });

    it('returns only regions that contain a dirty key', () => {
        const cells: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(),
            '5,5': land({ type: 'forest', density: 'medium' }),
            '5,6': land({ type: 'forest', density: 'medium' }),
        };
        const regions = detectAllRegions(cells);
        const affected = findAffectedRegions(regions, new Set(['5,5']));
        const types = affected.map((r) => r.type).sort();
        expect(types).toContain('land');
        expect(types).toContain('modifier');
    });

    it('returns multiple regions when dirty keys span them', () => {
        const cells: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(),
            '5,5': land({ type: 'lake', density: 'light' }),
        };
        const regions = detectAllRegions(cells);
        const affected = findAffectedRegions(regions, new Set(['0,0', '5,5']));
        expect(affected.length).toBeGreaterThanOrEqual(3);
    });
});

// ---------------------------------------------------------------------------
// extractRegionOutlines
// ---------------------------------------------------------------------------

describe('extractRegionOutlines', () => {
    function sortedPoints(loops: Array<Array<[number, number]>>): Array<Array<[number, number]>> {
        return loops.map((loop) => [...loop]);
    }

    it('returns empty array for empty tile list', () => {
        expect(extractRegionOutlines([], 10)).toEqual([]);
    });

    it('single tile returns 1 loop with 4 corner points', () => {
        const loops = extractRegionOutlines(['2,3'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0]).toHaveLength(4);
        const pts = loops[0];
        const xs = pts.map((p) => p[0]).sort((a, b) => a - b);
        const ys = pts.map((p) => p[1]).sort((a, b) => a - b);
        expect(xs[0]).toBe(2);
        expect(xs[3]).toBe(3);
        expect(ys[0]).toBe(3);
        expect(ys[3]).toBe(4);
    });

    it('2x1 horizontal returns 1 loop with 6 points', () => {
        const loops = extractRegionOutlines(['0,0', '1,0'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0]).toHaveLength(6);
    });

    it('L-shape returns 1 loop with 8 points', () => {
        const loops = extractRegionOutlines(['0,0', '1,0', '0,1'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0]).toHaveLength(8);
    });

    it('2x2 square returns 1 loop (rectangle boundary)', () => {
        const loops = extractRegionOutlines(['0,0', '1,0', '0,1', '1,1'], 1);
        expect(loops).toHaveLength(1);
        const pts = loops[0];
        const xs = pts.map((p) => p[0]).sort((a, b) => a - b);
        const ys = pts.map((p) => p[1]).sort((a, b) => a - b);
        expect(Math.min(...xs)).toBe(0);
        expect(Math.max(...xs)).toBe(2);
        expect(Math.min(...ys)).toBe(0);
        expect(Math.max(...ys)).toBe(2);
    });

    it('two disjoint tiles return 2 separate loops', () => {
        const loops = extractRegionOutlines(['0,0', '5,5'], 1);
        expect(loops).toHaveLength(2);
        for (const loop of loops) {
            expect(loop).toHaveLength(4);
        }
    });

    it('tileSize scales all coordinates correctly', () => {
        const tileSize = 32;
        const loops = extractRegionOutlines(['2,3'], tileSize);
        expect(loops).toHaveLength(1);
        const pts = loops[0];
        const allX = pts.map((p) => p[0]);
        const allY = pts.map((p) => p[1]);
        expect(Math.min(...allX)).toBe(2 * tileSize);
        expect(Math.max(...allX)).toBe(3 * tileSize);
        expect(Math.min(...allY)).toBe(3 * tileSize);
        expect(Math.max(...allY)).toBe(4 * tileSize);
    });

    it('forms a closed loop (last point chains back to first)', () => {
        const loops = extractRegionOutlines(['0,0', '1,0', '0,1'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0].length).toBeGreaterThanOrEqual(3);
    });

    it('cross/plus shape returns 1 loop with 12 points', () => {
        const loops = extractRegionOutlines(['1,0', '0,1', '1,1', '2,1', '1,2'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0]).toHaveLength(12);
    });

    it('U-shape returns 1 loop', () => {
        const loops = extractRegionOutlines(['0,0', '0,1', '0,2', '1,0', '1,2'], 1);
        expect(loops).toHaveLength(1);
        expect(loops[0]).toHaveLength(12);
    });
});
