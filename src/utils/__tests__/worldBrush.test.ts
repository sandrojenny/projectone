import { describe, it, expect } from 'vitest';
import {
    getStampKeys,
    filterLandKeys,
    placeLand,
    eraseLand,
    applyModifier,
    eraseModifier,
    computeHeightLevel,
} from '../worldBrush';
import type { WorldCell } from '../worldBrush';

describe('getStampKeys', () => {
    it('returns a single key for 1x1 brush', () => {
        const keys = getStampKeys(5, 5, 1, 20, 20);
        expect(keys).toEqual(['5,5']);
    });

    it('returns 9 keys for 3x3 brush in the middle', () => {
        const keys = getStampKeys(5, 5, 3, 20, 20);
        expect(keys).toHaveLength(9);
        expect(keys).toContain('4,4');
        expect(keys).toContain('5,5');
        expect(keys).toContain('6,6');
    });

    it('returns 25 keys for 5x5 brush in the middle', () => {
        const keys = getStampKeys(10, 10, 5, 20, 20);
        expect(keys).toHaveLength(25);
    });

    it('returns 49 keys for 7x7 brush in the middle', () => {
        const keys = getStampKeys(10, 10, 7, 20, 20);
        expect(keys).toHaveLength(49);
    });

    it('clips to grid bounds at top-left corner', () => {
        const keys = getStampKeys(0, 0, 3, 20, 20);
        expect(keys).toHaveLength(4);
        expect(keys).toContain('0,0');
        expect(keys).toContain('1,0');
        expect(keys).toContain('0,1');
        expect(keys).toContain('1,1');
    });

    it('clips to grid bounds at bottom-right corner', () => {
        const keys = getStampKeys(19, 19, 3, 20, 20);
        expect(keys).toHaveLength(4);
        expect(keys).toContain('18,18');
        expect(keys).toContain('19,19');
    });

    it('returns empty array for out-of-bounds center', () => {
        const keys = getStampKeys(-5, -5, 1, 20, 20);
        expect(keys).toHaveLength(0);
    });
});

describe('filterLandKeys', () => {
    it('keeps only keys that exist in the cells record', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', heightLevel: 1 },
            '6,6': { terrain: 'land', modifier: { type: 'forest', density: 'medium' }, heightLevel: 1 },
        };
        const result = filterLandKeys(['5,5', '6,6', '7,7'], cells);
        expect(result).toEqual(['5,5', '6,6']);
    });
});

