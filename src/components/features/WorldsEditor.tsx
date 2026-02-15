import React from 'react';
import { useStore } from '../../store/useStore';
import type { TerrainType } from '../../store/useStore';
import { ArrowLeft, Box as BoxIcon, Map as MapIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { DioramaCanvas } from '../canvas/DioramaCanvas';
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
        worldViewMode,
        setWorldViewMode
    } = useStore();

    // Find the current planet
    const planet = cosmosList
        .flatMap(c => c.celestialBodies || [])
        .find(b => b.id === activeWorldPlanetId);

    if (!planet) return (
        <div className="flex-1 flex items-center justify-center bg-cosmic-dark text-white/20">
            Planet not found or loading...
        </div>
    );

    return (
        <div className="fixed inset-0 z-20 bg-[#0a0a0a] flex overflow-hidden font-sans text-neutral-400">
            {/* Header / Top Bar: Precision Tool Aesthetic */}
            <div className="absolute top-0 left-0 right-0 h-10 bg-[#0f0f0f] border-b border-white/[0.02] z-30 flex items-center justify-between px-4">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => setActiveWorldPlanet(null)}
                        className="p-1.5 hover:bg-white/[0.03] rounded-sm transition-colors text-neutral-600 hover:text-neutral-200"
                    >
                        <ArrowLeft size={14} />
                    </button>
                    <div className="flex items-baseline gap-3">
                        <h1 className="text-[9px] font-bold text-neutral-200 tracking-[0.25em] uppercase">{planet.name}</h1>
                        <span className="w-px h-2 bg-white/10" />
                        <p className="text-[7px] text-neutral-600 uppercase tracking-[0.2em] font-medium">Cartographic Engine v4.0.2</p>
                    </div>
                </div>

                {/* Center Switch: Rigid Minimalist */}
                <div className="flex items-center gap-px bg-[#141414] p-0.5 rounded-sm border border-white/[0.02]">
                    <ToolButton
                        icon={MapIcon}
                        onClick={() => setWorldViewMode('2D')}
                        active={worldViewMode === '2D'}
                        label="Isometric"
                    />
                    <ToolButton
                        icon={BoxIcon}
                        onClick={() => setWorldViewMode('3D')}
                        active={worldViewMode === '3D'}
                        label="Perspective"
                    />
                </div>

                <div className="flex items-center gap-3">
                    <button className="text-[8px] font-bold text-neutral-600 hover:text-neutral-400 transition-colors uppercase tracking-[0.2em]">
                        Diag
                    </button>
                    <button className="px-4 py-1 bg-neutral-900 hover:bg-neutral-800 text-[8px] font-bold text-neutral-400 uppercase tracking-[0.2em] transition-all border border-white/[0.03] rounded-sm">
                        Synchronize
                    </button>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex mt-10 overflow-hidden">
                {/* Center: Bright Canvas */}
                <div className="flex-1 relative bg-[#070707]">
                    <div className="absolute inset-0 flex items-center justify-center">
                        {worldViewMode === '2D' ? (
                            <GridCanvas />
                        ) : (
                            <DioramaCanvas />
                        )}
                    </div>
                </div>

                {/* Right Panel: Deep Neutral Precision */}
                <div className="w-64 bg-[#0f0f0f] border-l border-white/[0.02] flex flex-col p-6 space-y-10">
                    {/* Projection Info */}
                    <section>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-[8px] font-bold text-neutral-600 uppercase tracking-[0.3em]">Projection</h3>
                            <span className="text-[7px] text-neutral-700 font-mono tracking-widest">30° ISO</span>
                        </div>
                        <div className="h-px w-full bg-gradient-to-r from-white/[0.05] to-transparent mb-6" />
                    </section>

                    {/* Height Selection */}
                    <section>
                        <h3 className="text-[8px] font-bold text-neutral-600 uppercase tracking-[0.3em] mb-4">Relief Shading</h3>
                        <div className="grid grid-cols-5 gap-1.5">
                            {[0, 1, 2, 3, 4].map((h) => (
                                <button
                                    key={h}
                                    onClick={() => setActiveHeight(h)}
                                    className={clsx(
                                        "aspect-square rounded-[1px] flex items-center justify-center text-[9px] font-bold border transition-all",
                                        activeHeight === h
                                            ? "bg-neutral-200 border-neutral-200 text-[#0a0a0a]"
                                            : "bg-[#141414] border-white/[0.02] text-neutral-600 hover:border-white/10 hover:text-neutral-400"
                                    )}
                                >
                                    {h}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Terrain Selection */}
                    <section>
                        <h3 className="text-[8px] font-bold text-neutral-600 uppercase tracking-[0.3em] mb-4">Cartographic Materials</h3>
                        <div className="space-y-1">
                            <TerrainOption
                                type="grass"
                                label="Lowland Plane"
                                color="#e2e8d5"
                                active={activeTerrain === 'grass'}
                                onClick={() => setActiveTerrain('grass')}
                            />
                            <TerrainOption
                                type="sand"
                                label="Arid Terrain"
                                color="#f5ead6"
                                active={activeTerrain === 'sand'}
                                onClick={() => setActiveTerrain('sand')}
                            />
                            <TerrainOption
                                type="rock"
                                label="Upland Ridge"
                                color="#dbe0e5"
                                active={activeTerrain === 'rock'}
                                onClick={() => setActiveTerrain('rock')}
                            />
                            <TerrainOption
                                type="snow"
                                label="Cryo Peak"
                                color="#f7f9fa"
                                active={activeTerrain === 'snow'}
                                onClick={() => setActiveTerrain('snow')}
                            />
                            <TerrainOption
                                type="water"
                                label="Coastal Datum"
                                color="#d1e0eb"
                                active={activeTerrain === 'water'}
                                onClick={() => setActiveTerrain('water')}
                            />
                        </div>
                    </section>

                    <div className="mt-auto pt-4 border-t border-white/[0.01]">
                        <div className="flex items-center justify-between opacity-30">
                            <span className="text-[7px] font-mono">STATUS // READY</span>
                            <span className="text-[7px] font-mono">COORD // 0.0, 0.0</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ToolButton = ({ icon: Icon, active = false, onClick, label }: { icon: any, active?: boolean, onClick?: () => void, label?: string }) => (
    <button
        onClick={onClick}
        title={label}
        className={clsx(
            "p-2 rounded-sm transition-all",
            active ? "bg-neutral-800 text-neutral-100" : "text-neutral-600 hover:text-neutral-400"
        )}
    >
        <Icon size={14} strokeWidth={2.5} />
    </button>
);

const TerrainOption = ({ label, color, active = false, onClick }: { label: string, color: string, type: TerrainType, active?: boolean, onClick: () => void }) => (
    <button
        onClick={onClick}
        className={clsx(
            "w-full flex items-center gap-4 p-3 rounded-sm transition-all border",
            active ? "bg-white/[0.03] border-white/[0.05]" : "bg-transparent border-transparent hover:bg-white/[0.015]"
        )}
    >
        <div
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: color }}
        />
        <span className={clsx(
            "text-[9px] font-bold tracking-[0.15em] uppercase transition-colors",
            active ? "text-neutral-200" : "text-neutral-600"
        )}>
            {label}
        </span>
        {active && <div className="ml-auto w-1 h-1 rounded-full bg-neutral-300" />}
    </button>
);
