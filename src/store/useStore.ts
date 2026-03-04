import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { migrateWorldsData } from '../utils/worldMigration';
import { idbStorage } from './storage';
import type { WorldCell } from '../utils/worldBrush';
import type { WorldData } from '../utils/worldMigration';

// ---------------------------------------------------------------------------
// 1. Grundkonfiguration – TypeScript-Interfaces (Phase 1 PDF)
// ---------------------------------------------------------------------------

export type AppMode = 'MODE_SELECTION' | 'PLAY' | 'CREATE';

export type ViewType = 'DASHBOARD' | 'COSMOS' | 'WIKI' | 'SETTINGS' | 'WORLDS' | 'MARKETPLACE' | 'SPECIES';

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

export type { ModifierType, ModifierDensity, HeightLevel, WorldCell } from '../utils/worldBrush';
export type { WorldData } from '../utils/worldMigration';

export type TerrainType = 'grass' | 'sand' | 'rock' | 'snow' | 'water';

// ---------------------------------------------------------------------------
// 2. Datenmodelle – Cosmos & Celestial Bodies (PDF 2.A)
// ---------------------------------------------------------------------------

export interface VisualSettings {
    core: {
        type: CoreType;
        visibility: CoreVisibility;
        pulse: CorePulse;
        color?: string;
    };
    surface: {
        type: SurfaceType;
        secondaryLayer: SecondaryLayer;
        pattern: SurfacePattern;
        intensity: DetailIntensity;
        animation: SurfaceAnimation;
    };
    atmosphere: {
        presence: AtmoPresence;
        layers: AtmoLayers;
        motion: AtmoMotion;
        glow: AtmoGlow;
        color: string;
    };
    rings: {
        presence: RingPresence;
        complexity: RingComplexity;
        material: RingMaterial;
        animation: RingAnimation;
        tilt: number;
    };
    energy: {
        magneticField: MagneticField;
        debris: OrbitalDebris;
        event: PlanetaryEvent;
    };
    lighting: {
        intensity: LightIntensity;
        shadows: ShadowSoftness;
        reflectivity: Reflectivity;
        scattering: SubsurfaceScattering;
    };
    life: {
        vegetation: VegetationLevel;
        civilization: CivilizationLevel;
    };
}

