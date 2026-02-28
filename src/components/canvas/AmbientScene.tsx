import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Noise } from '@react-three/postprocessing';
import { WorldPlanet } from './WorldPlanet';
import { CameraRig } from './CameraRig';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useStore } from '../../store/useStore';
import { CanvasFallback } from './CanvasFallback';

const SceneContent = () => {
    const mode = useStore((state) => state.mode);
    const activeView = useStore((state) => state.activeView);
    const selectedCosmosId = useStore((state) => state.selectedCosmosId);

    // Visibility logic:
    // 1. Show in Intro/Transition (mode !== MANIFEST)
    // 2. Show in Dashboard
    // 3. Show in Cosmos Overview (activeView === COSMOS && no cosmos selected)
    const showMesh =
        mode !== 'MANIFEST' ||
        activeView === 'DASHBOARD' ||
        (activeView === 'COSMOS' && selectedCosmosId === null);

    return (
        <group>
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            {showMesh && <WorldPlanet />}
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1.5} />
            <spotLight position={[-10, -10, -5]} intensity={0.5} color="blue" />
        </group>
    );
};

export const AmbientScene = () => {
    const reduceMotion = useReducedMotion();
    const activeView = useStore((state) => state.activeView);

    // On Planets view: use static fallback to free WebGL context for planet previews
    if (activeView === 'WORLDS') {
        return (
            <div className="fixed inset-0 z-0 bg-cosmic-dark pointer-events-none">
                <CanvasFallback />
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-0 bg-cosmic-dark pointer-events-none">
            <Canvas
                dpr={reduceMotion ? 1 : [1, 2]}
                camera={{ position: [0, 0, 6], fov: 45 }}
                gl={{ antialias: false, powerPreference: "high-performance" }}
            // Fallback is handled by the parent if this crashes, or we can use a specialized ErrorBoundary component
            >
                <CameraRig />
                <SceneContent />
                <EffectComposer>
                    <Bloom
                        luminanceThreshold={0.4}
                        luminanceSmoothing={0.9}
                        intensity={1.8}
                        mipmapBlur
                    />
                    <Noise opacity={0.06} />
                </EffectComposer>
            </Canvas>
        </div>
    );
};
