/**
 * Phase 4: IndexedDB Storage for Project One
 *
 * Migrates from localStorage to IndexedDB to bypass the 5MB limit for complex maps.
 * Uses idb-keyval for a simple async key-value API.
 *
 * Fallback: On first load, migrates existing localStorage data to IndexedDB.
 */
import { get, set, del } from 'idb-keyval';

const STORAGE_KEY = 'project-one-storage';

/**
 * Migrate from localStorage to IndexedDB if IndexedDB is empty.
 * Call once on app init.
 */
export async function migrateFromLocalStorage(): Promise<void> {
    try {
        const existing = await get(STORAGE_KEY);
        if (existing) return;

        const localStr = localStorage.getItem(STORAGE_KEY);
        if (localStr) {
            await set(STORAGE_KEY, localStr);
            localStorage.removeItem(STORAGE_KEY);
        }
    } catch {
        // IndexedDB not available
    }
}

/**
 * IndexedDB storage adapter for Zustand persist.
 * Supports async getItem/setItem for large state (worldsData).
 * Migration (cosmos bodies, worldsData v2) is handled by the persist migrate config.
 */
export const idbStorage = {
    getItem: async (name: string): Promise<string | null> => {
        try {
            let value = await get(name);
            if (value != null) return String(value);

            // Fallback: migrate from localStorage on first IndexedDB load
            const localStr = localStorage.getItem(name);
            if (localStr) {
                await set(name, localStr);
                localStorage.removeItem(name);
                return localStr;
            }
            return null;
        } catch {
            return null;
        }
    },
    setItem: async (name: string, value: string): Promise<void> => {
        await set(name, value);
    },
    removeItem: async (name: string): Promise<void> => {
        await del(name);
    },
};
