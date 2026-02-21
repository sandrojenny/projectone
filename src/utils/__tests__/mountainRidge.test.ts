import { describe, it, expect } from 'vitest';
import { computeDistanceField, extractRidgePath } from '../mountainRidge';

describe('computeDistanceField', () => {
    it('single tile has distance 0', () => {
        const field = computeDistanceField(['3,4']);
        expect(field.get('3,4')).toBe(0);
    });

    it('1x3 horizontal line — all boundary (distance 0)', () => {
        const tiles = ['0,0', '1,0', '2,0'];
        const field = computeDistanceField(tiles);
        for (const t of tiles) expect(field.get(t)).toBe(0);
    });

    it('3x3 block — center has distance 1, edges have 0', () => {
        const tiles: string[] = [];
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) tiles.push(`${c},${r}`);
        const field = computeDistanceField(tiles);
        expect(field.get('1,1')).toBe(1);
        expect(field.get('0,0')).toBe(0);
        expect(field.get('1,0')).toBe(0);
        expect(field.get('0,1')).toBe(0);
    });

    it('5x5 block — center has distance 2', () => {
        const tiles: string[] = [];
        for (let c = 0; c < 5; c++) for (let r = 0; r < 5; r++) tiles.push(`${c},${r}`);
        const field = computeDistanceField(tiles);
        expect(field.get('2,2')).toBe(2);
        expect(field.get('1,1')).toBe(1);
        expect(field.get('0,0')).toBe(0);
    });

    it('covers all tiles', () => {
        const tiles = ['0,0', '1,0', '2,0', '1,1'];
        const field = computeDistanceField(tiles);
        expect(field.size).toBe(tiles.length);
    });
});

describe('extractRidgePath', () => {
    it('single tile returns 1-point ridge', () => {
        const tiles = ['5,5'];
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        expect(result.ridgePath).toHaveLength(1);
        expect(result.ridgePath[0]).toEqual([5, 5]);
        expect(result.maxDistance).toBe(0);
    });

    it('1x5 horizontal line — all tiles in ridge (thin chain)', () => {
        const tiles = ['0,0', '1,0', '2,0', '3,0', '4,0'];
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        expect(result.ridgePath.length).toBe(5);
        expect(result.maxDistance).toBe(0);
    });

    it('3x1 vertical line — all tiles in ridge', () => {
        const tiles = ['0,0', '0,1', '0,2'];
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        expect(result.ridgePath.length).toBe(3);
    });

    it('3x3 block — ridge passes through center', () => {
        const tiles: string[] = [];
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) tiles.push(`${c},${r}`);
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        const ridgeKeys = result.ridgePath.map(([c, r]) => `${c},${r}`);
        expect(ridgeKeys).toContain('1,1');
        expect(result.maxDistance).toBe(1);
    });

    it('L-shape — ridge follows the bend', () => {
        const tiles = ['0,0', '1,0', '2,0', '2,1', '2,2'];
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        expect(result.ridgePath.length).toBeGreaterThanOrEqual(3);
    });

    it('tileRidgeDir is defined for all tiles', () => {
        const tiles = ['0,0', '1,0', '2,0', '1,1'];
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        for (const t of tiles) {
            expect(result.tileRidgeDir.has(t)).toBe(true);
            const [dx, dy] = result.tileRidgeDir.get(t)!;
            const len = Math.hypot(dx, dy);
            expect(len).toBeCloseTo(1, 1);
        }
    });

    it('direction vectors are normalized', () => {
        const tiles: string[] = [];
        for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) tiles.push(`${c},${r}`);
        const field = computeDistanceField(tiles);
        const result = extractRidgePath(tiles, field);
        for (const [, [dx, dy]] of result.tileRidgeDir) {
            expect(Math.hypot(dx, dy)).toBeCloseTo(1, 1);
        }
    });

    it('deterministic output for same input', () => {
        const tiles = ['0,0', '1,0', '2,0', '2,1', '2,2', '1,1'];
        const field = computeDistanceField(tiles);
        const r1 = extractRidgePath(tiles, field);
        const r2 = extractRidgePath(tiles, field);
        expect(r1.ridgePath).toEqual(r2.ridgePath);
    });
});
