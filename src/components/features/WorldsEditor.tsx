import React from 'react';
import { useStore } from '../../store/useStore';
import type { TerrainType } from '../../store/useStore';
import { ArrowLeft, Layers, Brush, ZoomIn, Plus, Minus, Info } from 'lucide-react';
import { clsx } from 'clsx';
import { GridCanvas } from './GridCanvas';

export const WorldsEditor: React.FC = () => {
    const {
        activeWorldPlanetId,
        setActiveWorldPlanet,
        cosmosList,
        activeTerrain,
        setActiveTerrain,
        activeHeight,
        setActiveHeight,
        worldZoom,
        setWorldZoom,
        setWorldPan,
    } = useStore();

    // Find the current planet
    const planet = cosmosList
        .flatMap(c => c.celestialBodies || [])
        .find(b => b.id === activeWorldPlanetId);

    if (!planet) return (
        <div className="flex-1 flex items-center justify-center bg-parchment text-[#3a352f]/20">
            Fetching celestial coordinates...
        </div>
    );

    return (
        <div className="fixed inset-0 z-20 bg-[#0a0a0a] flex overflow-hidden font-sans text-cosmic-dust">
            {/* Top Navigation: Elegant Guild Aesthetic */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-transparent z-30 flex items-center justify-between px-8">
                <div className="flex items-center gap-8">
                    <button
                        onClick={() => setActiveWorldPlanet(null)}
                        className="group flex items-center gap-3 text-white/60 hover:text-white transition-all"
                    >
                        <div className="p-2 rounded-full border border-white/10 group-hover:border-white/30 transition-all">
                            <ArrowLeft size={16} />
                        </div>
                        <span className="carto-label text-[10px] uppercase font-bold tracking-[0.3em]">Imperial Archives</span>
                    </button>

                    <div className="w-px h-6 bg-[#3a352f]/10" />

                    <div className="flex flex-col">
                        <h1 className="carto-label text-sm font-bold text-white uppercase tracking-[0.4em]">{planet.name}</h1>
                        <span className="text-[9px] italic text-white/40 font-medium">Cartographic Survey v4.0.2</span>
                    </div>
                </div>

                {/* Center: Simplified View Toggle (Removed 3D) */}
                <div className="flex bg-white/5 backdrop-blur-md p-1 rounded-full border border-white/10 shadow-inner">
                    <button
                        className="px-6 py-1.5 rounded-full text-[10px] tracking-[0.2em] font-cinzel transition-all uppercase bg-white/10 text-white hover:bg-white/20"
                    >
                        Cartographic Grid
                    </button>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
                        <button
                            onClick={() => setWorldZoom(prev => Math.min(prev * 1.1, 4))}
                            className="text-white/40 hover:text-white transition-colors"
                        >
                            <Plus size={14} />
                        </button>
                        <div className="flex items-center gap-2 text-white/60 min-w-[80px] justify-center">
                            <ZoomIn size={12} />
                            <span className="text-[10px] font-bold tracking-widest uppercase">1:{Math.round(25000 / worldZoom).toLocaleString()}</span>
                        </div>
                        <button
                            onClick={() => setWorldZoom(prev => Math.max(prev * 0.9, 0.4))}
                            className="text-white/40 hover:text-white transition-colors"
                        >
                            <Minus size={14} />
                        </button>
                    </div>
                    <button
                        onClick={() => { setWorldZoom(1); setWorldPan({ x: 0, y: 0 }); }}
                        className="px-6 py-2 bg-white/5 hover:bg-white/10 text-[10px] carto-label font-bold text-white uppercase tracking-[0.3em] transition-all border border-white/20 rounded-sm"
                    >
                        Reset View
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex mt-16 overflow-hidden">
                {/* Left Toolbelt: Minimalist Vertical */}
                <div className="w-20 bg-black/20 border-r border-white/5 flex flex-col items-center py-8 gap-8">
                    <VerticalTool icon={Brush} active label="Painter" />
                    <VerticalTool icon={Layers} label="Topography" />
                    <VerticalTool icon={Info} label="Gazetteer" />
                </div>

                {/* Center: Bright Canvas with Parchment Background */}
                <div className="flex-1 relative bg-[#fdfbf7] overflow-hidden">
                    <GridCanvas />

                    {/* Artistic Vignette */}
                    <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(58,53,47,0.1)]" />
                </div>

                {/* Right Panel: The Cartographer's Palette */}
                <div className="w-80 bg-black/20 border-l border-white/5 flex flex-col p-8 space-y-12 overflow-y-auto no-scrollbar">
                    <section>
                        <h3 className="carto-label text-[10px] font-bold text-white/80 uppercase tracking-[0.4em] mb-6 flex items-center gap-3">
                            <span className="w-4 h-px bg-white/20" />
                            Relief Depth
                        </h3>
                        <div className="flex justify-between items-end h-16 px-2">
                            {[0, 1, 2, 3, 4].map((h) => (
                                <button
                                    key={h}
                                    onClick={() => setActiveHeight(h)}
                                    className="group flex flex-col items-center gap-3"
                                >
                                    <div className={clsx(
                                        "w-1 transition-all duration-500 rounded-full",
                                        activeHeight === h ? "bg-white" : "bg-white/10 group-hover:bg-white/30"
                                    )} style={{ height: `${20 + h * 12}px` }} />
                                    <span className={clsx(
                                        "text-[9px] font-bold transition-colors",
                                        activeHeight === h ? "text-white" : "text-white/30"
                                    )}>{h}</span>
                                </button>
                            ))}
                        </div>
                    </section>

                    <section>
                        <h3 className="carto-label text-[10px] font-bold text-white/80 uppercase tracking-[0.4em] mb-6 flex items-center gap-3">
                            <span className="w-4 h-px bg-white/20" />
                            Brush Palette
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                            <TerrainOption
                                type="grass"
                                label="Emerald Plains"
                                description="Lush, fertile lowlands"
                                color="#8a9a5b"
                                active={activeTerrain === 'grass'}
                                onClick={() => setActiveTerrain('grass')}
                            />
                            <TerrainOption
                                type="sand"
                                label="Vastan Desert"
                                description="Arid, golden dunes"
                                color="#d4b483"
                                active={activeTerrain === 'sand'}
                                onClick={() => setActiveTerrain('sand')}
                            />
                            <TerrainOption
                                type="rock"
                                label="Upland Ridge"
                                description="Rugged, gray peaks"
                                color="#9a8c98"
                                active={activeTerrain === 'rock'}
                                onClick={() => setActiveTerrain('rock')}
                            />
                            <TerrainOption
                                type="snow"
                                label="Frostfell Peaks"
                                description="Frozen, white summits"
                                color="#e9ecef"
                                active={activeTerrain === 'snow'}
                                onClick={() => setActiveTerrain('snow')}
                            />
                            <TerrainOption
                                type="water"
                                label="Riverwyn Lake"
                                description="Deep, azure waters"
                                color="#778da9"
                                active={activeTerrain === 'water'}
                                onClick={() => setActiveTerrain('water')}
                            />
                        </div>
                    </section>

                    <div className="mt-auto pt-8 border-t border-white/5">
                        <div className="p-4 bg-white/5 rounded-sm flex flex-col gap-2">
                            <div className="flex justify-between items-center text-[8px] font-bold tracking-widest uppercase opacity-40 text-white">
                                <span>Cartographer</span>
                                <span>Imperial Guild</span>
                            </div>
                            <div className="h-px w-full bg-white/10" />
                            <p className="text-[10px] italic text-white/60 leading-relaxed">
                                "A map is more than ink and parchment; it is the soul of a kingdom revealed."
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const VerticalTool = ({ icon: Icon, active = false, label }: { icon: any, active?: boolean, label: string }) => (
    <div className="group relative flex flex-col items-center gap-1 cursor-pointer">
        <div className={clsx(
            "p-3 rounded-xl transition-all duration-300 border",
            active
                ? "bg-white text-black border-white shadow-lg shadow-white/10"
                : "text-white/40 border-transparent hover:text-white hover:border-white/20 hover:bg-white/5"
        )}>
            <Icon size={18} strokeWidth={1.5} />
        </div>
        <span className="opacity-0 group-hover:opacity-100 absolute left-full ml-4 whitespace-nowrap bg-[#1a1a1a] text-white text-[8px] carto-label font-bold uppercase tracking-widest py-1.5 px-3 rounded-sm pointer-events-none transition-all border border-white/10">
            {label}
        </span>
    </div>
);

const TerrainOption = ({ label, description, color, active = false, onClick }: { label: string, description: string, color: string, type: TerrainType, active?: boolean, onClick: () => void }) => (
    <button
        onClick={onClick}
        className={clsx(
            "w-full flex items-center gap-4 p-4 rounded-xl transition-all duration-500 border text-left group",
            active
                ? "bg-white/5 border-white/20 shadow-[0_4px_12px_rgba(255,255,255,0.05)]"
                : "bg-transparent border-transparent hover:bg-white/2"
        )}
    >
        <div
            className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center transition-transform duration-500 group-hover:scale-110"
            style={{ backgroundColor: color, boxShadow: active ? `0 4px 12px ${color}44` : 'none' }}
        >
            <div className="w-4 h-4 rounded-full border border-white/30" />
        </div>
        <div className="flex flex-col">
            <span className={clsx(
                "carto-label text-[10px] font-bold uppercase tracking-[0.1em] transition-colors",
                active ? "text-white" : "text-white/60 group-hover:text-white"
            )}>
                {label}
            </span>
            <span className="text-[9px] italic text-white/40 font-medium">{description}</span>
        </div>
        {active && (
            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        )}
    </button>
);