export interface CelestialBody {
    id: string;
    name: string;
    type: 'sun' | 'planet' | 'moon' | 'galaxy';
    orbitRadius: number;
    size: number;
    description: string;
    position?: [number, number, number];
    color?: string;
    orbitSpeed?: number;
    /** Position auf der Umlaufbahn in Grad (0° bis 350°) */
    orbitAngle?: number;
    parentId?: string;
    loreId?: string;
    visual: VisualSettings;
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

export interface CosmosProject {
    id: string;
    name: string;
    description: string;
    bodies: CelestialBody[];
    createdAt?: number;
    lastModified?: number;
}

export interface LoreEntry {
    id: string;
    title: string;
    content: string;
    category: 'CELESTIAL' | 'HISTORY' | 'CULTURE' | 'TECHNOLOGY';
    tags: string[];
    lastModified: number;
}

export interface SpeciesBodyDetails {
    head?: string;
    torso?: string;
    legs?: string;
    arms?: string;
}

export interface Species {
    id: string;
    name: string;
    description: string;
    traits: string[];
    origin?: string;
    bodyDetails?: SpeciesBodyDetails;
    /** Zugewiesener Cosmos */
    cosmosId?: string;
    /** Zugewiesener Planet (muss zum cosmosId passen) */
    planetId?: string;
    /** URL des generierten Kartenbildes (Replicate) – Definition der Species */
    cardImageUrl?: string;
    /** Erste Species mit Kartenbild – erscheint in der Card-Übersicht hervorgehoben */
    isFirstCardSpecies?: boolean;
    lastModified: number;
}

/** Geschlecht / Identität einer Figur – Abweichung von der Species-Definition */
export type CharacterGender = 'male' | 'female' | 'other' | 'unknown';

/** Einzelne Figur im Family-Tree – untergeordnet einer Species */
export interface Character {
    id: string;
    speciesId: string;
    name: string;
    description?: string;
    /** Geschlecht – individuelle Abweichung (optional) */
    gender?: CharacterGender;
    traits?: string[];
    origin?: string;
    bodyDetails?: SpeciesBodyDetails;
    cardImageUrl?: string;
    /** Erste Figur mit Kartenbild – erscheint im Family-Tree zuoberst */
    isFirstCardCharacter?: boolean;
    partnerId?: string;
    parent1Id?: string;
    parent2Id?: string;
    lastModified: number;
}

// ---------------------------------------------------------------------------
// Phase 5: Ecosystem – Player & Creator
// ---------------------------------------------------------------------------

export type CreatorTier = 'BASIC' | 'VERIFIED' | 'PREMIUM' | 'PARTNER';

export interface PlayerState {
    position: { col: number; row: number };
    inventory: Record<string, number>;
    discoveredRegions: string[];
    experience: number;
}

export type PlayView = 'TRAVEL' | 'PLANET' | 'BOARD';
export type TravelViewMode = 'PROJECT_ONE' | 'COCKPIT_3D' | 'SHIP_ISO' | 'CHARACTER';
export type TribeFocus = 'expansion' | 'science' | 'trade' | 'military';

export interface ShipStatus {
    fuel: number;
    morale: number;
    integrity: number;
}

export interface TribeState {
    name: string;
    focus: TribeFocus;
}

export type MainCharacterRole = 'captain' | 'scout' | 'engineer' | 'diplomat' | 'scientist';
export type MainCharacterTemperament = 'calm' | 'bold' | 'curious' | 'stoic' | 'chaotic';

export interface MainCharacterState {
    name: string;
    origin: string;
    role: MainCharacterRole;
    temperament: MainCharacterTemperament;
    avatarHue: number;
    bio: string;
}

export interface CreatorProfile {
    tier: CreatorTier;
    publishedWorlds: string[];
    subscriptionActive: boolean;
}

export interface PublishedWorld {
    id: string;
    worldId: string;
    planetId: string;
    cosmosId: string;
    title: string;
    description: string;
    creatorId: string;
    creatorTier: CreatorTier;
    thumbnailDataUrl?: string;
    price: number;
    revenueShare: { creator: number; platform: number; tax: number };
    publishedAt: number;
    version: number;
}

export const REVENUE_SHARE = { creator: 70, platform: 20, tax: 10 } as const;

// ---------------------------------------------------------------------------
// 3. Store-Struktur – State & Actions (PDF 3)
// ---------------------------------------------------------------------------

interface AppState {
    mode: AppMode;
    setMode: (mode: AppMode) => void;

    activeView: ViewType;
    setActiveView: (view: ViewType) => void;

    cosmosList: CosmosProject[];
    addCosmos: (project: CosmosProject) => void;
    updateCosmos: (id: string, updates: Partial<CosmosProject>) => void;
    deleteCosmos: (id: string) => void;

    selectedCosmosId: string | null;
    setSelectedCosmos: (id: string | null) => void;

    addCelestialBody: (cosmosId: string, body: CelestialBody) => void;
    updateCelestialBody: (cosmosId: string, bodyId: string, updates: Partial<CelestialBody>) => void;
    deleteCelestialBody: (cosmosId: string, bodyId: string) => void;

    loreEntries: LoreEntry[];
    addLoreEntry: (entry: LoreEntry) => void;
    updateLoreEntry: (id: string, updates: Partial<LoreEntry>) => void;
    deleteLoreEntry: (id: string) => void;

    speciesList: Species[];
    addSpecies: (species: Species) => void;
    updateSpecies: (id: string, updates: Partial<Species>) => void;
    deleteSpecies: (id: string) => void;

