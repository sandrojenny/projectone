import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { migrateWorldsData } from '../utils/worldMigration';

type AppMode = 'INTRO' | 'COSMIC' | 'MANIFEST';

export type ViewType = 'DASHBOARD' | 'COSMOS' | 'WIKI' | 'SETTINGS' | 'WORLDS';

export type WorldViewMode = 'planet' | 'cartographic' | 'isometric';

export type CoreType = 'solid' | 'molten' | 'dual' | 'energy' | 'hollow';
export type CoreVisibility = 'hidden' | 'subtle' | 'cracks' | 'exposed' | 'visible';
export type CorePulse = 'static' | 'slow' | 'rhythmic' | 'chaotic';

export type SurfaceType = 'rocky' | 'lava' | 'ice' | 'ocean' | 'sand' | 'metal' | 'crystal' | 'organic' | 'gaseous';
export type SecondaryLayer = 'none' | 'plates' | 'islands' | 'veins' | 'coral' | 'industrial';
export type SurfacePattern = 'smooth' | 'cratered' | 'fractured' | 'spiral' | 'hexagonal' | 'cellular';
export type DetailIntensity = 'minimal' | 'moderate' | 'dense' | 'extreme';
export type SurfaceAnimation = 'static' | 'lava' | 'plates' | 'storms';

export type AtmoPresence = 'none' | 'thin' | 'moderate' | 'dense' | 'opaque';
export type AtmoLayers = 'single' | 'dual' | 'multi';
export type AtmoMotion = 'static' | 'drift' | 'storms' | 'streams' | 'pulse';
export type AtmoGlow = 'none' | 'rim' | 'aurora' | 'electric';

export type RingPresence = 'none' | 'single' | 'double' | 'multi';
export type RingComplexity = 'thin' | 'wide' | 'fragmented' | 'multiband';
export type RingMaterial = 'ice' | 'rock' | 'dust' | 'metal' | 'energy';
export type RingAnimation = 'static' | 'rotating' | 'collisions' | 'breakup';

export type MagneticField = 'invisible' | 'lines' | 'arcs';
export type OrbitalDebris = 'none' | 'asteroids' | 'satellites' | 'fragments';
export type PlanetaryEvent = 'none' | 'meteors' | 'lightning' | 'volcanoes' | 'flares';

export type LightIntensity = 'soft' | 'balanced' | 'harsh' | 'dramatic';
export type ShadowSoftness = 'sharp' | 'soft' | 'diffused';
export type Reflectivity = 'matte' | 'semigloss' | 'glossy' | 'mirror';
export type SubsurfaceScattering = 'none' | 'subtle' | 'strong';

export type VegetationLevel = 'none' | 'sparse' | 'moderate' | 'lush' | 'bioluminescent';
export type CivilizationLevel = 'none' | 'lights' | 'cities' | 'megastructures' | 'shield';

// Worlds Types – re-exported from shared utility for single source of truth
export type { ModifierType, ModifierDensity, HeightLevel, WorldCell } from '../utils/worldBrush';
export type { WorldData } from '../utils/worldMigration';

// Legacy type kept only for theme colour lookups (grass/sand/rock/snow/water keys)
export type TerrainType = 'grass' | 'sand' | 'rock' | 'snow' | 'water';

export interface VisualSettings {
    // Section 1: Core
    core: {
        type: CoreType;
        visibility: CoreVisibility;
        pulse: CorePulse;
        color?: string;
    };
    // Section 2: Surface
    surface: {
        type: SurfaceType;
        secondaryLayer: SecondaryLayer;
        pattern: SurfacePattern;
        intensity: DetailIntensity;
        animation: SurfaceAnimation;
    };
    // Section 3: Atmosphere
    atmosphere: {
        presence: AtmoPresence;
        layers: AtmoLayers;
        motion: AtmoMotion;
        glow: AtmoGlow;
        color: string;
    };
    // Section 4: Ring System
    rings: {
        presence: RingPresence;
        complexity: RingComplexity;
        material: RingMaterial;
        animation: RingAnimation;
        tilt: number;
    };
    // Section 5: Energy & Phenomena
    energy: {
        magneticField: MagneticField;
        debris: OrbitalDebris;
        event: PlanetaryEvent;
    };
    // Section 6: Lighting & Shader
    lighting: {
        intensity: LightIntensity;
        shadows: ShadowSoftness;
        reflectivity: Reflectivity;
        scattering: SubsurfaceScattering;
    };
    // Section 7: Visual Life & Civilization
    life: {
        vegetation: VegetationLevel;
        civilization: CivilizationLevel;
    };
}

