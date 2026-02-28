import { useEffect } from 'react';
import { AmbientScene } from './components/canvas/AmbientScene';
import { CanvasFallback } from './components/canvas/CanvasFallback';
import { ManifestLayout } from './components/ui/ManifestLayout';
import { IntroOverlay } from './components/ui/IntroOverlay';
import { ErrorBoundary } from './components/utils/ErrorBoundary';
import { useStore } from './store/useStore';

function App() {
    const mode = useStore((s) => s.mode);
    const setMode = useStore((s) => s.setMode);

    // Skip intro via ?skipIntro=1 (e.g. for debugging black screen)
    useEffect(() => {
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('skipIntro') === '1') {
            setMode('MANIFEST');
        }
    }, [setMode]);

    // Transition INTRO → COSMIC for cinematic entrance
    useEffect(() => {
        if (mode === 'INTRO') {
            const t = setTimeout(() => setMode('COSMIC'), 400);
            return () => clearTimeout(t);
        }
    }, [mode, setMode]);

    return (
    <div className="relative w-full h-screen overflow-hidden bg-cosmic-dark text-cosmic-dust font-sans">
      {/* 3D Background Layer with Error Handling */}
      <ErrorBoundary fallback={<CanvasFallback />}>
        <AmbientScene />
      </ErrorBoundary>

      <IntroOverlay />

      {/* UI Overlay Layer */}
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
            {/* Dashboard Content Placeholders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* We can add dashboard cards here later */}
            </div>
          </div>
        </div>
      </ManifestLayout>
      </ErrorBoundary>
    </div>
  );
}

export default App;
