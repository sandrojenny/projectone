import React, { useState } from 'react';
import {
    Palette, ChevronDown, ChevronRight, Wind, CircleDot, Zap, Sun, Activity, Sliders, Sparkles,
    type LucideIcon
} from 'lucide-react';
import { useStore, DEFAULT_VISUAL_SETTINGS, type VisualSettings, type CoreType, type CorePulse, type SurfaceType, type SurfacePattern, type AtmoPresence, type RingPresence } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { PlanetColorPicker } from './PlanetColorPicker';

interface PlanetConfigPanelProps {
    bodyId: string;
    cosmosId: string;
    compact?: boolean;
}

const SectionHeader = ({
    title,
    icon: Icon,
    isExpanded,
    onToggle,
    colorClass = "text-indigo-400"
}: {
    title: string;
    icon: LucideIcon;
    isExpanded: boolean;
    onToggle: () => void;
    colorClass?: string;
}) => (
    <button
        onClick={onToggle}
        className="flex items-center justify-between w-full group mb-3"
    >
        <div className="flex items-center gap-2">
            <Icon size={12} className={colorClass} />
            <h3 className="text-[9px] uppercase tracking-[0.2em] text-white/40 font-bold group-hover:text-white/60 transition-colors text-left">
                {title}
            </h3>
        </div>
        {isExpanded ? <ChevronDown size={12} className="text-white/20" /> : <ChevronRight size={12} className="text-white/20" />}
    </button>
);