describe('placeLand', () => {
    it('creates land cells with heightLevel 1 for new keys', () => {
        const update = placeLand(['3,3', '4,4'], {});
        expect(update['3,3']).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(update['4,4']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('clears modifiers on existing land cells', () => {
        const existing: Record<string, WorldCell> = {
            '3,3': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
        };
        const update = placeLand(['3,3', '4,4'], existing);
        expect(update['3,3']).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(update['3,3'].modifier).toBeUndefined();
        expect(update['4,4']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('resets heightLevel on mountain cells back to 1', () => {
        const existing: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
            '6,6': { terrain: 'land', modifier: { type: 'forest', density: 'medium' }, heightLevel: 1 },
        };
        const update = placeLand(['5,5', '6,6'], existing);
        expect(update['5,5'].heightLevel).toBe(1);
        expect(update['5,5'].modifier).toBeUndefined();
        expect(update['6,6'].heightLevel).toBe(1);
        expect(update['6,6'].modifier).toBeUndefined();
    });
});

describe('eraseLand', () => {
    it('returns all keys as-is', () => {
        expect(eraseLand(['1,1', '2,2'])).toEqual(['1,1', '2,2']);
    });
});

describe('applyModifier', () => {
    it('only applies to existing land cells', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', heightLevel: 1 },
            '6,6': { terrain: 'land', heightLevel: 1 },
        };
        const update = applyModifier(['5,5', '6,6', '7,7'], cells, 'wetland', 'light');
        expect(Object.keys(update)).toHaveLength(2);
        expect(update['5,5'].modifier).toEqual({ type: 'wetland', density: 'light' });
        expect(update['5,5'].heightLevel).toBe(1);
        expect(update['7,7']).toBeUndefined();
    });

    it('sets heightLevel 2 for mountain light', () => {
        const cells: Record<string, WorldCell> = { '5,5': { terrain: 'land', heightLevel: 1 } };
        const update = applyModifier(['5,5'], cells, 'mountain', 'light');
        expect(update['5,5'].heightLevel).toBe(2);
    });

    it('sets heightLevel 2 for mountain medium', () => {
        const cells: Record<string, WorldCell> = { '5,5': { terrain: 'land', heightLevel: 1 } };
        const update = applyModifier(['5,5'], cells, 'mountain', 'medium');
        expect(update['5,5'].heightLevel).toBe(2);
    });

    it('sets heightLevel 3 for mountain dense', () => {
        const cells: Record<string, WorldCell> = { '5,5': { terrain: 'land', heightLevel: 1 } };
        const update = applyModifier(['5,5'], cells, 'mountain', 'dense');
        expect(update['5,5'].heightLevel).toBe(3);
    });

    it('sets heightLevel 1 for non-mountain modifiers', () => {
        const cells: Record<string, WorldCell> = { '5,5': { terrain: 'land', heightLevel: 1 } };
        for (const mod of ['forest', 'wetland', 'lake'] as const) {
            const update = applyModifier(['5,5'], cells, mod, 'dense');
            expect(update['5,5'].heightLevel).toBe(1);
        }
    });
});

describe('eraseModifier', () => {
    it('removes modifier and resets heightLevel to 1', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
        };
        const update = eraseModifier(['5,5'], cells);
        expect(update['5,5']).toBeDefined();
        expect(update['5,5'].modifier).toBeUndefined();
        expect(update['5,5'].heightLevel).toBe(1);
    });

    it('skips non-land cells', () => {
        const update = eraseModifier(['5,5'], {});
        expect(Object.keys(update)).toHaveLength(0);
    });
});

describe('computeHeightLevel', () => {
    it('returns 1 when no modifier type', () => {
        expect(computeHeightLevel()).toBe(1);
        expect(computeHeightLevel(undefined, 'dense')).toBe(1);
    });

    it('returns 1 for forest at any density', () => {
        expect(computeHeightLevel('forest', 'light')).toBe(1);
        expect(computeHeightLevel('forest', 'medium')).toBe(1);
        expect(computeHeightLevel('forest', 'dense')).toBe(1);
    });

    it('returns 1 for wetland at any density', () => {
        expect(computeHeightLevel('wetland', 'light')).toBe(1);
        expect(computeHeightLevel('wetland', 'medium')).toBe(1);
        expect(computeHeightLevel('wetland', 'dense')).toBe(1);
    });

    it('returns 1 for lake at any density', () => {
        expect(computeHeightLevel('lake', 'light')).toBe(1);
        expect(computeHeightLevel('lake', 'medium')).toBe(1);
        expect(computeHeightLevel('lake', 'dense')).toBe(1);
    });

    it('returns 2 for mountain light', () => {
        expect(computeHeightLevel('mountain', 'light')).toBe(2);
    });

    it('returns 2 for mountain medium', () => {
        expect(computeHeightLevel('mountain', 'medium')).toBe(2);
    });

    it('returns 3 for mountain dense', () => {
        expect(computeHeightLevel('mountain', 'dense')).toBe(3);
    });
});

// ---------------------------------------------------------------------------
// Phase 1 Verification Scenarios
// ---------------------------------------------------------------------------

describe('V1: modifier on ocean/void must not change state', () => {
    it('returns empty update when all keys are void (not in cells)', () => {
        const update = applyModifier(
            ['0,0', '1,1', '2,2'],
            {},
            'forest',
            'dense',
        );
        expect(Object.keys(update)).toHaveLength(0);
    });

    it('only modifies land tiles in a mixed land/void stamp', () => {
        const cells: Record<string, WorldCell> = {
            '1,1': { terrain: 'land', heightLevel: 1 },
        };
        const update = applyModifier(
            ['0,0', '1,1', '2,2'],
            cells,
            'lake',
            'medium',
        );
        expect(Object.keys(update)).toHaveLength(1);
        expect(update['1,1'].modifier).toEqual({ type: 'lake', density: 'medium' });
        expect(update['0,0']).toBeUndefined();
        expect(update['2,2']).toBeUndefined();
    });

    it('modifier erase also skips void tiles', () => {
        const update = eraseModifier(['0,0', '1,1'], {});
        expect(Object.keys(update)).toHaveLength(0);
    });
});

describe('V2: landform place clears modifiers on affected tiles', () => {
    it('clears forest modifier', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', modifier: { type: 'forest', density: 'dense' }, heightLevel: 1 },
        };
        const update = placeLand(['5,5'], cells);
        expect(update['5,5']).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(update['5,5'].modifier).toBeUndefined();
    });

    it('clears mountain modifier and resets heightLevel', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
        };
        const update = placeLand(['5,5'], cells);
        expect(update['5,5']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('clears all modifiers in a multi-tile stamp', () => {
        const cells: Record<string, WorldCell> = {
            '4,4': { terrain: 'land', modifier: { type: 'forest', density: 'light' }, heightLevel: 1 },
            '5,5': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
            '6,6': { terrain: 'land', modifier: { type: 'wetland', density: 'medium' }, heightLevel: 1 },
        };
        const keys = ['4,4', '5,5', '6,6', '7,7'];
        const update = placeLand(keys, cells);
        for (const k of keys) {
            expect(update[k]).toEqual({ terrain: 'land', heightLevel: 1 });
            expect(update[k].modifier).toBeUndefined();
        }
    });
});

