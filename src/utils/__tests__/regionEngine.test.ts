import { describe, it, expect } from 'vitest';
import type { WorldCell } from '../worldBrush';
import { RegionEngine } from '../regionEngine';

function land(mod?: WorldCell['modifier']): WorldCell {
    return { terrain: 'land', heightLevel: mod?.type === 'mountain' ? 2 : 1, modifier: mod };
}

describe('RegionEngine', () => {
    it('starts with no cached regions', () => {
        const engine = new RegionEngine();
        expect(engine.getAllRegions()).toEqual([]);
        expect(engine.isDirty()).toBe(true);
    });

    it('recalculate populates cached regions', () => {
        const engine = new RegionEngine();
        const cells = {
            '0,0': land(), '1,0': land(),
            '5,5': land({ type: 'forest', density: 'medium' }),
        };
        engine.recalculate(cells, 20);

        expect(engine.isDirty()).toBe(false);
        expect(engine.getLandRegions().length).toBeGreaterThanOrEqual(2);
        expect(engine.getModifierRegions()).toHaveLength(1);
    });

    it('getAllRegions returns same array when called twice without recalculate', () => {
        const engine = new RegionEngine();
        engine.recalculate({ '0,0': land() }, 20);

        const first = engine.getAllRegions();
        const second = engine.getAllRegions();
        expect(first).toBe(second);
    });

    it('markDirty sets the dirty flag', () => {
        const engine = new RegionEngine();
        engine.recalculate({ '0,0': land() }, 20);
        expect(engine.isDirty()).toBe(false);
        engine.markDirty();
        expect(engine.isDirty()).toBe(true);
    });

    it('recalculate after markDirty updates regions', () => {
        const engine = new RegionEngine();
        engine.recalculate({ '0,0': land() }, 20);
        const before = engine.getAllRegions();
        expect(before.flatMap((r) => r.tileIds)).toContain('0,0');

        engine.markDirty();
        engine.recalculate({ '0,0': land(), '1,0': land() }, 20);
        const after = engine.getAllRegions();
        expect(after).not.toBe(before);
        const allTiles = after.flatMap((r) => r.tileIds);
        expect(allTiles).toContain('1,0');
    });

    it('getAffectedRegions filters by dirty keys', () => {
        const engine = new RegionEngine();
        const cells: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(),
            '5,5': land({ type: 'lake', density: 'light' }),
        };
        engine.recalculate(cells, 20);

        const affected = engine.getAffectedRegions(new Set(['5,5']));
        expect(affected.length).toBeGreaterThanOrEqual(1);
        for (const r of affected) {
            expect(r.tileIds).toContain('5,5');
        }

        const none = engine.getAffectedRegions(new Set(['9,9']));
        expect(none).toHaveLength(0);
    });

    it('getLandRegions returns only land type', () => {
        const engine = new RegionEngine();
        engine.recalculate({
            '0,0': land({ type: 'forest', density: 'light' }),
        }, 20);
        for (const r of engine.getLandRegions()) {
            expect(r.type).toBe('land');
        }
    });

    it('getModifierRegions returns only modifier type', () => {
        const engine = new RegionEngine();
        engine.recalculate({
            '0,0': land({ type: 'mountain', density: 'dense' }),
        }, 20);
        for (const r of engine.getModifierRegions()) {
            expect(r.type).toBe('modifier');
        }
    });
});

describe('RegionEngine stable IDs', () => {
    it('preserves region ID when region stays mostly the same', () => {
        const engine = new RegionEngine();

        const cells1: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(), '2,0': land(),
        };
        engine.recalculate(cells1, 20);
        const landId1 = engine.getLandRegions()[0].id;

        const cells2: Record<string, WorldCell> = {
            '0,0': land(), '1,0': land(), '2,0': land(), '3,0': land(),
        };
        engine.recalculate(cells2, 20);
        const landId2 = engine.getLandRegions()[0].id;

        expect(landId2).toBe(landId1);
    });

    it('preserves modifier region ID on minor change', () => {
        const engine = new RegionEngine();

        const cells1: Record<string, WorldCell> = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land({ type: 'forest', density: 'medium' }),
            '2,0': land({ type: 'forest', density: 'medium' }),
        };
        engine.recalculate(cells1, 20);
        const modId1 = engine.getModifierRegions()[0].id;

        const cells2: Record<string, WorldCell> = {
            '0,0': land({ type: 'forest', density: 'medium' }),
            '1,0': land({ type: 'forest', density: 'medium' }),
            '2,0': land({ type: 'forest', density: 'medium' }),
            '3,0': land({ type: 'forest', density: 'medium' }),
        };
        engine.recalculate(cells2, 20);
        const modId2 = engine.getModifierRegions()[0].id;

        expect(modId2).toBe(modId1);
    });

    it('assigns new ID when a region is completely new', () => {
        const engine = new RegionEngine();

        engine.recalculate({ '0,0': land() }, 20);
        const ids1 = new Set(engine.getAllRegions().map((r) => r.id));

        engine.recalculate({
            '0,0': land(),
            '10,10': land({ type: 'wetland', density: 'dense' }),
        }, 20);
        const newRegions = engine.getAllRegions().filter((r) => !ids1.has(r.id));
        expect(newRegions.length).toBeGreaterThanOrEqual(1);
    });
});
