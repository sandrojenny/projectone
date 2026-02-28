import { useStore } from '../../store/useStore';

/**
 * Legacy component kept for compatibility.
 * New entry flow is handled by ModeSelectionView in App.tsx.
 */
export const IntroOverlay = () => {
    const mode = useStore((state) => state.mode);
    if (mode !== 'MODE_SELECTION') return null;
    return null;
};