export interface CelestialBody {
    id: string;
    type: 'sun' | 'planet' | 'moon' | 'galaxy';
    name: string;
    position: [number, number, number];
    size: number;
    color: string;
    orbitRadius: number;
    orbitSpeed: number;
    parentId?: string;
    description?: string;
    loreId?: string;
    visualSettings: VisualSettings;
}

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = {
    core: { type: 'solid', visibility: 'visible', pulse: 'static' },
    surface: { type: 'rocky', secondaryLayer: 'none', pattern: 'smooth', intensity: 'moderate', animation: 'static' },
    atmosphere: { presence: 'none', layers: 'single', motion: 'static', glow: 'none', color: '#ffffff' },
    rings: { presence: 'none', complexity: 'thin', material: 'ice', animation: 'static', tilt: 0 },
    energy: { magneticField: 'invisible', debris: 'none', event: 'none' },
    lighting: { intensity: 'balanced', shadows: 'soft', reflectivity: 'semigloss', scattering: 'none' },
    life: { vegetation: 'none', civilization: 'none' }
};

export interface LoreEntry {
    id: string;
    title: string;
    content: string;
    category: 'CELESTIAL' | 'HISTORY' | 'CULTURE' | 'TECHNOLOGY';
    tags: string[];
    lastModified: number;
}

export interface CosmosProject {
    id: string;
    name: string;
    description: string;
    createdAt: number;
    lastModified: number;
    celestialBodies: CelestialBody[];
}

interface AppState {
    mode: AppMode;
    setMode: (mode: AppMode) => void;

    // View Navigation (Manifest Mode)
    activeView: ViewType;
    setActiveView: (view: ViewType) => void;

    // Cosmos Management
    cosmosList: CosmosProject[];
    addCosmos: (cosmos: CosmosProject) => void;
    deleteCosmos: (id: string) => void;

    // Cosmos Canvas Navigation
    selectedCosmosId: string | null;
    setSelectedCosmos: (id: string | null) => void;

    // Celestial Body Management
    addCelestialBody: (cosmosId: string, body: CelestialBody) => void;
    updateCelestialBody: (cosmosId: string, bodyId: string, updates: Partial<CelestialBody>) => void;
    deleteCelestialBody: (cosmosId: string, bodyId: string) => void;

    // Lore Management
    loreEntries: LoreEntry[];
    addLoreEntry: (entry: LoreEntry) => void;
    updateLoreEntry: (id: string, updates: Partial<LoreEntry>) => void;
    deleteLoreEntry: (id: string) => void;

    // Planet Designer
    designingBodyId: string | null;
    setDesigningBody: (id: string | null) => void;
    isDesignerAdvancedMode: boolean;
    setIsDesignerAdvancedMode: (active: boolean) => void;

    // World Designer
    activeWorldPlanetId: string | null;
    setActiveWorldPlanet: (id: string | null) => void;
    worldsData: Record<string, import('../utils/worldMigration').WorldData>;
    updateWorldData: (planetId: string, updates: Partial<import('../utils/worldMigration').WorldData>) => void;
    setWorldCells: (planetId: string, cells: Record<string, import('../utils/worldBrush').WorldCell>) => void;
    clearWorldCells: (planetId: string, keys: string[]) => void;

    // World View Mode
    worldViewMode: WorldViewMode;
    setWorldViewMode: (mode: WorldViewMode) => void;