describe('V3: modifier overwrite (forest then mountain)', () => {
    it('second modifier completely replaces the first', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', heightLevel: 1 },
        };

        const afterForest = applyModifier(['5,5'], cells, 'forest', 'medium');
        expect(afterForest['5,5'].modifier).toEqual({ type: 'forest', density: 'medium' });
        expect(afterForest['5,5'].heightLevel).toBe(1);

        const afterMountain = applyModifier(['5,5'], afterForest, 'mountain', 'dense');
        expect(afterMountain['5,5'].modifier).toEqual({ type: 'mountain', density: 'dense' });
        expect(afterMountain['5,5'].heightLevel).toBe(3);
        expect(afterMountain['5,5'].modifier?.type).not.toBe('forest');
    });

    it('overwriting mountain with lake resets heightLevel', () => {
        const cells: Record<string, WorldCell> = {
            '5,5': { terrain: 'land', modifier: { type: 'mountain', density: 'dense' }, heightLevel: 3 },
        };
        const update = applyModifier(['5,5'], cells, 'lake', 'light');
        expect(update['5,5'].modifier).toEqual({ type: 'lake', density: 'light' });
        expect(update['5,5'].heightLevel).toBe(1);
    });
});

describe('V4: footprint centering verification', () => {
    it('3x3 at (5,5) is centered correctly', () => {
        const keys = getStampKeys(5, 5, 3, 20, 20);
        expect(keys).toHaveLength(9);
        expect(keys).toContain('5,5');
        const expected = [];
        for (let c = 4; c <= 6; c++) {
            for (let r = 4; r <= 6; r++) {
                expected.push(`${c},${r}`);
            }
        }
        expect(keys.sort()).toEqual(expected.sort());
    });

    it('5x5 at (10,10) is centered correctly', () => {
        const keys = getStampKeys(10, 10, 5, 20, 20);
        expect(keys).toHaveLength(25);
        expect(keys).toContain('10,10');
        const expected = [];
        for (let c = 8; c <= 12; c++) {
            for (let r = 8; r <= 12; r++) {
                expected.push(`${c},${r}`);
            }
        }
        expect(keys.sort()).toEqual(expected.sort());
    });

    it('7x7 at (10,10) is centered correctly', () => {
        const keys = getStampKeys(10, 10, 7, 20, 20);
        expect(keys).toHaveLength(49);
        expect(keys).toContain('10,10');
        const expected = [];
        for (let c = 7; c <= 13; c++) {
            for (let r = 7; r <= 13; r++) {
                expected.push(`${c},${r}`);
            }
        }
        expect(keys.sort()).toEqual(expected.sort());
    });

    it('cursor tile is always the geometric center', () => {
        for (const size of [3, 5, 7] as const) {
            const keys = getStampKeys(10, 10, size, 20, 20);
            const cols = keys.map(k => parseInt(k.split(',')[0]));
            const rows = keys.map(k => parseInt(k.split(',')[1]));
            const minC = Math.min(...cols);
            const maxC = Math.max(...cols);
            const minR = Math.min(...rows);
            const maxR = Math.max(...rows);
            expect((minC + maxC) / 2).toBe(10);
            expect((minR + maxR) / 2).toBe(10);
        }
    });
});

describe('V5: heightLevel consistency after combined operations', () => {
    it('full lifecycle: place -> mountain -> erase modifier -> forest -> erase land -> re-place', () => {
        const gridSize = 20;
        const key = '5,5';

        const step1 = placeLand([key], {});
        expect(step1[key].heightLevel).toBe(1);
        expect(step1[key].modifier).toBeUndefined();

        const step2 = applyModifier([key], step1, 'mountain', 'dense');
        expect(step2[key].heightLevel).toBe(3);
        expect(step2[key].modifier?.type).toBe('mountain');

        const step3 = eraseModifier([key], step2);
        expect(step3[key].heightLevel).toBe(1);
        expect(step3[key].modifier).toBeUndefined();

        const step4 = applyModifier([key], step3, 'forest', 'medium');
        expect(step4[key].heightLevel).toBe(1);
        expect(step4[key].modifier?.type).toBe('forest');

        const eraseKeys = eraseLand([key]);
        expect(eraseKeys).toEqual([key]);
        const afterErase: Record<string, WorldCell> = {};

        const step6 = placeLand([key], afterErase);
        expect(step6[key].heightLevel).toBe(1);
        expect(step6[key].modifier).toBeUndefined();
    });

    it('mountain density changes update heightLevel correctly', () => {
        const key = '5,5';
        const base: Record<string, WorldCell> = { [key]: { terrain: 'land', heightLevel: 1 } };

        const light = applyModifier([key], base, 'mountain', 'light');
        expect(light[key].heightLevel).toBe(2);

        const medium = applyModifier([key], light, 'mountain', 'medium');
        expect(medium[key].heightLevel).toBe(2);

        const dense = applyModifier([key], medium, 'mountain', 'dense');
        expect(dense[key].heightLevel).toBe(3);

        const backToLight = applyModifier([key], dense, 'mountain', 'light');
        expect(backToLight[key].heightLevel).toBe(2);
    });
});