    characterList: Character[];
    addCharacter: (character: Character) => void;
    updateCharacter: (id: string, updates: Partial<Character>) => void;
    deleteCharacter: (id: string) => void;

    familyNames: Record<string, string>;
    setFamilyName: (familyId: string, name: string) => void;
    familyCrests: Record<string, string>;
    setFamilyCrest: (familyId: string, imageUrl: string) => void;

    editingSpeciesId: string | null;
    setEditingSpecies: (id: string | null) => void;
    editingCharacterId: string | null;
    setEditingCharacter: (id: string | null) => void;

    designingBodyId: string | null;
    setDesigningBody: (id: string | null) => void;
    isDesignerAdvancedMode: boolean;
    setIsDesignerAdvancedMode: (active: boolean) => void;

    activeWorldPlanetId: string | null;
    setActiveWorldPlanet: (id: string | null) => void;
    worldsData: Record<string, WorldData>;
    updateWorldData: (planetId: string, updates: Partial<WorldData>) => void;
    updateWorldCell: (planetId: string, coord: string, cell: WorldCell) => void;
    setWorldCells: (planetId: string, cells: Record<string, WorldCell>) => void;
    clearWorldCells: (planetId: string, keys: string[]) => void;

    worldViewMode: WorldViewMode;
    setWorldViewMode: (mode: WorldViewMode) => void;

    worldZoom: number;
    setWorldZoom: (zoom: number | ((prev: number) => number)) => void;
    worldPan: { x: number; y: number };
    setWorldPan: (pan: { x: number; y: number } | ((prev: { x: number; y: number }) => { x: number; y: number })) => void;

    playerState: PlayerState;
    setPlayerPosition: (worldId: string, pos: { col: number; row: number }) => void;
    addToInventory: (itemId: string, count: number) => void;
    discoverRegion: (regionId: string) => void;
    addExperience: (amount: number) => void;

    activePlayView: PlayView;
    setActivePlayView: (view: PlayView) => void;
    travelViewMode: TravelViewMode;
    setTravelViewMode: (mode: TravelViewMode) => void;
    currentSectorId?: string;
    setCurrentSector: (id?: string) => void;
    selectedPlanetId?: string;
    setSelectedPlanet: (id?: string) => void;
    shipStatus: ShipStatus;
    updateShipStatus: (partial: Partial<ShipStatus>) => void;
    tribe: TribeState;
    setTribeName: (name: string) => void;
    setTribeFocus: (focus: TribeFocus) => void;
    mainCharacter: MainCharacterState;
    setMainCharacter: (partial: Partial<MainCharacterState>) => void;

    userProfile: CreatorProfile;
    setCreatorTier: (tier: CreatorTier) => void;
    setSubscriptionActive: (active: boolean) => void;
    addPublishedWorld: (worldId: string) => void;

    marketplaceList: PublishedWorld[];
    addToMarketplace: (world: PublishedWorld) => void;
    removeFromMarketplace: (id: string) => void;

    isPlayMode: boolean;
    setIsPlayMode: (active: boolean) => void;

    transitionProgress: number;
    setTransitionProgress: (progress: number) => void;
    scrollProgress: number;
    setScrollProgress: (progress: number) => void;
}

// ---------------------------------------------------------------------------
// 4. Persist-Middleware – partialize, version, migrate (PDF 4 & 5)
// ---------------------------------------------------------------------------

function migrateCosmosBodiesAndVisual(state: Record<string, unknown>): void {
    const list = state.cosmosList as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(list)) return;

    for (const cosmos of list) {
        const celestialBodies = cosmos.celestialBodies as Array<Record<string, unknown>> | undefined;
        const bodies = celestialBodies ?? (cosmos.bodies as Array<Record<string, unknown>> | undefined);
        if (bodies) {
            cosmos.bodies = bodies.map((b) => ({
                ...b,
                visual: b.visual ?? b.visualSettings ?? DEFAULT_VISUAL_SETTINGS,
                description: b.description ?? '',
            }));
            delete cosmos.celestialBodies;
        }
        const bodyList = cosmos.bodies as Array<Record<string, unknown>> | undefined;
        if (bodyList) {
            for (const body of bodyList) {
                if (body.visualSettings && !body.visual) {
                    body.visual = body.visualSettings;
                    delete body.visualSettings;
                }
            }
        }
    }
}

