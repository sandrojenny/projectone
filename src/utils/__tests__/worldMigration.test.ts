import { describe, it, expect } from 'vitest';
import { migrateLegacyCell, migrateV1Cell, migrateWorldsData } from '../worldMigration';

// ---------------------------------------------------------------------------
// v0 (legacy) cell migration
// ---------------------------------------------------------------------------

describe('migrateLegacyCell', () => {
    it('converts grass to forest modifier with heightLevel 1', () => {
        const result = migrateLegacyCell({ terrain: 'grass', height: 2 });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'forest', density: 'medium' },
            heightLevel: 1,
        });
    });

    it('converts rock to mountain modifier', () => {
        const result = migrateLegacyCell({ terrain: 'rock', height: 4 });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'dense' },
            heightLevel: 3,
        });
    });

    it('converts rock with low height to mountain light with heightLevel 2', () => {
        const result = migrateLegacyCell({ terrain: 'rock', height: 1 });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'light' },
            heightLevel: 2,
        });
    });

    it('converts sand to plain land (no modifier)', () => {
        const result = migrateLegacyCell({ terrain: 'sand', height: 0 });
        expect(result).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('converts snow to plain land (no modifier)', () => {
        const result = migrateLegacyCell({ terrain: 'snow', height: 3 });
        expect(result).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('returns null for water (void)', () => {
        const result = migrateLegacyCell({ terrain: 'water', height: 0 });
        expect(result).toBeNull();
    });

    it('maps height 0 to light density', () => {
        const result = migrateLegacyCell({ terrain: 'grass', height: 0 });
        expect(result?.modifier?.density).toBe('light');
    });

    it('maps height 2 to medium density', () => {
        const result = migrateLegacyCell({ terrain: 'grass', height: 2 });
        expect(result?.modifier?.density).toBe('medium');
    });

    it('maps height 4 to dense density', () => {
        const result = migrateLegacyCell({ terrain: 'grass', height: 4 });
        expect(result?.modifier?.density).toBe('dense');
    });
});

// ---------------------------------------------------------------------------
// v1 cell migration
// ---------------------------------------------------------------------------

describe('migrateV1Cell', () => {
    it('maps vegetation to forest', () => {
        const result = migrateV1Cell({ modifier: { type: 'vegetation', density: 'medium' } });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'forest', density: 'medium' },
            heightLevel: 1,
        });
    });

    it('maps elevation to mountain with correct heightLevel', () => {
        const result = migrateV1Cell({ modifier: { type: 'elevation', density: 'dense' } });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'dense' },
            heightLevel: 3,
        });
    });

    it('maps elevation light to mountain with heightLevel 2', () => {
        const result = migrateV1Cell({ modifier: { type: 'elevation', density: 'light' } });
        expect(result).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'light' },
            heightLevel: 2,
        });
    });

    it('drops arid modifier, keeps as plain land', () => {
        const result = migrateV1Cell({ modifier: { type: 'arid', density: 'medium' } });
        expect(result).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(result.modifier).toBeUndefined();
    });

    it('drops frozen modifier, keeps as plain land', () => {
        const result = migrateV1Cell({ modifier: { type: 'frozen', density: 'dense' } });
        expect(result).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(result.modifier).toBeUndefined();
    });

    it('handles cell without modifier', () => {
        const result = migrateV1Cell({});
        expect(result).toEqual({ terrain: 'land', heightLevel: 1 });
    });
});

// ---------------------------------------------------------------------------
// Full worldsData migration
// ---------------------------------------------------------------------------

describe('migrateWorldsData', () => {
    it('migrates legacy (v0) world data correctly', () => {
        const legacy = {
            'planet-1': {
                planetId: 'planet-1',
                gridSize: 20,
                cells: {
                    '0,0': { terrain: 'grass' as const, height: 2 },
                    '1,1': { terrain: 'water' as const, height: 0 },
                    '2,2': { terrain: 'rock' as const, height: 4 },
                    '3,3': { terrain: 'sand' as const, height: 1 },
                },
            },
        };

        const result = migrateWorldsData(legacy);

        expect(result['planet-1'].cells['0,0']).toEqual({
            terrain: 'land',
            modifier: { type: 'forest', density: 'medium' },
            heightLevel: 1,
        });
        expect(result['planet-1'].cells['1,1']).toBeUndefined();
        expect(result['planet-1'].cells['2,2']).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'dense' },
            heightLevel: 3,
        });
        expect(result['planet-1'].cells['3,3']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('migrates v1 world data correctly', () => {
        const v1Data = {
            'planet-1': {
                planetId: 'planet-1',
                gridSize: 20,
                cells: {
                    '0,0': { modifier: { type: 'vegetation' as const, density: 'medium' as const } },
                    '1,1': { modifier: { type: 'elevation' as const, density: 'dense' as const } },
                    '2,2': { modifier: { type: 'arid' as const, density: 'light' as const } },
                    '3,3': {},
                },
            },
        };

        const result = migrateWorldsData(v1Data);

        expect(result['planet-1'].cells['0,0']).toEqual({
            terrain: 'land',
            modifier: { type: 'forest', density: 'medium' },
            heightLevel: 1,
        });
        expect(result['planet-1'].cells['1,1']).toEqual({
            terrain: 'land',
            modifier: { type: 'mountain', density: 'dense' },
            heightLevel: 3,
        });
        expect(result['planet-1'].cells['2,2']).toEqual({ terrain: 'land', heightLevel: 1 });
        expect(result['planet-1'].cells['3,3']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('passes through already-v2 data and adds terrain if missing', () => {
        const v2Data = {
            'planet-1': {
                planetId: 'planet-1',
                gridSize: 20,
                cells: {
                    '0,0': { terrain: 'land' as const, modifier: { type: 'forest' as const, density: 'medium' as const }, heightLevel: 1 as const },
                    '1,1': { terrain: 'land' as const, heightLevel: 1 as const },
                },
            },
        };

        const result = migrateWorldsData(v2Data);
        expect(result['planet-1'].cells['0,0']).toEqual(v2Data['planet-1'].cells['0,0']);
        expect(result['planet-1'].cells['1,1']).toEqual({ terrain: 'land', heightLevel: 1 });
    });

    it('preserves gridSize and planetId', () => {
        const legacy = {
            'planet-1': {
                planetId: 'planet-1',
                gridSize: 30,
                cells: { '0,0': { terrain: 'grass' as const, height: 1 } },
            },
        };
        const result = migrateWorldsData(legacy);
        expect(result['planet-1'].gridSize).toBe(30);
        expect(result['planet-1'].planetId).toBe('planet-1');
    });
});