export const PlanetConfigPanel: React.FC<PlanetConfigPanelProps> = ({ bodyId, cosmosId, compact = false }) => {
    const { cosmosList, updateCelestialBody } = useStore();
    const [isSurfaceExpanded, setIsSurfaceExpanded] = useState(true);
    const [isCoreExpanded, setIsCoreExpanded] = useState(false);
    const [isAtmoExpanded, setIsAtmoExpanded] = useState(false);
    const [isRingsExpanded, setIsRingsExpanded] = useState(false);
    const [isEnergyExpanded, setIsEnergyExpanded] = useState(false);
    const [isLightingExpanded, setIsLightingExpanded] = useState(false);
    const [isLifeExpanded, setIsLifeExpanded] = useState(false);
    const [isPhysicalExpanded, setIsPhysicalExpanded] = useState(false);

    const currentCosmos = cosmosList.find(c => c.id === cosmosId);
    const body = currentCosmos?.bodies.find(b => b.id === bodyId);
    if (!body || !cosmosId) return null;

    const vs = body.visual || DEFAULT_VISUAL_SETTINGS;

    const updateVisual = (updates: Partial<VisualSettings>) => {
        updateCelestialBody(cosmosId, body.id, {
            visual: { ...vs, ...updates }
        });
    };

    const padding = compact ? 'p-4' : 'p-6';
    const spaceY = compact ? 'space-y-4' : 'space-y-6';

    return (
        <div className={spaceY}>
            <h3 className="carto-label text-[10px] font-bold text-white/80 uppercase tracking-[0.4em] mb-4 flex items-center gap-3">
                <span className="w-4 h-px bg-white/20" />
                Planet Config
            </h3>

            {/* Surface */}
            <section>
                <SectionHeader title="Surface" icon={Palette} isExpanded={isSurfaceExpanded} onToggle={() => setIsSurfaceExpanded(!isSurfaceExpanded)} colorClass="text-emerald-400" />
                {isSurfaceExpanded && (
                    <GlassPanel className={`${padding} space-y-4`}>
                        <PlanetColorPicker color={body.color ?? '#8B7355'} onChange={(c) => updateCelestialBody(cosmosId, body.id, { color: c })} />
                        <div className="grid grid-cols-3 gap-1.5">
                            {['rocky', 'lava', 'ice', 'ocean', 'sand', 'metal', 'crystal', 'organic', 'gaseous'].map(type => (
                                <button
                                    key={type}
                                    onClick={() => updateVisual({ surface: { ...vs.surface, type: type as SurfaceType } })}
                                    className={`py-1.5 rounded text-[7px] uppercase font-bold border transition-all ${vs.surface.type === type ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-white/5 border-transparent text-white/20 hover:bg-white/10'}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                        <div>
                            <label className="text-[8px] text-white/30 uppercase tracking-wider mb-1 block">Pattern</label>
                            <div className="grid grid-cols-2 gap-1">
                                {['smooth', 'cratered', 'fractured', 'spiral', 'hexagonal', 'cellular'].map(p => (
                                    <button
                                        key={p}
                                        onClick={() => updateVisual({ surface: { ...vs.surface, pattern: p as SurfacePattern } })}
                                        className={`py-1 rounded text-[7px] uppercase transition-all ${vs.surface.pattern === p ? 'bg-emerald-500/40 text-white' : 'bg-white/5 text-white/20'}`}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </GlassPanel>
                )}
            </section>

            {/* Core */}
            <section>
                <SectionHeader title="Core" icon={Sparkles} isExpanded={isCoreExpanded} onToggle={() => setIsCoreExpanded(!isCoreExpanded)} colorClass="text-orange-400" />
                {isCoreExpanded && (
                    <GlassPanel className={`${padding} space-y-3`}>
                        <div className="grid grid-cols-2 gap-1">
                            {['solid', 'molten', 'dual', 'energy', 'hollow'].map(type => (
                                <button
                                    key={type}
                                    onClick={() => updateVisual({ core: { ...vs.core, type: type as CoreType } })}
                                    className={`py-1.5 rounded text-[7px] uppercase transition-all ${vs.core.type === type ? 'bg-orange-500/20 border border-orange-500/40 text-orange-300' : 'bg-white/5 border border-white/5 text-white/30'}`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-1">
                            {['static', 'slow', 'rhythmic', 'chaotic'].map(p => (
                                <button key={p} onClick={() => updateVisual({ core: { ...vs.core, pulse: p as CorePulse } })}
                                    className={`flex-1 py-1 rounded text-[7px] uppercase font-bold ${vs.core.pulse === p ? 'bg-orange-500/40 text-white' : 'bg-white/5 text-white/20'}`}>
                                    {p}
                                </button>
                            ))}
                        </div>
                    </GlassPanel>
                )}
            </section>

            {/* Atmosphere */}
            <section>
                <SectionHeader title="Atmosphere" icon={Wind} isExpanded={isAtmoExpanded} onToggle={() => setIsAtmoExpanded(!isAtmoExpanded)} colorClass="text-cyan-400" />
                {isAtmoExpanded && (
                    <GlassPanel className={`${padding}`}>
                        <div className="flex gap-1">
                            {['none', 'thin', 'moderate', 'dense', 'opaque'].map(p => (
                                <div key={p} onClick={() => updateVisual({ atmosphere: { ...vs.atmosphere, presence: p as AtmoPresence } })}
                                    className={`flex-1 h-6 rounded cursor-pointer transition-all flex items-center justify-center text-[7px] uppercase ${vs.atmosphere.presence === p ? 'bg-cyan-500/30 text-white' : 'bg-white/5 text-white/30 hover:bg-white/10'}`}>
                                    {p}
                                </div>
                            ))}
                        </div>
                    </GlassPanel>
                )}
            </section>

            {/* Rings */}
            <section>
                <SectionHeader title="Rings" icon={CircleDot} isExpanded={isRingsExpanded} onToggle={() => setIsRingsExpanded(!isRingsExpanded)} colorClass="text-amber-400" />
                {isRingsExpanded && (
                    <GlassPanel className={`${padding}`}>
                        <div className="flex gap-1">
                            {['none', 'single', 'double', 'multi'].map(p => (
                                <button key={p} onClick={() => updateVisual({ rings: { ...vs.rings, presence: p as RingPresence } })}
                                    className={`flex-1 py-2 rounded text-[7px] uppercase font-bold transition-all ${vs.rings.presence === p ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300' : 'bg-white/5 border-transparent text-white/20'}`}>
                                    {p}
                                </button>
                            ))}
                        </div>
                    </GlassPanel>
                )}
            </section>

            {/* Physical / Size */}
            <section>
                <SectionHeader title="Scale" icon={Sliders} isExpanded={isPhysicalExpanded} onToggle={() => setIsPhysicalExpanded(!isPhysicalExpanded)} colorClass="text-slate-400" />
                {isPhysicalExpanded && (
                    <GlassPanel className={`${padding}`}>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-[8px] text-white/40 uppercase">Size</label>
                            <span className="text-[9px] font-mono text-white/60">{body.size.toFixed(2)}u</span>
                        </div>
                        <input type="range" min="0.1" max="5" step="0.1" value={body.size}
                            onChange={(e) => updateCelestialBody(cosmosId, body.id, { size: parseFloat(e.target.value) })}
                            className="w-full h-1 bg-white/10 rounded accent-white/40" />
                        {body.orbitRadius > 0 && (
                            <>
                                <div className="flex justify-between items-center mb-2 mt-4">
                                    <label className="text-[8px] text-white/40 uppercase">Position (Grad)</label>
                                    <span className="text-[9px] font-mono text-white/60">{Math.round((body.orbitAngle ?? 0) % 360)}°</span>
                                </div>
                                <input type="range" min="0" max="350" step="10" value={Math.min(350, Math.max(0, (body.orbitAngle ?? 0) % 360))}
                                    onChange={(e) => updateCelestialBody(cosmosId, body.id, { orbitAngle: parseInt(e.target.value, 10) })}
                                    className="w-full h-1 bg-white/10 rounded accent-white/40" />
                                <div className="flex justify-between items-center mb-2 mt-4">
                                    <label className="text-[8px] text-white/40 uppercase">Umlaufgeschwindigkeit</label>
                                    <span className="text-[9px] font-mono text-white/60">{(body.orbitSpeed ?? 0.5).toFixed(1)}</span>
                                </div>
                                <input type="range" min="0.1" max="1.5" step="0.1" value={Math.min(1.5, Math.max(0.1, body.orbitSpeed ?? 0.5))}
                                    onChange={(e) => updateCelestialBody(cosmosId, body.id, { orbitSpeed: parseFloat(e.target.value) })}
                                    className="w-full h-1 bg-white/10 rounded accent-white/40" />
                            </>
                        )}
                    </GlassPanel>
                )}
            </section>

            {!compact && (
                <>
                    <section>
                        <SectionHeader title="Energy" icon={Zap} isExpanded={isEnergyExpanded} onToggle={() => setIsEnergyExpanded(!isEnergyExpanded)} colorClass="text-purple-400" />
                        {isEnergyExpanded && <GlassPanel className={padding}><p className="text-[9px] text-white/30 italic">Energy calibration in progress.</p></GlassPanel>}
                    </section>
                    <section>
                        <SectionHeader title="Lighting" icon={Sun} isExpanded={isLightingExpanded} onToggle={() => setIsLightingExpanded(!isLightingExpanded)} colorClass="text-yellow-400" />
                        {isLightingExpanded && <GlassPanel className={padding}><span className="text-[9px] text-white/40">{vs.lighting.reflectivity}</span></GlassPanel>}
                    </section>
                    <section>
                        <SectionHeader title="Life" icon={Activity} isExpanded={isLifeExpanded} onToggle={() => setIsLifeExpanded(!isLifeExpanded)} colorClass="text-blue-400" />
                        {isLifeExpanded && <GlassPanel className={padding}><p className="text-[9px] text-white/30 italic">Biosphere scan pending.</p></GlassPanel>}
                    </section>
                </>
            )}
        </div>
    );
};