    // World Navigation
    worldZoom: number;
    setWorldZoom: (zoom: number | ((prev: number) => number)) => void;
    worldPan: { x: number; y: number };
    setWorldPan: (pan: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => void;

    // Transition progress (0 = fully in Cosmic, 1 = fully in Manifest)
    transitionProgress: number;
    setTransitionProgress: (progress: number) => void;
    // Scroll Progress (0 to 1 based on viewport/content height)
    scrollProgress: number;
    setScrollProgress: (progress: number) => void;
}

export const useStore = create<AppState>()(
    persist(
        (set) => ({
            mode: 'COSMIC',
            setMode: (mode) => set({ mode }),

            activeView: 'DASHBOARD',
            setActiveView: (view) => set({ activeView: view }),

            cosmosList: [],
            addCosmos: (cosmos) => set((state) => ({ cosmosList: [...state.cosmosList, cosmos] })),
            deleteCosmos: (id) => set((state) => ({ cosmosList: state.cosmosList.filter((c) => c.id !== id) })),

            selectedCosmosId: null,
            setSelectedCosmos: (id) => set({ selectedCosmosId: id }),

            addCelestialBody: (cosmosId, body) => set((state) => ({
                cosmosList: state.cosmosList.map((cosmos) =>
                    cosmos.id === cosmosId
                        ? {
                            ...cosmos,
                            celestialBodies: [...cosmos.celestialBodies, { ...body, visualSettings: body.visualSettings || DEFAULT_VISUAL_SETTINGS }],
                            lastModified: Date.now()
                        }
                        : cosmos
                )
            })),
            updateCelestialBody: (cosmosId, bodyId, updates) => set((state) => {
                const cosmos = state.cosmosList.find(c => c.id === cosmosId);
                if (!cosmos) return state;

                let updatedBodies = cosmos.celestialBodies.map((body) =>
                    body.id === bodyId ? { ...body, ...updates } : body
                );

                // If size or orbitRadius was updated, ensure no collisions
                if ('size' in updates || 'orbitRadius' in updates) {
                    // 1. Sort by orbit radius
                    updatedBodies.sort((a, b) => a.orbitRadius - b.orbitRadius);

                    // 2. Iterate and push
                    const MIN_GAP = 1.5; // Gap between planet surfaces
                    for (let i = 0; i < updatedBodies.length - 1; i++) {
                        const current = updatedBodies[i];
                        const next = updatedBodies[i + 1];

                        // Current outer edge
                        const currentOuterEdge = current.orbitRadius + current.size;
                        // Next inner edge
                        const nextInnerEdge = next.orbitRadius - next.size;

                        if (nextInnerEdge < currentOuterEdge + MIN_GAP) {
                            // Push next body further out
                            next.orbitRadius = currentOuterEdge + next.size + MIN_GAP;
                        }
                    }
                }

                return {
                    cosmosList: state.cosmosList.map((c) =>
                        c.id === cosmosId
                            ? { ...c, celestialBodies: updatedBodies, lastModified: Date.now() }
                            : c
                    )
                };
            }),
            deleteCelestialBody: (cosmosId, bodyId) => set((state) => ({
                cosmosList: state.cosmosList.map((cosmos) =>
                    cosmos.id === cosmosId
                        ? {
                            ...cosmos,
                            celestialBodies: cosmos.celestialBodies.filter((body) => body.id !== bodyId),
                            lastModified: Date.now()
                        }
                        : cosmos
                )
            })),

            loreEntries: [],
            addLoreEntry: (entry) => set((state) => ({ loreEntries: [...state.loreEntries, entry] })),
            updateLoreEntry: (id, updates) => set((state) => ({
                loreEntries: state.loreEntries.map((entry) =>
                    entry.id === id ? { ...entry, ...updates, lastModified: Date.now() } : entry
                )
            })),
            deleteLoreEntry: (id) => set((state) => ({ loreEntries: state.loreEntries.filter((e) => e.id !== id) })),

            designingBodyId: null,
            setDesigningBody: (id) => set({ designingBodyId: id }),
            isDesignerAdvancedMode: false,
            setIsDesignerAdvancedMode: (active) => set({ isDesignerAdvancedMode: active }),

            transitionProgress: 0,
            setTransitionProgress: (progress) => set({ transitionProgress: progress }),
            scrollProgress: 0,
            setScrollProgress: (progress) => set({ scrollProgress: progress }),

            activeWorldPlanetId: null,
            setActiveWorldPlanet: (id) => set({ activeWorldPlanetId: id }),
            worldsData: {},
            updateWorldData: (planetId, updates) => set((state) => ({
                worldsData: {
                    ...state.worldsData,
                    [planetId]: { ...state.worldsData[planetId], ...updates, planetId }
                }
            })),
            setWorldCells: (planetId, cells) => set((state) => {
                const world = state.worldsData[planetId] || { planetId, cells: {}, gridSize: 20 };
                return {
                    worldsData: {
                        ...state.worldsData,
                        [planetId]: { ...world, cells: { ...world.cells, ...cells } }
                    }
                };
            }),
            clearWorldCells: (planetId, keys) => set((state) => {
                const world = state.worldsData[planetId];
                if (!world) return state;
                const next = { ...world.cells };
                for (const k of keys) delete next[k];
                return {
                    worldsData: {
                        ...state.worldsData,
                        [planetId]: { ...world, cells: next }
                    }
                };
            }),

            worldViewMode: 'planet',
            setWorldViewMode: (mode) => set({ worldViewMode: mode }),

            worldZoom: 1,
            setWorldZoom: (zoom) => set((state) => ({
                worldZoom: typeof zoom === 'function' ? zoom(state.worldZoom) : zoom
            })),
            worldPan: { x: 0, y: 0 },
            setWorldPan: (pan) => set((state) => ({
                worldPan: typeof pan === 'function' ? pan(state.worldPan) : pan
            })),
        }),
        {
            name: 'project-one-storage',
            version: 2,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                mode: state.mode,
                activeView: state.activeView,
                cosmosList: state.cosmosList,
                selectedCosmosId: state.selectedCosmosId,
                loreEntries: state.loreEntries,
                designingBodyId: state.designingBodyId,
                isDesignerAdvancedMode: state.isDesignerAdvancedMode,
                activeWorldPlanetId: state.activeWorldPlanetId,
                worldsData: state.worldsData,
                worldViewMode: state.worldViewMode,
                worldZoom: state.worldZoom,
                worldPan: state.worldPan,
            }),
            migrate: (persisted: unknown, version: number) => {
                const state = persisted as Record<string, unknown>;
                if (version < 2 && state.worldsData) {
                    state.worldsData = migrateWorldsData(state.worldsData as Record<string, never>);
                }
                return state as AppState;
            },
        }
    )
);
