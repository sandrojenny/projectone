import React from 'react';
import { useStore } from '../../store/useStore';
import { WorldSelector } from './WorldSelector';
import { WorldsEditor } from './WorldsEditor';

export const WorldsView: React.FC = () => {
    const activeWorldPlanetId = useStore((state) => state.activeWorldPlanetId);

    if (activeWorldPlanetId) {
        return <WorldsEditor />;
    }

    return <WorldSelector />;
};
