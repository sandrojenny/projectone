import React from 'react';
import { useStore } from '../../store/useStore';
import { Globe, ArrowRight, Plus } from 'lucide-react';

export const WorldSelector: React.FC = () => {
    const { cosmosList, setActiveWorldPlanet, setActiveView } = useStore();

    // Flatten all planets from all cosmos with safety checks
    const allPlanets = cosmosList.flatMap(cosmos =>
        (cosmos.celestialBodies || []).filter(body => body.type === 'planet')
    );

    if (allPlanets.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh]">
                <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                    <Globe size={32} className="text-white/20" />
                </div>
                <h3 className="text-xl font-medium text-white mb-2">No Planets Found</h3>
                <p className="text-white/50 max-w-sm mb-8">
                    Create a planet in the Cosmos section to start building your high-fidelity world diorama.
                </p>
                <button
                    onClick={() => setActiveView('COSMOS')}
                    className="flex items-center gap-2 px-6 py-3 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/50 rounded-full text-blue-300 transition-all active:scale-95"
                >
                    <Plus size={18} />
                    <span>Go to Cosmos</span>
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {allPlanets.map((planet) => (
                    <div
                        key={planet.id}
                        className="group relative bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 transition-all hover:border-white/20 hover:bg-white/10 overflow-hidden"
                    >
                        {/* Subtle background glow based on planet color */}
                        <div
                            className="absolute -right-4 -top-4 w-24 h-24 blur-3xl opacity-20 pointer-events-none transition-opacity group-hover:opacity-40"
                            style={{ backgroundColor: planet.color }}
                        />

                        <div className="relative flex flex-col h-full">
                            <div className="flex items-center gap-4 mb-4">
                                <div
                                    className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center"
                                    style={{ boxShadow: `inset 0 0 15px ${planet.color}44` }}
                                >
                                    <Globe size={24} style={{ color: planet.color }} />
                                </div>
                                <div>
                                    <h4 className="text-lg font-medium text-white">{planet.name}</h4>
                                    <span className="text-xs text-white/40 uppercase tracking-widest">
                                        {planet.visualSettings?.surface?.type || 'standard'} world
                                    </span>
                                </div>
                            </div>

                            <p className="text-sm text-white/60 line-clamp-2 mb-8 flex-1">
                                {planet.description || "Synthesized planetary data ready for structural diorama construction."}
                            </p>

                            <button
                                onClick={() => setActiveWorldPlanet(planet.id)}
                                className="w-full flex items-center justify-between px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium text-white transition-all group/btn"
                            >
                                <span>Enter Worlds</span>
                                <ArrowRight size={16} className="transition-transform group-hover/btn:translate-x-1" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
