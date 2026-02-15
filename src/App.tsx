import { AmbientScene } from './components/canvas/AmbientScene';
import { CanvasFallback } from './components/canvas/CanvasFallback';
import { ManifestLayout } from './components/ui/ManifestLayout';
import { IntroOverlay } from './components/ui/IntroOverlay';
import { ErrorBoundary } from './components/utils/ErrorBoundary';

function App() {

  return (
    <div className="relative w-full h-screen overflow-hidden bg-cosmic-dark text-cosmic-dust font-sans">
      {/* 3D Background Layer with Error Handling */}
      <ErrorBoundary fallback={<CanvasFallback />}>
        <AmbientScene />
      </ErrorBoundary>

      <IntroOverlay />

      {/* UI Overlay Layer */}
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
    </div>
  );
}

export default App;
