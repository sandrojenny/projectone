import { useRef } from 'react';
import type { WorldCell } from './worldBrush';
import type { Region } from './worldRegions';
import { detectAllRegions, findAffectedRegions } from './worldRegions';

/**
 * Stateful engine that caches region detection results.
 * Designed to be instantiated once and reused across recalculations.
 */
export class RegionEngine {
    private cachedRegions: Region[] = [];
    private dirty = true;
    private nextIdCounter = 0;

    recalculate(cells: Record<string, WorldCell>, _gridSize: number): void {
        const freshRegions = detectAllRegions(cells);
        this.stabilizeIds(freshRegions);
        this.cachedRegions = freshRegions;
        this.dirty = false;
    }

    markDirty(): void {
        this.dirty = true;
    }

    isDirty(): boolean {
        return this.dirty;
    }

    getAllRegions(): Region[] {
        return this.cachedRegions;
    }

    getLandRegions(): Region[] {
        return this.cachedRegions.filter((r) => r.type === 'land');
    }

    getModifierRegions(): Region[] {
        return this.cachedRegions.filter((r) => r.type === 'modifier');
    }

    getAffectedRegions(dirtyKeys: Set<string>): Region[] {
        return findAffectedRegions(this.cachedRegions, dirtyKeys);
    }

    /**
     * Attempts to carry over IDs from the previous cache when a region's
     * tile set overlaps >50% with a previously known region of the same type.
     * New regions that don't match get a fresh incremental ID.
     */
    private stabilizeIds(freshRegions: Region[]): void {
        const previousByType = new Map<string, Region[]>();
        for (const prev of this.cachedRegions) {
            const key = prev.type;
            if (!previousByType.has(key)) previousByType.set(key, []);
            previousByType.get(key)!.push(prev);
        }

        const usedIds = new Set<string>();

        for (const region of freshRegions) {
            const candidates = previousByType.get(region.type) ?? [];
            let bestMatch: Region | null = null;
            let bestOverlap = 0;

            const freshSet = new Set(region.tileIds);

            for (const prev of candidates) {
                if (usedIds.has(prev.id)) continue;
                let overlap = 0;
                for (const t of prev.tileIds) {
                    if (freshSet.has(t)) overlap++;
                }
                const ratio = overlap / Math.max(region.tileIds.length, prev.tileIds.length);
                if (ratio > 0.5 && overlap > bestOverlap) {
                    bestOverlap = overlap;
                    bestMatch = prev;
                }
            }

            if (bestMatch) {
                region.id = bestMatch.id;
                usedIds.add(bestMatch.id);
            } else {
                region.id = `${region.type === 'land' ? 'land' : 'mod'}_${this.nextIdCounter++}`;
                usedIds.add(region.id);
            }
        }
    }
}

/**
 * React hook that maintains a stable RegionEngine instance across renders.
 */
export function useRegionEngine(): RegionEngine {
    const ref = useRef<RegionEngine | null>(null);
    if (!ref.current) {
        ref.current = new RegionEngine();
    }
    return ref.current;
}
