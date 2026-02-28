import { AmbientScene } from './components/canvas/AmbientScene';
import { CanvasFallback } from './components/canvas/CanvasFallback';
import { PlayRoot } from './components/features/play/PlayRoot';
import { ModeSelectionView } from './components/features/play/ModeSelectionView';
import { ManifestLayout } from './components/ui/ManifestLayout';
import { ErrorBoundary } from './components/utils/ErrorBoundary';
import { useStore } from './store/useStore';

function App() {
    const mode = useStore((s) => s.mode);

    if (mode === 'MODE_SELECTION') {
        return (
            <div className="relative w-full h-screen overflow-hidden bg-cosmic-dark text-cosmic-dust font-sans">
                <ModeSelectionView />
            </div>
        );
    }

    if (mode === 'PLAY') {
        return (
            <div className="relative w-full h-screen overflow-hidden bg-cosmic-dark text-cosmic-dust font-sans">
                <PlayRoot />
            </div>
        );
    }

    return (
        <div className="relative w-full h-screen overflow-hidden bg-cosmic-dark text-cosmic-dust font-sans">
            <ErrorBoundary fallback={<CanvasFallback />}>
                <AmbientScene />
            </ErrorBoundary>

            <ErrorBoundary
                fallback={
                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-cosmic-dark text-white p-8">
                        <h2 className="text-xl font-medium mb-4">Ein Fehler ist aufgetreten</h2>
                        <p className="text-white/60 text-center max-w-md mb-6">
                            Die Anwendung konnte nicht geladen werden. Bitte laden Sie die Seite neu (F5) oder öffnen Sie die Konsole (F12) für Details.
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-2 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-500/50 text-emerald-200"
                        >
                            Seite neu laden
                        </button>
                    </div>
                }
            >
                <ManifestLayout>
                    <div className="space-y-8">
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" />
                        </div>
                    </div>
                </ManifestLayout>
            </ErrorBoundary>
        </div>
    );
}

export default App;
