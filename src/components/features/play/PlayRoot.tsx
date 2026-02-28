import { useStore } from '../../../store/useStore';
import { TravelView } from './travel/TravelView';

export const PlayRoot = () => {
    const activePlayView = useStore((s) => s.activePlayView);
    const setMode = useStore((s) => s.setMode);

    return (
        <div className="fixed inset-0 z-40">
            <button
                onClick={() => setMode('MODE_SELECTION')}
                className="absolute top-6 left-6 z-[70] px-4 py-2 rounded-lg border border-white/20 bg-black/35 backdrop-blur-md text-white/85 text-xs uppercase tracking-[0.2em] hover:bg-white/10 transition-all"
            >
                Zurück
            </button>

            {activePlayView === 'TRAVEL' ? (
                <TravelView />
            ) : (
                <div className="fixed inset-0 z-40 bg-cosmic-dark flex items-center justify-center">
                    <p className="text-white/50 text-sm uppercase tracking-[0.3em]">Coming Soon</p>
                </div>
            )}
        </div>
    );
};
