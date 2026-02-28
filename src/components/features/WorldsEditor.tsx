import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../store/useStore';
import { exportMapAsPng } from '../../utils/exportMap';
import type { ModifierType, ModifierDensity } from '../../store/useStore';
import type { BrushSize, LandformType } from '../../utils/worldBrush';
import { ArrowLeft, Mountain, Layers, ZoomIn, Plus, Minus, Info, Eraser, Stamp, Grid3x3, Diamond, Globe, Download, Play, Square, type LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { GridCanvas } from './GridCanvas';
import { IsometricCanvas } from './IsometricCanvas';
import { PlanetViewCanvas } from './PlanetViewCanvas';
import { PlayModeOverlay } from './PlayModeOverlay';
import { PlanetConfigPanel } from './PlanetConfigPanel';
import type { EditorTool, BrushMode } from './GridCanvas';

const MODIFIER_META: Array<{ value: ModifierType; label: string; description: string; color: string }> = [
    { value: 'forest',   label: 'Forest',   description: 'Forests & flora',     color: '#6a9a58' },
    { value: 'mountain', label: 'Mountain', description: 'Mountains & ridges',  color: '#8a7c90' },
    { value: 'wetland',  label: 'Wetland',  description: 'Swamps & marshes',    color: '#5a8a6a' },
    { value: 'lake',     label: 'Lake',     description: 'Inland water bodies', color: '#5880a8' },
];

const DENSITY_META: Array<{ value: ModifierDensity; label: string }> = [
    { value: 'light',  label: 'Light' },
    { value: 'medium', label: 'Medium' },
    { value: 'dense',  label: 'Dense' },
];

const LANDFORM_SIZES: BrushSize[] = [1, 3, 5, 7];
const MODIFIER_SIZES: BrushSize[] = [1, 3, 5];

export const WorldsEditor: React.FC = () => {
    const {
        activeWorldPlanetId,
        setActiveWorldPlanet,
        cosmosList,
        worldZoom,
        setWorldZoom,
        setWorldPan,
        worldViewMode,
        setWorldViewMode,
        isPlayMode,
        setIsPlayMode,
        worldsData,
        setPlayerPosition,
    } = useStore();

    const [activeTool, setActiveTool] = useState<EditorTool>('landform');
    const [brushMode, setBrushMode] = useState<BrushMode>('place');
    const [landformBrushSize, setLandformBrushSize] = useState<BrushSize>(3);
    const [landformType, setLandformType] = useState<LandformType>('plain');
    const [modifierBrushSize, setModifierBrushSize] = useState<BrushSize>(3);
    const [modifierType, setModifierType] = useState<ModifierType>('forest');
    const [modifierDensity, setModifierDensity] = useState<ModifierDensity>('medium');
    const canvasContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (activeWorldPlanetId && isPlayMode) {
            const world = worldsData[activeWorldPlanetId];
            const cells = world?.cells ?? {};
            const firstLand = Object.keys(cells).find((k) => cells[k]?.terrain !== 'water');
            if (firstLand) {
                const [col, row] = firstLand.split(',').map(Number);
                setPlayerPosition(activeWorldPlanetId, { col, row });
            }
        }
    }, [activeWorldPlanetId, isPlayMode]);

    const planet = cosmosList
        .flatMap(c => c.bodies || [])
        .find(b => b.id === activeWorldPlanetId);
    const currentCosmos = cosmosList.find(c => c.bodies?.some(b => b.id === activeWorldPlanetId));

    if (!planet || !currentCosmos) return (
        <div className="flex-1 flex items-center justify-center bg-parchment text-[#3a352f]/20">
            Fetching celestial coordinates...
        </div>
    );

    const currentBrushSize = activeTool === 'landform' ? landformBrushSize : modifierBrushSize;

    // Phase 4: Keyboard shortcuts for brush sizes and tool switching
    useEffect(() => {
        const sizes = activeTool === 'landform' ? LANDFORM_SIZES : MODIFIER_SIZES;
        const setSize = activeTool === 'landform' ? setLandformBrushSize : setModifierBrushSize;

        const handler = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            if (e.key === '1' && sizes.includes(1)) setSize(1);
            else if (e.key === '3' && sizes.includes(3)) setSize(3);
            else if (e.key === '5' && sizes.includes(5)) setSize(5);
            else if (e.key === '7' && sizes.includes(7)) setSize(7);
            else if (e.key === 'l' || e.key === 'L') { setActiveTool('landform'); setBrushMode('place'); }
            else if (e.key === 'm' || e.key === 'M') { setActiveTool('modifier'); setBrushMode('place'); }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [activeTool]);

    return (
        <div className="fixed inset-0 z-20 bg-[#0a0a0a] flex overflow-hidden font-sans text-cosmic-dust">
            {/* Top Navigation */}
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
                        <span className="text-[9px] italic text-white/40 font-medium">
                            {planet.visual.surface.type} surface &middot; {worldViewMode === 'planet' ? 'Orbital' : worldViewMode === 'isometric' ? 'Isometric' : 'Cartographic'} Survey
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex bg-black/40 backdrop-blur-xl p-1 rounded-full border border-white/15 shadow-lg shadow-black/20">
                        <ViewToggleButton
                            icon={Globe}
                            label="Planet"
                            active={worldViewMode === 'planet'}
                            onClick={() => { setWorldViewMode('planet'); setIsPlayMode(false); }}
                        />
                        <ViewToggleButton
                            icon={Grid3x3}
                            label="Cartographic"
                            active={worldViewMode === 'cartographic'}
                            onClick={() => { setWorldViewMode('cartographic'); setIsPlayMode(false); }}
                        />
                        <ViewToggleButton
                            icon={Diamond}
                            label="Isometric"
                            active={worldViewMode === 'isometric'}
                            onClick={() => setWorldViewMode('isometric')}
                        />
                    </div>
                    {worldViewMode === 'isometric' && (
                        <button
                            onClick={() => setIsPlayMode(!isPlayMode)}
                            className={clsx(
                                "flex items-center gap-2 px-5 py-2 rounded-full text-[10px] tracking-[0.2em] uppercase font-bold transition-all border",
                                isPlayMode
                                    ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                                    : "bg-white/5 text-white/60 hover:text-white border-white/10"
                            )}
                        >
                            {isPlayMode ? <Square size={14} /> : <Play size={14} />}
                            {isPlayMode ? 'Editor' : 'Play'}
                        </button>
                    )}
                </div>

                {worldViewMode !== 'planet' ? (
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-4 bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
                            <button onClick={() => setWorldZoom(prev => Math.min(prev * 1.1, 4))} className="text-white/40 hover:text-white transition-colors"><Plus size={14} /></button>
                            <div className="flex items-center gap-2 text-white/60 min-w-[80px] justify-center">
                                <ZoomIn size={12} />
                                <span className="text-[10px] font-bold tracking-widest uppercase">1:{Math.round(25000 / worldZoom).toLocaleString()}</span>
                            </div>
                            <button onClick={() => setWorldZoom(prev => Math.max(prev * 0.9, 0.4))} className="text-white/40 hover:text-white transition-colors"><Minus size={14} /></button>
                        </div>
                        <button
                            onClick={() => { setWorldZoom(1); setWorldPan({ x: 0, y: 0 }); }}
                            className="px-6 py-2 bg-white/5 hover:bg-white/10 text-[10px] carto-label font-bold text-white uppercase tracking-[0.3em] transition-all border border-white/20 rounded-sm"
                        >
                            Reset View
                        </button>
                        <button
                            onClick={() => exportMapAsPng(canvasContainerRef)}
                            className="flex items-center gap-2 px-6 py-2 bg-white/5 hover:bg-white/10 text-[10px] carto-label font-bold text-white uppercase tracking-[0.3em] transition-all border border-white/20 rounded-sm"
                            title="Export map as PNG (1, 3, 5, 7 = brush size; L = landform, M = modifier)"
                        >
                            <Download size={14} />
                            Export PNG
                        </button>
                    </div>
                ) : (
                    <div className="w-[200px]" />
                )}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex mt-16 overflow-hidden">
                {/* Left Toolbelt (hidden in planet view and play mode) */}
                {worldViewMode !== 'planet' && !isPlayMode && (
                    <div className="w-20 bg-black/20 border-r border-white/5 flex flex-col items-center py-8 gap-8">
                        <VerticalTool icon={Mountain} active={activeTool === 'landform'} label="Landform" onClick={() => { setActiveTool('landform'); setBrushMode('place'); }} />
                        <VerticalTool icon={Layers} active={activeTool === 'modifier'} label="Modifier" onClick={() => { setActiveTool('modifier'); setBrushMode('place'); }} />
                        <VerticalTool icon={Info} label="Gazetteer" />
                    </div>
                )}

                {/* Center: Canvas */}
                <div ref={canvasContainerRef} className="flex-1 relative overflow-hidden">
                    {worldViewMode === 'planet' ? (
                        <PlanetViewCanvas />
                    ) : worldViewMode === 'isometric' ? (
                        <>
                            <IsometricCanvas
                                activeTool={activeTool}
                                brushSize={currentBrushSize}
                                brushMode={brushMode}
                                modifierType={modifierType}
                                modifierDensity={modifierDensity}
                                landformType={landformType}
                                isPlayMode={isPlayMode}
                            />
                            {isPlayMode && <PlayModeOverlay />}
                        </>
                    ) : (
                        <GridCanvas
                            activeTool={activeTool}
                            brushSize={currentBrushSize}
                            brushMode={brushMode}
                            modifierType={modifierType}
                            modifierDensity={modifierDensity}
                            landformType={landformType}
                        />
                    )}
                    <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,0.08)]" />
                </div>

                {/* Right Panel: Planet config (planet view only) or Map controls (cartographic/isometric). Hidden in play mode. */}
                {!isPlayMode && (
                <div className="w-80 bg-black/20 border-l border-white/5 flex flex-col p-8 space-y-10 overflow-y-auto no-scrollbar">
                    {worldViewMode === 'planet' ? (
                        <PlanetConfigPanel bodyId={planet.id} cosmosId={currentCosmos.id} />
                    ) : (
                    <>
                    <section>
                        <SectionHeader label="Mode" />
                        <div className="flex gap-2">
                            <ModeButton icon={Stamp} label="Place" active={brushMode === 'place'} onClick={() => setBrushMode('place')} />
                            <ModeButton icon={Eraser} label="Erase" active={brushMode === 'erase'} onClick={() => setBrushMode('erase')} />
                        </div>
                    </section>

                    {/* Brush size */}
                    <section>
                        <SectionHeader label="Brush Size" />
                        <div className="flex gap-2">
                            {(activeTool === 'landform' ? LANDFORM_SIZES : MODIFIER_SIZES).map((size) => (
                                <button
                                    key={size}
                                    onClick={() => activeTool === 'landform' ? setLandformBrushSize(size) : setModifierBrushSize(size)}
                                    className={clsx(
                                        "flex-1 py-3 rounded-xl text-center transition-all border",
                                        currentBrushSize === size
                                            ? "bg-white/10 border-white/30 text-white"
                                            : "bg-transparent border-white/5 text-white/30 hover:bg-white/5 hover:text-white/60"
                                    )}
                                >
                                    <span className="text-[11px] font-bold">{size}x{size}</span>
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* Landform texture controls (always visible in Place mode) */}
                    {brushMode === 'place' && (
                        <section>
                            <SectionHeader label="Landform Type" />
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => setLandformType('plain')}
                                    className={clsx(
                                        "py-3 rounded-xl text-center transition-all border",
                                        landformType === 'plain'
                                            ? "bg-white/10 border-white/30 text-white"
                                            : "bg-transparent border-white/5 text-white/30 hover:bg-white/5 hover:text-white/60"
                                    )}
                                >
                                    <span className="text-[10px] font-bold uppercase tracking-wider">Plain</span>
                                </button>
                                <button
                                    onClick={() => setLandformType('earth')}
                                    className={clsx(
                                        "py-3 rounded-xl text-center transition-all border",
                                        landformType === 'earth'
                                            ? "bg-white/10 border-white/30 text-white"
                                            : "bg-transparent border-white/5 text-white/30 hover:bg-white/5 hover:text-white/60"
                                    )}
                                >
                                    <span className="text-[10px] font-bold uppercase tracking-wider">Erde</span>
                                </button>
                            </div>
                        </section>
                    )}

                    {/* Modifier-specific controls */}
                    {activeTool === 'modifier' && brushMode === 'place' && (
                        <>
                            <section>
                                <SectionHeader label="Modifier Type" />
                                <div className="grid grid-cols-1 gap-2">
                                    {MODIFIER_META.map(({ value, label, description, color }) => (
                                        <button
                                            key={value}
                                            onClick={() => setModifierType(value)}
                                            className={clsx(
                                                "w-full flex items-center gap-4 p-3.5 rounded-xl transition-all duration-300 border text-left group",
                                                modifierType === value
                                                    ? "bg-white/5 border-white/20 shadow-[0_4px_12px_rgba(255,255,255,0.05)]"
                                                    : "bg-transparent border-transparent hover:bg-white/[0.02]"
                                            )}
                                        >
                                            <div
                                                className="w-8 h-8 rounded-lg shrink-0 transition-transform duration-300 group-hover:scale-110"
                                                style={{ backgroundColor: color, boxShadow: modifierType === value ? `0 4px 12px ${color}44` : 'none' }}
                                            />
                                            <div className="flex flex-col">
                                                <span className={clsx(
                                                    "carto-label text-[10px] font-bold uppercase tracking-[0.1em] transition-colors",
                                                    modifierType === value ? "text-white" : "text-white/60 group-hover:text-white"
                                                )}>{label}</span>
                                                <span className="text-[9px] italic text-white/40 font-medium">{description}</span>
                                            </div>
                                            {modifierType === value && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                                        </button>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <SectionHeader label="Density" />
                                <div className="flex gap-2">
                                    {DENSITY_META.map(({ value, label }) => (
                                        <button
                                            key={value}
                                            onClick={() => setModifierDensity(value)}
                                            className={clsx(
                                                "flex-1 py-3 rounded-xl text-center transition-all border",
                                                modifierDensity === value
                                                    ? "bg-white/10 border-white/30 text-white"
                                                    : "bg-transparent border-white/5 text-white/30 hover:bg-white/5 hover:text-white/60"
                                            )}
                                        >
                                            <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        </>
                    )}

                    {/* Footer */}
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
                    </>
                    )}
                </div>
                )}
            </div>
        </div>
    );
};

// --- Sub-components ----------------------------------------------------

const VerticalTool = ({ icon: Icon, active = false, label, onClick }: { icon: LucideIcon; active?: boolean; label: string; onClick?: () => void }) => (
    <div className="group relative flex flex-col items-center gap-1 cursor-pointer" onClick={onClick}>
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

const SectionHeader = ({ label }: { label: string }) => (
    <h3 className="carto-label text-[10px] font-bold text-white/80 uppercase tracking-[0.4em] mb-4 flex items-center gap-3">
        <span className="w-4 h-px bg-white/20" />
        {label}
    </h3>
);

const ViewToggleButton = ({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) => (
    <button
        onClick={onClick}
        className={clsx(
            "flex items-center gap-2 px-5 py-2 rounded-full text-[10px] tracking-[0.2em] transition-all duration-200 uppercase font-bold",
            active
                ? "bg-white/15 text-white border border-white/20 shadow-[0_0_12px_rgba(255,255,255,0.06)]"
                : "text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent"
        )}
    >
        <Icon size={14} strokeWidth={active ? 2 : 1.5} />
        {label}
    </button>
);

const ModeButton = ({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) => (
    <button
        onClick={onClick}
        className={clsx(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all border",
            active
                ? "bg-white/10 border-white/30 text-white"
                : "bg-transparent border-white/5 text-white/30 hover:bg-white/5 hover:text-white/60"
        )}
    >
        <Icon size={14} strokeWidth={1.5} />
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
);
