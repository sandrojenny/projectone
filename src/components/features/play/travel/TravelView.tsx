import { useStore } from '../../../../store/useStore';
import { useMemo, useState } from 'react';
import { TravelToggle } from './TravelToggle';
import { Cockpit3D } from './Cockpit3D';
import { ShipIsoView } from './ShipIsoView';
import { TravelLayerNavigator, type NavigatorOption } from './TravelLayerNavigator';

export interface DriveRequest {
    nonce: number;
    cosmosId: string | null;
    planetId?: string;
    placeId?: string;
}

export const TravelView = () => {
    const cosmosList = useStore((s) => s.cosmosList);
    const selectedCosmosId = useStore((s) => s.selectedCosmosId);
    const setSelectedCosmos = useStore((s) => s.setSelectedCosmos);
    const selectedPlanetId = useStore((s) => s.selectedPlanetId);
    const setSelectedPlanet = useStore((s) => s.setSelectedPlanet);
    const currentSectorId = useStore((s) => s.currentSectorId);
    const setCurrentSector = useStore((s) => s.setCurrentSector);
    const travelViewMode = useStore((s) => s.travelViewMode);
    const setTravelViewMode = useStore((s) => s.setTravelViewMode);
    const [driveRequest, setDriveRequest] = useState<DriveRequest | null>(null);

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

    const placeOptions: NavigatorOption[] = useMemo(
        () => [
            { id: 'sector-alpha', label: 'Sector Alpha' },
            { id: 'sector-beta', label: 'Sector Beta' },
            { id: 'sector-gamma', label: 'Sector Gamma' },
        ],
        [],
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

    const handleDrive = () => {
        const nextPlace = currentSectorId ?? placeOptions[0]?.id;
        if (nextPlace) setCurrentSector(nextPlace);
        setDriveRequest({
            nonce: Date.now(),
            cosmosId: selectedCosmosId,
            planetId: selectedPlanetId,
            placeId: nextPlace,
        });
        setTravelViewMode('COCKPIT_3D');
    };

    return (
        <div className="fixed inset-0 z-40">
            <TravelToggle value={travelViewMode} onChange={setTravelViewMode} />
            <TravelLayerNavigator
                cosmosOptions={cosmosOptions}
                selectedCosmosId={selectedCosmosId}
                onSelectCosmos={handleSelectCosmos}
                planetOptions={planetOptions}
                selectedPlanetId={selectedPlanetId}
                onSelectPlanet={setSelectedPlanet}
                placeOptions={placeOptions}
                selectedPlaceId={currentSectorId}
                onSelectPlace={setCurrentSector}
                onDrive={handleDrive}
            />

            {travelViewMode === 'COCKPIT_3D' ? <Cockpit3D driveRequest={driveRequest} /> : <ShipIsoView />}
        </div>
    );
};
