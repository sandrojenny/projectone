import { useStore } from '../../../../store/useStore';
import { useMemo, useState } from 'react';
import { TravelToggle } from './TravelToggle';
import { Cockpit3D } from './Cockpit3D';
import { ShipIsoView } from './ShipIsoView';
import { ProjectOneView, type ProjectOnePlaceSlide } from './ProjectOneView';
import { CharacterView } from './CharacterView';
import { TravelLayerNavigator, type NavigatorOption } from './TravelLayerNavigator';

export interface DriveRequest {
    nonce: number;
    cosmosId: string | null;
    planetId?: string;
    placeId?: string;
}

interface PlaceLink {
    id: string;
    label: string;
    cosmosId?: string;
    cosmosName?: string;
    planetId?: string;
    planetName?: string;
}

type PlaceBiomeTone =
    | 'oceanic'
    | 'forest'
    | 'mountain'
    | 'wetland'
    | 'desert'
    | 'volcanic'
    | 'ice'
    | 'metallic'
    | 'void'
    | 'temperate';

const TEST_PLACE_NAMES = [
    'Astra Prime Hub',
    'Helion Gate',
    'Nox Frontier',
    'Verdant Reach',
    'Obsidian Port',
    'Ion Drift Colony',
    'Aurora Bastion',
    'Echo Delta Station',
];

function fallbackToneFromSurface(surfaceType?: string): PlaceBiomeTone {
    switch (surfaceType) {
        case 'lava':
            return 'volcanic';
        case 'ice':
            return 'ice';
        case 'ocean':
            return 'oceanic';
        case 'sand':
            return 'desert';
        case 'metal':
        case 'crystal':
            return 'metallic';
        case 'gaseous':
            return 'void';
        case 'organic':
            return 'forest';
        case 'rocky':
            return 'mountain';
        default:
            return 'temperate';
    }
}