function migrateSpeciesToCharacters(state: Record<string, unknown>): void {
    const speciesList = state.speciesList as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(speciesList)) return;

    const referencedIds = new Set<string>();
    for (const s of speciesList) {
        for (const key of ['partnerId', 'parent1Id', 'parent2Id'] as const) {
            const id = s[key] as string | undefined;
            if (id) referencedIds.add(id);
        }
    }

    const characterList: Array<Record<string, unknown>> = [];
    for (const s of speciesList) {
        const hasTreeData = s.partnerId || s.parent1Id || s.parent2Id || referencedIds.has(s.id as string);
        if (hasTreeData) {
            characterList.push({
                id: s.id,
                speciesId: s.id,
                name: s.name ?? 'Unbenannt',
                description: s.description,
                traits: s.traits ?? [],
                origin: s.origin,
                bodyDetails: s.bodyDetails,
                cardImageUrl: s.cardImageUrl,
                isFirstCardCharacter: s.isFirstCardSpecies,
                partnerId: s.partnerId,
                parent1Id: s.parent1Id,
                parent2Id: s.parent2Id,
                lastModified: s.lastModified ?? Date.now(),
            });
        }
        delete s.partnerId;
        delete s.parent1Id;
        delete s.parent2Id;
    }
    state.characterList = characterList;
}

