import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { ArrowLeft, Sun, Globe, BookOpen, Palette, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { useStore, type CelestialBody, DEFAULT_VISUAL_SETTINGS } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { CelestialBodyComponent } from '../canvas/CelestialBody';
import { useWorldTextures } from '../../hooks/useWorldTexture';

export const CosmosCanvas = () => {
    const {
        selectedCosmosId,
        setSelectedCosmos,
        cosmosList,
        addCelestialBody,
        updateCelestialBody,
        setActiveView,
        setActiveWorldPlanet,
        setWorldViewMode,
    } = useStore();
    const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);
    const [cosmoViewMode, setCosmoViewMode] = useState<'stellar-system' | 'galaxy'>('stellar-system');

    const ViewToggleButton = ({
        icon: Icon,
        label,
        active,
        onClick,
    }: {
        icon: React.ElementType;
        label: string;
        active: boolean;
        onClick: () => void;
    }) => (
        <button
            onClick={onClick}
            className={clsx(
                'flex items-center gap-2 px-5 py-2 rounded-full text-[10px] tracking-[0.2em] transition-all duration-200 uppercase font-bold',
                active
                    ? 'bg-white/15 text-white border border-white/20 shadow-[0_0_12px_rgba(255,255,255,0.06)]'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent'
            )}
        >
            <Icon size={14} strokeWidth={active ? 2 : 1.5} />
            {label}
        </button>
    );

    // Find the current cosmos
    const currentCosmos = cosmosList.find(c => c.id === selectedCosmosId);

    const textureMap = useWorldTextures(currentCosmos?.bodies ?? []);

    if (!currentCosmos) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p className="text-white/40">Cosmos not found</p>
            </div>
        );
    }

    const handleAddCelestialBody = (type: CelestialBody['type']) => {
        // ... existing handleAddCelestialBody code ...
        if (!selectedCosmosId) return;

        // Check if there's already a central object
        const hasCentralObject = currentCosmos.bodies.some(body => body.orbitRadius === 0);

        const newBody: CelestialBody = {
            id: crypto.randomUUID(),
            type,
            name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${currentCosmos.bodies.length + 1}`,
            description: '',
            position: [0, 0, 0],
            size: type === 'sun' ? 2 : 1,
            color: type === 'sun' ? '#FDB813' : '#4A90E2',
            orbitRadius: hasCentralObject ? 5 + currentCosmos.bodies.length * 2 : 0,
            orbitSpeed: hasCentralObject ? 0.5 + Math.random() * 0.5 : 0,
            visual: DEFAULT_VISUAL_SETTINGS,
        };

        addCelestialBody(selectedCosmosId, newBody);
        setSelectedBodyId(newBody.id);
    };

    const selectedBody = currentCosmos.bodies.find(b => b.id === selectedBodyId);
    const hasCentralObject = currentCosmos.bodies.some(body => body.orbitRadius === 0);

    return (
        <div className="h-screen w-full flex flex-col bg-cosmic-dark overflow-hidden">
            {/* Header */}
            <header className="relative flex justify-between items-center p-6 border-b border-white/10">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setSelectedCosmos(null)}
                        className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
                    >
                        <ArrowLeft size={20} />
                        <span className="text-sm font-medium">Back to Overview</span>
                    </button>
                    <div className="h-6 w-px bg-white/10" />
                    <div>
                        <h1 className="text-2xl font-light text-white">{currentCosmos.name}</h1>
                        <p className="text-xs text-white/40">{currentCosmos.bodies.length} celestial bodies</p>
                    </div>
                </div>

                <div className="absolute left-1/2 -translate-x-1/2 flex bg-black/40 backdrop-blur-xl p-1 rounded-full border border-white/15 shadow-lg shadow-black/20">
                    <ViewToggleButton
                        icon={Sun}
                        label="Stellar System"
                        active={cosmoViewMode === 'stellar-system'}
                        onClick={() => setCosmoViewMode('stellar-system')}
                    />
                    <ViewToggleButton
                        icon={Sparkles}
                        label="Galaxy"
                        active={cosmoViewMode === 'galaxy'}
                        onClick={() => setCosmoViewMode('galaxy')}
                    />
                </div>

                <div className="w-32" />
            </header>

            <div className="flex-1 flex">
                {/* Toolbar */}
                <aside className="w-64 border-r border-white/10 p-4 space-y-4">
                    <div>
                        <h3 className="text-xs uppercase tracking-widest text-white/40 mb-3">Add Celestial Body</h3>
                        <div className="space-y-2">
                            <button
                                onClick={() => handleAddCelestialBody('sun')}
                                disabled={hasCentralObject}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-yellow-500/10 text-yellow-200 hover:bg-yellow-500/20 transition-colors border border-yellow-400/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Sun size={18} />
                                <span className="text-sm font-medium">Sun</span>
                            </button>
                            <button
                                onClick={() => handleAddCelestialBody('planet')}
                                disabled={!hasCentralObject}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-500/10 text-blue-200 hover:bg-blue-500/20 transition-colors border border-blue-400/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Globe size={18} />
                                <span className="text-sm font-medium">Planet</span>
                            </button>
                        </div>
                    </div>

                    {!hasCentralObject && (
                        <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-400/20">
                            <p className="text-xs text-yellow-200/80">
                                ⚠️ Add a Sun first to create your solar system's center
                            </p>
                        </div>
                    )}

                    {/* Selected Planet Info */}
                    {selectedBody && (
                        <div className="pt-4 border-t border-white/10">
                            <h3 className="text-xs uppercase tracking-widest text-white/40 mb-3">Selected Planet</h3>
                            <GlassPanel className="p-4">
                                <div className="space-y-2">
                                    <div>
                                        <label className="text-xs text-white/40">Name</label>
                                        <p className="text-sm text-white font-medium">{selectedBody.name}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs text-white/40">Type</label>
                                        <p className="text-sm text-white capitalize">{selectedBody.type}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs text-white/40">Orbit Radius</label>
                                        <p className="text-sm text-white">{selectedBody.orbitRadius.toFixed(1)} units</p>
                                    </div>
                                    <div className="pt-2">
                                        <div className="flex justify-between items-end mb-1">
                                            <label className="text-xs text-white/40">Size</label>
                                            <span className="text-[10px] text-white/20 font-mono">{selectedBody.size.toFixed(2)}u</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="5.0"
                                            step="0.1"
                                            value={selectedBody.size}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId!, selectedBody.id, { size: parseFloat(e.target.value) })}
                                            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white/40 hover:accent-white/60 transition-all mb-2"
                                        />
                                    </div>
                                    {selectedBody.orbitRadius > 0 && (
                                    <>
                                    <div className="pt-2">
                                        <div className="flex justify-between items-end mb-1">
                                            <label className="text-xs text-white/40">Position (Grad)</label>
                                            <span className="text-[10px] text-white/20 font-mono">{Math.round((selectedBody.orbitAngle ?? 0) % 360)}°</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="350"
                                            step="10"
                                            value={Math.min(350, Math.max(0, (selectedBody.orbitAngle ?? 0) % 360))}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId!, selectedBody.id, { orbitAngle: parseInt(e.target.value, 10) })}
                                            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white/40 hover:accent-white/60 transition-all"
                                        />
                                    </div>
                                    <div className="pt-2">
                                        <div className="flex justify-between items-end mb-1">
                                            <label className="text-xs text-white/40">Umlaufgeschwindigkeit</label>
                                            <span className="text-[10px] text-white/20 font-mono">{(selectedBody.orbitSpeed ?? 0.5).toFixed(1)}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="1.5"
                                            step="0.1"
                                            value={Math.min(1.5, Math.max(0.1, selectedBody.orbitSpeed ?? 0.5))}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId!, selectedBody.id, { orbitSpeed: parseFloat(e.target.value) })}
                                            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white/40 hover:accent-white/60 transition-all"
                                        />
                                    </div>
                                    </>
                                    )}
                                    <div className="pt-2">
                                        <label className="text-xs text-white/40">Description</label>
                                        <textarea
                                            value={selectedBody.description || ''}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId!, selectedBody.id, { description: e.target.value })}
                                            placeholder="Write the history of this body..."
                                            className="w-full bg-white/5 border border-white/10 rounded p-2 text-xs text-white/70 focus:outline-none focus:ring-1 focus:ring-white/20 min-h-[80px] mt-1 resize-none font-light leading-relaxed"
                                        />
                                    </div>
                                    {selectedBody.type === 'planet' && (
                                    <div className="pt-2">
                                        <button
                                            onClick={() => {
                                                setSelectedCosmos(null);
                                                setActiveView('WORLDS');
                                                setActiveWorldPlanet(selectedBody.id);
                                                setWorldViewMode('cartographic');
                                            }}
                                            className="w-full flex items-center justify-center gap-2 py-2 rounded bg-white/5 hover:bg-white/10 text-white/40 text-[10px] tracking-widest uppercase transition-colors border border-white/5"
                                        >
                                            <Palette size={12} />
                                            Design Planet
                                        </button>

                                        {selectedBody.loreId && (
                                            <button
                                                onClick={() => {
                                                    useStore.getState().setActiveView('WIKI');
                                                }}
                                                className="w-full flex items-center justify-center gap-2 py-2 rounded bg-white/5 hover:bg-white/10 text-white/20 text-[10px] tracking-widest uppercase transition-colors border border-white/5 mt-2"
                                            >
                                                <BookOpen size={12} />
                                                View Lore
                                            </button>
                                        )}
                                    </div>
                                    )}
                                </div>
                            </GlassPanel>
                        </div>
                    )}
                </aside>

                {/* 3D Canvas */}
                <div className="flex-1 relative">
                    {cosmoViewMode === 'stellar-system' && (
                    <Canvas
                        key="stellar"
                        camera={{ position: [0, 20, 20], fov: 50 }}
                        gl={{ alpha: true, antialias: true }}
                    >
                        <color attach="background" args={['#0a0a0f']} />

                        {/* Lighting */}
                        <ambientLight intensity={0.3} />
                        <pointLight position={[0, 0, 0]} intensity={2} />

                        {/* Stars Background */}
                        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

                        {/* Celestial Bodies */}
                        {currentCosmos.bodies.map((body) => {
                            const texSet = textureMap.get(body.id);
                            return (
                                <CelestialBodyComponent
                                    key={body.id}
                                    body={body}
                                    isSelected={body.id === selectedBodyId}
                                    onClick={() => setSelectedBodyId(body.id)}
                                    worldTexture={texSet?.colorMap ?? null}
                                    worldNormalMap={texSet?.normalMap ?? null}
                                    worldRoughnessMap={texSet?.roughnessMap ?? null}
                                    worldEarthMaskMap={texSet?.earthMaskMap ?? null}
                                />
                            );
                        })}

                        <OrbitControls
                            enablePan={true}
                            enableZoom={true}
                            enableRotate={true}
                            minDistance={5}
                            maxDistance={100}
                        />

                        <EffectComposer>
                            <Bloom luminanceThreshold={0.5} luminanceSmoothing={0.9} height={300} intensity={1.2} />
                            <Vignette offset={0.3} darkness={0.5} />
                            <Noise opacity={0.03} />
                        </EffectComposer>
                    </Canvas>
                    )}

                    {cosmoViewMode === 'galaxy' && (
                    <Canvas
                        key="galaxy"
                        camera={{ position: [0, 60, 60], fov: 50 }}
                        gl={{ alpha: true, antialias: true }}
                    >
                        <color attach="background" args={['#0a0a0f']} />
                        <ambientLight intensity={0.3} />
                        <pointLight position={[0, 0, 0]} intensity={2} />
                        <Stars radius={150} depth={80} count={6000} factor={5} saturation={0} fade speed={1.5} />
                        {currentCosmos.bodies.map((body) => {
                            const texSet = textureMap.get(body.id);
                            return (
                                <CelestialBodyComponent
                                    key={body.id}
                                    body={body}
                                    isSelected={body.id === selectedBodyId}
                                    onClick={() => setSelectedBodyId(body.id)}
                                    worldTexture={texSet?.colorMap ?? null}
                                    worldNormalMap={texSet?.normalMap ?? null}
                                    worldRoughnessMap={texSet?.roughnessMap ?? null}
                                    worldEarthMaskMap={texSet?.earthMaskMap ?? null}
                                />
                            );
                        })}
                        <OrbitControls
                            enablePan={true}
                            enableZoom={true}
                            enableRotate={true}
                            minDistance={20}
                            maxDistance={150}
                        />
                        <EffectComposer>
                            <Bloom luminanceThreshold={0.4} luminanceSmoothing={0.9} height={300} intensity={1.3} />
                            <Vignette offset={0.25} darkness={0.55} />
                            <Noise opacity={0.025} />
                        </EffectComposer>
                    </Canvas>
                    )}

                    {/* Empty State */}
                    {currentCosmos.bodies.length === 0 && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="text-center">
                                <Sun className="mx-auto mb-4 text-yellow-400/30" size={48} />
                                <p className="text-white/40 text-sm">Start by adding a Sun to your cosmos</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