export const TravelView = () => {
    const cosmosList = useStore((s) => s.cosmosList);
    const worldsData = useStore((s) => s.worldsData);
    const selectedCosmosId = useStore((s) => s.selectedCosmosId);
    const setSelectedCosmos = useStore((s) => s.setSelectedCosmos);
    const selectedPlanetId = useStore((s) => s.selectedPlanetId);
    const setSelectedPlanet = useStore((s) => s.setSelectedPlanet);
    const currentSectorId = useStore((s) => s.currentSectorId);
    const setCurrentSector = useStore((s) => s.setCurrentSector);
    const travelViewMode = useStore((s) => s.travelViewMode);
    const setTravelViewMode = useStore((s) => s.setTravelViewMode);
    const [driveRequest, setDriveRequest] = useState<DriveRequest | null>(null);
    const [projectOneExiting, setProjectOneExiting] = useState(false);
    const [cockpitEnterNonce, setCockpitEnterNonce] = useState(0);
    const [profileEnterNonce, setProfileEnterNonce] = useState(0);
    const [profileTransitioning, setProfileTransitioning] = useState(false);

    const cosmosOptions = useMemo<NavigatorOption[]>(
        () => cosmosList.map((cosmos) => ({ id: cosmos.id, label: cosmos.name || 'Unnamed Cosmos' })),
        [cosmosList],
    );

    const planetOptions = useMemo<NavigatorOption[]>(() => {
        if (selectedCosmosId) {
            const cosmos = cosmosList.find((entry) => entry.id === selectedCosmosId);
            return (cosmos?.bodies ?? [])
                .filter((body) => body.type === 'planet')
                .map((body) => ({ id: body.id, label: body.name || 'Unnamed Planet' }));
        }

        return cosmosList.flatMap((cosmos) =>
            cosmos.bodies
                .filter((body) => body.type === 'planet')
                .map((body) => ({
                    id: body.id,
                    label: `${body.name || 'Unnamed Planet'} (${cosmos.name || 'Unnamed Cosmos'})`,
                })),
        );
    }, [cosmosList, selectedCosmosId]);

    const placeLinks = useMemo<PlaceLink[]>(() => {
        const planetPairs = cosmosList.flatMap((cosmos) =>
            cosmos.bodies
                .filter((body) => body.type === 'planet')
                .map((body) => ({
                    cosmosId: cosmos.id,
                    cosmosName: cosmos.name || 'Unnamed Cosmos',
                    planetId: body.id,
                    planetName: body.name || 'Unnamed Planet',
                })),
        );

        const demoPlaces: PlaceLink[] = TEST_PLACE_NAMES.map((name, index) => {
            const pair = planetPairs.length > 0 ? planetPairs[index % planetPairs.length] : undefined;
            return {
                id: `test-place-${index + 1}`,
                label: name,
                cosmosId: pair?.cosmosId,
                cosmosName: pair?.cosmosName,
                planetId: pair?.planetId,
                planetName: pair?.planetName,
            };
        });

        const worldBackedPlaces: PlaceLink[] = [];

        for (const cosmos of cosmosList) {
            for (const body of cosmos.bodies) {
                if (body.type !== 'planet') continue;
                if (!worldsData[body.id]) continue;

                worldBackedPlaces.push({
                    id: `place-${body.id}`,
                    label: body.name || 'Unnamed Place',
                    cosmosId: cosmos.id,
                    cosmosName: cosmos.name || 'Unnamed Cosmos',
                    planetId: body.id,
                    planetName: body.name || 'Unnamed Planet',
                });
            }
        }

        if (worldBackedPlaces.length > 0) return [...worldBackedPlaces, ...demoPlaces];

        return [
            ...demoPlaces,
            { id: 'sector-alpha', label: 'Sector Alpha' },
            { id: 'sector-beta', label: 'Sector Beta' },
            { id: 'sector-gamma', label: 'Sector Gamma' },
        ];
    }, [cosmosList, worldsData]);

    const placeOptions: NavigatorOption[] = useMemo(
        () => placeLinks.map((place) => ({ id: place.id, label: place.label })),
        [placeLinks],
    );

    const placeSlides = useMemo<ProjectOnePlaceSlide[]>(
        () => {
            const planetById = new Map(
                cosmosList.flatMap((cosmos) =>
                    cosmos.bodies
                        .filter((body) => body.type === 'planet')
                        .map((body) => [body.id, body] as const),
                ),
            );

            const biomeToneByPlanetId = new Map<string, PlaceBiomeTone>();
            for (const [planetId, world] of Object.entries(worldsData)) {
                const cells = Object.values(world.cells ?? {});
                if (cells.length === 0) {
                    const planet = planetById.get(planetId);
                    biomeToneByPlanetId.set(planetId, fallbackToneFromSurface(planet?.visual?.surface?.type));
                    continue;
                }

                const counts: Record<string, number> = {
                    water: 0,
                    mountain: 0,
                    forest: 0,
                    wetland: 0,
                    lake: 0,
                };

                for (const cell of cells) {
                    if (cell.terrain === 'water') counts.water += 1;
                    const mod = cell.modifier?.type;
                    if (mod === 'mountain') counts.mountain += 1;
                    if (mod === 'forest') counts.forest += 1;
                    if (mod === 'wetland') counts.wetland += 1;
                    if (mod === 'lake') counts.lake += 1;
                }

                const waterRatio = counts.water / cells.length;
                let tone: PlaceBiomeTone;
                if (waterRatio > 0.45) {
                    tone = 'oceanic';
                } else if (counts.mountain >= counts.forest && counts.mountain >= counts.wetland && counts.mountain > 0) {
                    tone = 'mountain';
                } else if (counts.forest >= counts.wetland && counts.forest > 0) {
                    tone = 'forest';
                } else if (counts.wetland + counts.lake > 0) {
                    tone = 'wetland';
                } else {
                    const planet = planetById.get(planetId);
                    tone = fallbackToneFromSurface(planet?.visual?.surface?.type);
                }

                biomeToneByPlanetId.set(planetId, tone);
            }

            return placeLinks.map((place) => {
                const planet = place.planetId ? planetById.get(place.planetId) : undefined;
                const tone = place.planetId
                    ? (biomeToneByPlanetId.get(place.planetId) ?? fallbackToneFromSurface(planet?.visual?.surface?.type))
                    : 'temperate';

                return {
                    id: place.id,
                    title: place.label,
                    cosmosLabel: place.cosmosName,
                    planetLabel: place.planetName,
                    tone,
                };
            });
        },
        [placeLinks, cosmosList, worldsData],
    );

    const handleSelectCosmos = (id: string | null) => {
        setSelectedCosmos(id);
        if (!id) {
            setSelectedPlanet(undefined);
            return;
        }

        const cosmos = cosmosList.find((entry) => entry.id === id);
        if (!cosmos) {
            setSelectedPlanet(undefined);
            return;
        }

        const validPlanetIds = new Set(cosmos.bodies.filter((body) => body.type === 'planet').map((body) => body.id));
        if (selectedPlanetId && !validPlanetIds.has(selectedPlanetId)) {
            setSelectedPlanet(undefined);
        }
    };

    const handleExplore = () => {
        const nextPlace = currentSectorId ?? placeOptions[0]?.id;
        if (nextPlace) setCurrentSector(nextPlace);
        setDriveRequest({
            nonce: Date.now(),
            cosmosId: selectedCosmosId,
            planetId: selectedPlanetId,
            placeId: nextPlace,
        });
        setTravelViewMode('COCKPIT_3D');
        setCockpitEnterNonce(Date.now());
    };

    const handleSelectPlace = (id?: string) => {
        setCurrentSector(id);
        if (!id) return;
        const place = placeLinks.find((entry) => entry.id === id);
        if (!place) return;

        if (place.cosmosId) setSelectedCosmos(place.cosmosId);
        if (place.planetId) setSelectedPlanet(place.planetId);
    };

    const handleChangeTravelViewMode = (nextMode: typeof travelViewMode) => {
        if (nextMode === 'CHARACTER' && travelViewMode !== 'CHARACTER') {
            setProfileTransitioning(true);
            window.setTimeout(() => {
                setTravelViewMode('CHARACTER');
                setProfileEnterNonce(Date.now());
                setProfileTransitioning(false);
            }, 420);
            return;
        }
        if (travelViewMode === 'PROJECT_ONE' && nextMode === 'COCKPIT_3D') {
            setProjectOneExiting(true);
            window.setTimeout(() => {
                setTravelViewMode(nextMode);
                setCockpitEnterNonce(Date.now());
                setProjectOneExiting(false);
            }, 520);
            return;
        }
        setTravelViewMode(nextMode);
        if (nextMode === 'COCKPIT_3D') setCockpitEnterNonce(Date.now());
    };

    return (
        <div className="fixed inset-0 z-40">
            <TravelToggle value={travelViewMode} onChange={handleChangeTravelViewMode} />
            {(travelViewMode === 'PROJECT_ONE' || travelViewMode === 'COCKPIT_3D') && (
                <TravelLayerNavigator
                    cosmosOptions={cosmosOptions}
                    selectedCosmosId={selectedCosmosId}
                    onSelectCosmos={handleSelectCosmos}
                    planetOptions={planetOptions}
                    selectedPlanetId={selectedPlanetId}
                    onSelectPlanet={setSelectedPlanet}
                    placeOptions={placeOptions}
                    selectedPlaceId={currentSectorId}
                    onSelectPlace={handleSelectPlace}
                    onExplore={handleExplore}
                />
            )}

            {travelViewMode === 'PROJECT_ONE' ? (
                <ProjectOneView
                    places={placeSlides}
                    selectedPlaceId={currentSectorId}
                    onSelectPlace={handleSelectPlace}
                    isExiting={projectOneExiting}
                />
            ) : travelViewMode === 'COCKPIT_3D' ? (
                <Cockpit3D driveRequest={driveRequest} entranceNonce={cockpitEnterNonce} />
            ) : travelViewMode === 'CHARACTER' ? (
                <CharacterView entranceNonce={profileEnterNonce} />
            ) : (
                <ShipIsoView />
            )}

            <div
                className={`absolute inset-0 z-[45] pointer-events-none bg-black transition-opacity duration-400 ${
                    profileTransitioning ? 'opacity-40' : 'opacity-0'
                }`}
            />
        </div>
    );
};