export const useStore = create<AppState>()(
    persist(
        (set) => ({
            mode: 'MODE_SELECTION',
            setMode: (mode) => set({ mode }),

            activeView: 'DASHBOARD',
            setActiveView: (view) => set({ activeView: view }),

            cosmosList: [],
            addCosmos: (project) => set((state) => ({
                cosmosList: [...state.cosmosList, {
                    ...project,
                    bodies: project.bodies ?? [],
                    createdAt: project.createdAt ?? Date.now(),
                    lastModified: project.lastModified ?? Date.now(),
                }],
            })),
            updateCosmos: (id, updates) => set((state) => ({
                cosmosList: state.cosmosList.map((c) =>
                    c.id === id ? { ...c, ...updates, lastModified: Date.now() } : c
                ),
            })),
            deleteCosmos: (id) => set((state) => {
                const updatedSpecies = (state.speciesList ?? []).map((s) =>
                    s.cosmosId === id ? { ...s, cosmosId: undefined, planetId: undefined } : s
                );
                return {
                    cosmosList: state.cosmosList.filter((c) => c.id !== id),
                    speciesList: updatedSpecies,
                };
            }),

            selectedCosmosId: null,
            setSelectedCosmos: (id) => set({ selectedCosmosId: id }),

            addCelestialBody: (cosmosId, body) => set((state) => ({
                cosmosList: state.cosmosList.map((cosmos) =>
                    cosmos.id === cosmosId
                        ? {
                            ...cosmos,
                            bodies: [...cosmos.bodies, { ...body, visual: body.visual || DEFAULT_VISUAL_SETTINGS }],
                            lastModified: Date.now(),
                        }
                        : cosmos
                ),
            })),
            updateCelestialBody: (cosmosId, bodyId, updates) => set((state) => {
                const cosmos = state.cosmosList.find((c) => c.id === cosmosId);
                if (!cosmos) return state;

                let updatedBodies = cosmos.bodies.map((b) =>
                    b.id === bodyId ? { ...b, ...updates, visual: updates.visual ?? b.visual } : b
                );

                if ('size' in updates || 'orbitRadius' in updates) {
                    updatedBodies.sort((a, b) => a.orbitRadius - b.orbitRadius);
                    const MIN_GAP = 1.5;
                    for (let i = 0; i < updatedBodies.length - 1; i++) {
                        const current = updatedBodies[i];
                        const next = updatedBodies[i + 1];
                        const currentOuterEdge = current.orbitRadius + current.size;
                        const nextInnerEdge = next.orbitRadius - next.size;
                        if (nextInnerEdge < currentOuterEdge + MIN_GAP) {
                            next.orbitRadius = currentOuterEdge + next.size + MIN_GAP;
                        }
                    }
                }

                return {
                    cosmosList: state.cosmosList.map((c) =>
                        c.id === cosmosId
                            ? { ...c, bodies: updatedBodies, lastModified: Date.now() }
                            : c
                    ),
                };
            }),
            deleteCelestialBody: (cosmosId, bodyId) => set((state) => {
                const updatedSpecies = (state.speciesList ?? []).map((s) =>
                    s.planetId === bodyId ? { ...s, planetId: undefined } : s
                );
                return {
                    cosmosList: state.cosmosList.map((cosmos) =>
                        cosmos.id === cosmosId
                            ? {
                                ...cosmos,
                                bodies: cosmos.bodies.filter((b) => b.id !== bodyId),
                                lastModified: Date.now(),
                            }
                            : cosmos
                    ),
                    speciesList: updatedSpecies,
                };
            }),

            loreEntries: [],
            addLoreEntry: (entry) => set((state) => ({ loreEntries: [...state.loreEntries, entry] })),
            updateLoreEntry: (id, updates) => set((state) => ({
                loreEntries: state.loreEntries.map((entry) =>
                    entry.id === id ? { ...entry, ...updates, lastModified: Date.now() } : entry
                ),
            })),
            deleteLoreEntry: (id) => set((state) => ({ loreEntries: state.loreEntries.filter((e) => e.id !== id) })),

            speciesList: [],
            addSpecies: (species) => set((state) => ({ speciesList: [...state.speciesList, species] })),
            updateSpecies: (id, updates) => set((state) => ({
                speciesList: state.speciesList.map((s) =>
                    s.id === id ? { ...s, ...updates, lastModified: Date.now() } : s
                ),
            })),
            deleteSpecies: (id) => set((state) => ({
                speciesList: state.speciesList.filter((s) => s.id !== id),
                characterList: (state.characterList ?? []).filter((c) => c.speciesId !== id),
            })),

            characterList: [],
            addCharacter: (character) => set((state) => ({ characterList: [...(state.characterList ?? []), character] })),
            updateCharacter: (id, updates) => set((state) => ({
                characterList: (state.characterList ?? []).map((c) =>
                    c.id === id ? { ...c, ...updates, lastModified: Date.now() } : c
                ),
            })),
            deleteCharacter: (id) => set((state) => {
                const list = state.characterList ?? [];
                const filtered = list.filter((c) => c.id !== id);
                const updated = filtered.map((c) => {
                    const updates: Partial<Character> = {};
                    if (c.partnerId === id) updates.partnerId = undefined;
                    if (c.parent1Id === id) updates.parent1Id = undefined;
                    if (c.parent2Id === id) updates.parent2Id = undefined;
                    return Object.keys(updates).length ? { ...c, ...updates } : c;
                });
                return {
                    characterList: updated,
                    editingCharacterId: state.editingCharacterId === id ? null : state.editingCharacterId,
                };
            }),

            familyNames: {},
            setFamilyName: (familyId, name) => set((state) => ({
                familyNames: { ...(state.familyNames ?? {}), [familyId]: name.trim() || '' },
            })),
            familyCrests: {},
            setFamilyCrest: (familyId, imageUrl) => set((state) => ({
                familyCrests: { ...(state.familyCrests ?? {}), [familyId]: imageUrl || '' },
            })),

            editingSpeciesId: null,
            setEditingSpecies: (id) => set({ editingSpeciesId: id }),
            editingCharacterId: null,
            setEditingCharacter: (id) => set({ editingCharacterId: id }),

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
                    [planetId]: { ...state.worldsData[planetId], ...updates, planetId },
                },
            })),
            updateWorldCell: (planetId, coord, cell) => set((state) => {
                const world = state.worldsData[planetId] || { planetId, cells: {}, gridSize: 20 };
                const cells = { ...world.cells, [coord]: cell };
                return {
                    worldsData: {
                        ...state.worldsData,
                        [planetId]: { ...world, cells },
                    },
                };
            }),
            setWorldCells: (planetId, cells) => set((state) => {
                const world = state.worldsData[planetId] || { planetId, cells: {}, gridSize: 20 };
                return {
                    worldsData: {
                        ...state.worldsData,
                        [planetId]: { ...world, cells: { ...world.cells, ...cells } },
                    },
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
                        [planetId]: { ...world, cells: next },
                    },
                };
            }),

            worldViewMode: 'planet',
            setWorldViewMode: (mode) => set({ worldViewMode: mode }),

            worldZoom: 1,
            setWorldZoom: (zoom) => set((state) => ({
                worldZoom: typeof zoom === 'function' ? zoom(state.worldZoom) : zoom,
            })),
            worldPan: { x: 0, y: 0 },
            setWorldPan: (pan) => set((state) => ({
                worldPan: typeof pan === 'function' ? pan(state.worldPan) : pan,
            })),

            playerState: {
                position: { col: 0, row: 0 },
                inventory: {},
                discoveredRegions: [],
                experience: 0,
            },
            setPlayerPosition: (_worldId, pos) => set((state) => ({
                playerState: { ...state.playerState, position: pos },
            })),
            addToInventory: (itemId, count) => set((state) => ({
                playerState: {
                    ...state.playerState,
                    inventory: {
                        ...state.playerState.inventory,
                        [itemId]: (state.playerState.inventory[itemId] ?? 0) + count,
                    },
                },
            })),
            discoverRegion: (regionId) => set((state) => {
                if (state.playerState.discoveredRegions.includes(regionId)) return state;
                return {
                    playerState: {
                        ...state.playerState,
                        discoveredRegions: [...state.playerState.discoveredRegions, regionId],
                    },
                };
            }),
            addExperience: (amount) => set((state) => ({
                playerState: {
                    ...state.playerState,
                    experience: state.playerState.experience + amount,
                },
            })),

            activePlayView: 'TRAVEL',
            setActivePlayView: (view) => set({ activePlayView: view }),
            travelViewMode: 'COCKPIT_3D',
            setTravelViewMode: (mode) => set({ travelViewMode: mode }),
            currentSectorId: undefined,
            setCurrentSector: (id) => set({ currentSectorId: id }),
            selectedPlanetId: undefined,
            setSelectedPlanet: (id) => set({ selectedPlanetId: id }),
            shipStatus: {
                fuel: 78,
                morale: 64,
                integrity: 92,
            },
            updateShipStatus: (partial) => set((state) => ({
                shipStatus: { ...state.shipStatus, ...partial },
            })),
            tribe: {
                name: 'Unnamed Tribe',
                focus: 'science',
            },
            setTribeName: (name) => set((state) => ({
                tribe: { ...state.tribe, name },
            })),
            setTribeFocus: (focus) => set((state) => ({
                tribe: { ...state.tribe, focus },
            })),
            mainCharacter: {
                name: 'Nova',
                origin: 'Outer Rim Colony',
                role: 'captain',
                temperament: 'curious',
                avatarHue: 200,
                bio: 'Explorer of unknown sectors and keeper of the navigation codex.',
            },
            setMainCharacter: (partial) => set((state) => ({
                mainCharacter: { ...state.mainCharacter, ...partial },
            })),

            userProfile: {
                tier: 'BASIC',
                publishedWorlds: [],
                subscriptionActive: false,
            },
            setCreatorTier: (tier) => set((state) => ({
                userProfile: { ...state.userProfile, tier },
            })),
            setSubscriptionActive: (active) => set((state) => ({
                userProfile: { ...state.userProfile, subscriptionActive: active },
            })),
            addPublishedWorld: (worldId) => set((state) => {
                if (state.userProfile.publishedWorlds.includes(worldId)) return state;
                return {
                    userProfile: {
                        ...state.userProfile,
                        publishedWorlds: [...state.userProfile.publishedWorlds, worldId],
                    },
                };
            }),

            marketplaceList: [],
            addToMarketplace: (world) => set((state) => ({
                marketplaceList: state.marketplaceList.some((w) => w.id === world.id)
                    ? state.marketplaceList
                    : [...state.marketplaceList, world],
            })),
            removeFromMarketplace: (id) => set((state) => ({
                marketplaceList: state.marketplaceList.filter((w) => w.id !== id),
            })),

            isPlayMode: false,
            setIsPlayMode: (active) => set({ isPlayMode: active }),
        }),
        {
            name: 'project-one-storage',
            version: 4,
            storage: createJSONStorage(() => idbStorage),
            partialize: (state) => ({
                mode: state.mode,
                activeView: state.activeView,
                cosmosList: state.cosmosList,
                selectedCosmosId: state.selectedCosmosId,
                loreEntries: state.loreEntries,
                speciesList: state.speciesList,
                characterList: state.characterList,
                familyNames: state.familyNames ?? {},
                familyCrests: state.familyCrests ?? {},
                designingBodyId: state.designingBodyId,
                isDesignerAdvancedMode: state.isDesignerAdvancedMode,
                activeWorldPlanetId: state.activeWorldPlanetId,
                worldsData: state.worldsData,
                worldViewMode: state.worldViewMode,
                worldZoom: state.worldZoom,
                worldPan: state.worldPan,
                playerState: state.playerState,
                activePlayView: state.activePlayView,
                travelViewMode: state.travelViewMode,
                currentSectorId: state.currentSectorId,
                selectedPlanetId: state.selectedPlanetId,
                shipStatus: state.shipStatus,
                tribe: state.tribe,
                mainCharacter: state.mainCharacter,
                userProfile: state.userProfile,
                marketplaceList: state.marketplaceList,
            }),
            migrate: (persisted: unknown, version: number) => {
                const state = persisted as Record<string, unknown>;
                if (version < 2 && state.worldsData) {
                    state.worldsData = migrateWorldsData(state.worldsData as Record<string, never>);
                }
                migrateCosmosBodiesAndVisual(state);
                if (version < 3 && state.speciesList) {
                    migrateSpeciesToCharacters(state);
                }
                if (version < 4) {
                    state.mode = 'MODE_SELECTION';
                }
                if (!state.playerState) {
                    state.playerState = {
                        position: { col: 0, row: 0 },
                        inventory: {},
                        discoveredRegions: [],
                        experience: 0,
                    };
                }
                if (!state.userProfile) {
                    state.userProfile = { tier: 'BASIC', publishedWorlds: [], subscriptionActive: false };
                }
                if (!state.marketplaceList) state.marketplaceList = [];
                if (!state.speciesList) state.speciesList = [];
                if (!state.characterList) state.characterList = [];
                if (!state.familyNames) state.familyNames = {};
                if (!state.familyCrests) state.familyCrests = {};
                if (!state.activePlayView) state.activePlayView = 'TRAVEL';
                if (!state.travelViewMode) state.travelViewMode = 'COCKPIT_3D';
                if (!state.shipStatus) state.shipStatus = { fuel: 78, morale: 64, integrity: 92 };
                if (!state.tribe) state.tribe = { name: 'Unnamed Tribe', focus: 'science' };
                if (!state.mainCharacter) {
                    state.mainCharacter = {
                        name: 'Nova',
                        origin: 'Outer Rim Colony',
                        role: 'captain',
                        temperament: 'curious',
                        avatarHue: 200,
                        bio: 'Explorer of unknown sectors and keeper of the navigation codex.',
                    };
                }
                return state as unknown as AppState;
            },
        }
    )
);
