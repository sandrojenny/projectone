import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, ContactShadows } from '@react-three/drei';
import {
    ArrowLeft, Palette, Sliders, Layers, ChevronDown, ChevronRight,
    Aperture, Wind, CircleDot, Zap, Sun, Activity, Sparkles, Monitor,
    type LucideIcon
} from 'lucide-react';
import { useStore, DEFAULT_VISUAL_SETTINGS, type VisualSettings, type CoreType, type CorePulse, type SurfaceType, type SurfacePattern, type AtmoPresence, type RingPresence } from '../../store/useStore';
import { CelestialBodyComponent } from '../canvas/CelestialBody';
import { GlassPanel } from '../ui/GlassPanel';
import { PlanetColorPicker } from './PlanetColorPicker';

export const PlanetDesigner: React.FC = () => {
    const {
        selectedCosmosId,
        cosmosList,
        designingBodyId,
        setDesigningBody,
        updateCelestialBody,
        isDesignerAdvancedMode,
        setIsDesignerAdvancedMode
    } = useStore();

    // Expansion states for 7 sections
    const [isCoreExpanded, setIsCoreExpanded] = useState(false);
    const [isSurfaceExpanded, setIsSurfaceExpanded] = useState(true);
    const [isAtmoExpanded, setIsAtmoExpanded] = useState(false);
    const [isRingsExpanded, setIsRingsExpanded] = useState(false);
    const [isEnergyExpanded, setIsEnergyExpanded] = useState(false);
    const [isLightingExpanded, setIsLightingExpanded] = useState(false);
    const [isLifeExpanded, setIsLifeExpanded] = useState(false);
    const [isPhysicalExpanded, setIsPhysicalExpanded] = useState(false);

    const currentCosmos = cosmosList.find(c => c.id === selectedCosmosId);
    const body = currentCosmos?.bodies.find(b => b.id === designingBodyId);

    if (!body || !selectedCosmosId) return null;

    const vs = body.visual || DEFAULT_VISUAL_SETTINGS;

    const designerBody = {
        ...body,
        visual: vs,
        orbitRadius: 0,
        orbitSpeed: 0,
    };

    const updateVisual = (updates: Partial<VisualSettings>) => {
        updateCelestialBody(selectedCosmosId, body.id, {
            visual: {
                ...vs,
                ...updates
            }
        });
    };

    const SectionHeader = ({
        title,
        icon: Icon,
        isExpanded,
        onToggle,
        colorClass = "text-indigo-400"
    }: {
        title: string,
        icon: LucideIcon,
        isExpanded: boolean,
        onToggle: () => void,
        colorClass?: string
    }) => (
        <button
            onClick={onToggle}
            className="flex items-center justify-between w-full group mb-4"
        >
            <div className="flex items-center gap-2">
                <Icon size={14} className={colorClass} />
                <h3 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold group-hover:text-white/60 transition-colors text-left">
                    {title}
                </h3>
            </div>
            {isExpanded ? <ChevronDown size={14} className="text-white/20" /> : <ChevronRight size={14} className="text-white/20" />}
        </button>
    );

    return (
        <div className="h-screen w-full flex flex-col bg-cosmic-dark overflow-hidden animate-in fade-in duration-500">
            {/* Designer Header */}
            <header className="flex justify-between items-center p-6 border-b border-white/10 shrink-0 backdrop-blur-xl bg-black/20 z-10">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setDesigningBody(null)}
                        className="flex items-center gap-2 text-white/60 hover:text-white transition-colors group"
                    >
                        <div className="p-2 rounded-full bg-white/5 border border-white/10 group-hover:bg-white/10 transition-colors">
                            <ArrowLeft size={16} />
                        </div>
                        <span className="text-sm font-medium">Back to Cosmos</span>
                    </button>
                    <div className="h-6 w-px bg-white/10" />
                    <div>
                        <h1 className="text-2xl font-light text-white flex items-center gap-3">
                            <Layers size={20} className="text-indigo-400" />
                            Designing {body.name}
                        </h1>
                        <p className="text-[10px] text-white/30 uppercase tracking-[0.3em] font-medium">Visual Manifest v3.0 • Layer Composer</p>
                    </div>
                </div>

                <button
                    onClick={() => setIsDesignerAdvancedMode(!isDesignerAdvancedMode)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300 ${isDesignerAdvancedMode
                        ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                        : 'bg-white/5 border-white/10 text-white/40 hover:text-white/60'
                        }`}
                >
                    <Monitor size={14} />
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold">Advanced Mode</span>
                    <div className={`w-2 h-2 rounded-full ${isDesignerAdvancedMode ? 'bg-indigo-400 animate-pulse' : 'bg-white/10'}`} />
                </button>
            </header>

            <div className="flex-1 flex overflow-hidden">
                {/* Visual Controls */}
                <aside className="w-[420px] border-r border-white/10 p-8 space-y-8 overflow-y-auto no-scrollbar bg-black/40 backdrop-blur-md">

                    {/* SECTION 1: CORE */}
                    <section>
                        <SectionHeader
                            title="Core Structure"
                            icon={Aperture}
                            isExpanded={isCoreExpanded}
                            onToggle={() => setIsCoreExpanded(!isCoreExpanded)}
                            colorClass="text-orange-400"
                        />
                        {isCoreExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-4">
                                    <div className="grid grid-cols-2 gap-2">
                                        {['solid', 'molten', 'dual', 'energy', 'hollow'].map(type => (
                                            <button
                                                key={type}
                                                onClick={() => updateVisual({ core: { ...vs.core, type: type as CoreType } })}
                                                className={`px-3 py-2 rounded-lg text-[10px] uppercase tracking-wider transition-all ${vs.core.type === type
                                                    ? 'bg-orange-500/20 border border-orange-500/40 text-orange-300'
                                                    : 'bg-white/5 border border-white/5 text-white/30 hover:bg-white/10'
                                                    }`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="pt-2">
                                        <label className="text-[9px] text-white/30 uppercase tracking-[0.2em] mb-2 block">Pulsation</label>
                                        <div className="flex gap-2">
                                            {['static', 'slow', 'rhythmic', 'chaotic'].map(pulse => (
                                                <button
                                                    key={pulse}
                                                    onClick={() => updateVisual({ core: { ...vs.core, pulse: pulse as CorePulse } })}
                                                    className={`flex-1 py-1.5 rounded-md text-[8px] uppercase font-bold transition-all ${vs.core.pulse === pulse
                                                            ? 'bg-orange-500/40 text-white'
                                                            : 'bg-white/5 text-white/20'
                                                        }`}
                                                >
                                                    {pulse}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 2: SURFACE */}
                    <section>
                        <SectionHeader
                            title="Surface System"
                            icon={Palette}
                            isExpanded={isSurfaceExpanded}
                            onToggle={() => setIsSurfaceExpanded(!isSurfaceExpanded)}
                            colorClass="text-emerald-400"
                        />
                        {isSurfaceExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300 space-y-4">
                                <GlassPanel className="p-6">
                                    <PlanetColorPicker
                                        color={body.color ?? '#8B7355'}
                                        onChange={(color) => updateCelestialBody(selectedCosmosId, body.id, { color })}
                                    />
                                    <div className="mt-6 grid grid-cols-3 gap-2">
                                        {['rocky', 'lava', 'ice', 'ocean', 'sand', 'metal', 'crystal', 'organic', 'gaseous'].map(type => (
                                            <button
                                                key={type}
                                                onClick={() => updateVisual({ surface: { ...vs.surface, type: type as SurfaceType } })}
                                                className={`py-2 rounded-lg text-[8px] uppercase font-bold border transition-all ${vs.surface.type === type
                                                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                                        : 'bg-white/5 border-transparent text-white/20 hover:bg-white/10'
                                                    }`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                </GlassPanel>

                                {isDesignerAdvancedMode && (
                                    <GlassPanel className="p-6 space-y-4 animate-in zoom-in-95 duration-300">
                                        <div>
                                            <label className="text-[9px] text-white/30 uppercase tracking-[0.2em] mb-3 block">Pattern Matrix</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {['smooth', 'cratered', 'fractured', 'spiral', 'hexagonal', 'cellular'].map(pattern => (
                                                    <button
                                                        key={pattern}
                                                        onClick={() => updateVisual({ surface: { ...vs.surface, pattern: pattern as SurfacePattern } })}
                                                        className={`py-2 rounded px-2 text-[8px] uppercase transition-all ${vs.surface.pattern === pattern
                                                                ? 'bg-emerald-500/40 text-white'
                                                                : 'bg-white/5 text-white/20'
                                                            }`}
                                                    >
                                                        {pattern}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </GlassPanel>
                                )}
                            </div>
                        )}
                    </section>

                    {/* SECTION 3: ATMOSPHERE */}
                    <section>
                        <SectionHeader
                            title="Atmosphere System"
                            icon={Wind}
                            isExpanded={isAtmoExpanded}
                            onToggle={() => setIsAtmoExpanded(!isAtmoExpanded)}
                            colorClass="text-cyan-400"
                        />
                        {isAtmoExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-4">
                                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
                                        <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Density</span>
                                        <div className="flex gap-1">
                                            {['none', 'thin', 'moderate', 'dense', 'opaque'].map(p => (
                                                <div
                                                    key={p}
                                                    onClick={() => updateVisual({ atmosphere: { ...vs.atmosphere, presence: p as AtmoPresence } })}
                                                    className={`w-6 h-1.5 rounded-full cursor-pointer transition-all ${vs.atmosphere.presence === p ? 'bg-cyan-400' : 'bg-white/10'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 4: RINGS */}
                    <section>
                        <SectionHeader
                            title="Ring System"
                            icon={CircleDot}
                            isExpanded={isRingsExpanded}
                            onToggle={() => setIsRingsExpanded(!isRingsExpanded)}
                            colorClass="text-amber-400"
                        />
                        {isRingsExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-6">
                                    <div className="flex gap-2">
                                        {['none', 'single', 'double', 'multi'].map(p => (
                                            <button
                                                key={p}
                                                onClick={() => updateVisual({ rings: { ...vs.rings, presence: p as RingPresence } })}
                                                className={`flex-1 py-4 rounded-xl border transition-all flex flex-col items-center gap-2 ${vs.rings.presence === p
                                                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                                        : 'bg-white/5 border-transparent text-white/20'
                                                    }`}
                                            >
                                                <div className={`w-4 h-4 rounded-full border-2 ${vs.rings.presence === p ? 'border-amber-400' : 'border-white/10'}`} />
                                                <span className="text-[8px] uppercase font-bold">{p}</span>
                                            </button>
                                        ))}
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 5: ENERGY */}
                    <section>
                        <SectionHeader
                            title="Energy & Phenomena"
                            icon={Zap}
                            isExpanded={isEnergyExpanded}
                            onToggle={() => setIsEnergyExpanded(!isEnergyExpanded)}
                            colorClass="text-purple-400"
                        />
                        {isEnergyExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6">
                                    <p className="text-[10px] text-white/20 italic text-center leading-relaxed">Energy field manifestation requires Active Pulse module. High-energy phenomena sensors calibration in progress.</p>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 6: LIGHTING */}
                    <section>
                        <SectionHeader
                            title="Lighting & Shaders"
                            icon={Sun}
                            isExpanded={isLightingExpanded}
                            onToggle={() => setIsLightingExpanded(!isLightingExpanded)}
                            colorClass="text-yellow-400"
                        />
                        {isLightingExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6">
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5">
                                            <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Reflectivity</span>
                                            <span className="text-[10px] text-yellow-400 uppercase font-mono">{vs.lighting.reflectivity}</span>
                                        </div>
                                        <p className="text-[10px] text-white/20 italic text-center">Global illumination filters active.</p>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 7: LIFE */}
                    <section>
                        <SectionHeader
                            title="Life & Civilization"
                            icon={Activity}
                            isExpanded={isLifeExpanded}
                            onToggle={() => setIsLifeExpanded(!isLifeExpanded)}
                            colorClass="text-blue-400"
                        />
                        {isLifeExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6">
                                    <div className="p-3 rounded-xl border border-blue-500/20 bg-blue-500/5 text-center">
                                        <p className="text-[10px] text-blue-300/60 uppercase tracking-widest font-bold mb-1">Biosphere Scan</p>
                                        <p className="text-[10px] text-white/20 italic">Awaiting environmental stabilization...</p>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* SECTION 8: PHYSICAL (Legacy/Scale) */}
                    <section>
                        <SectionHeader
                            title="Physical Manifest"
                            icon={Sliders}
                            isExpanded={isPhysicalExpanded}
                            onToggle={() => setIsPhysicalExpanded(!isPhysicalExpanded)}
                            colorClass="text-slate-400"
                        />
                        {isPhysicalExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-6">
                                    <div>
                                        <div className="flex justify-between items-end mb-3">
                                            <label className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Body Scale</label>
                                            <span className="text-[10px] text-white/20 font-mono bg-white/5 px-2 py-0.5 rounded">{body.size.toFixed(2)}u</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="5.0"
                                            step="0.1"
                                            value={body.size}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId, body.id, { size: parseFloat(e.target.value) })}
                                            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all"
                                        />
                                    </div>
                                    {body.orbitRadius > 0 && (
                                    <>
                                    <div>
                                        <div className="flex justify-between items-end mb-3">
                                            <label className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Position (Grad)</label>
                                            <span className="text-[10px] text-white/20 font-mono bg-white/5 px-2 py-0.5 rounded">{Math.round((body.orbitAngle ?? 0) % 360)}°</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="350"
                                            step="10"
                                            value={Math.min(350, Math.max(0, (body.orbitAngle ?? 0) % 360))}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId, body.id, { orbitAngle: parseInt(e.target.value, 10) })}
                                            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-end mb-3">
                                            <label className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Umlaufgeschwindigkeit</label>
                                            <span className="text-[10px] text-white/20 font-mono bg-white/5 px-2 py-0.5 rounded">{(body.orbitSpeed ?? 0.5).toFixed(1)}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="1.5"
                                            step="0.1"
                                            value={Math.min(1.5, Math.max(0.1, body.orbitSpeed ?? 0.5))}
                                            onChange={(e) => updateCelestialBody(selectedCosmosId, body.id, { orbitSpeed: parseFloat(e.target.value) })}
                                            className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-400 transition-all"
                                        />
                                    </div>
                                    </>
                                    )}

                                    <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Sparkles size={12} className="text-indigo-400/50" />
                                            <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-bold">Designer Sync</span>
                                        </div>
                                        <p className="text-[10px] text-white/30 leading-relaxed font-light">
                                            Manifest synchronization is active. Changes are automatically persisted.
                                        </p>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    <section className="pt-4">
                        <div className="p-6 rounded-xl bg-gradient-to-br from-white/5 to-transparent border border-white/10 transition-all hover:bg-white/5 cursor-default">
                            <p className="text-[11px] text-white/40 leading-relaxed font-light italic text-center">
                                "{body.description || 'No lore description found for this body yet.'}"
                            </p>
                        </div>
                    </section>
                </aside>

                {/* Designer Viewport */}
                <div className="flex-1 relative bg-[#07070a]">
                    <Canvas
                        camera={{ position: [0, 0, 8], fov: 40 }}
                        gl={{ alpha: true, antialias: true }}
                    >
                        <color attach="background" args={['#07070a']} />

                        <ambientLight intensity={0.5} />
                        <pointLight position={[10, 10, 10]} intensity={1.5} />
                        <spotLight position={[-10, -10, -5]} intensity={0.5} color="blue" />

                        <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={0.5} />

                        <group>
                            <CelestialBodyComponent
                                body={designerBody}
                                isSelected={false}
                                onClick={() => { }}
                            />
                        </group>

                        <ContactShadows opacity={0.4} scale={10} blur={2.4} far={4.5} />

                        <OrbitControls
                            enablePan={false}
                            enableZoom={true}
                            minDistance={4}
                            maxDistance={15}
                        />
                    </Canvas>

                    <div className="absolute top-6 right-6 flex flex-col items-end">
                        <div className="px-3 py-1.5 rounded bg-white/5 border border-white/10 backdrop-blur-md">
                            <span className="text-[10px] text-white/40 tracking-[0.2em] uppercase font-medium">Precision Mode</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
