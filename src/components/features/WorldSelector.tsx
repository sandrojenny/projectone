import React from 'react';
import { useStore } from '../../store/useStore';
import { Globe, ArrowRight, Plus, Orbit } from 'lucide-react';
import { PlanetPreview } from '../canvas/PlanetPreview';
import { ErrorBoundary } from '../utils/ErrorBoundary';
import { useWorldTextures } from '../../hooks/useWorldTexture';
import type { CelestialBody } from '../../store/useStore';
import type { WorldTextureSet } from '../../hooks/useWorldTexture';

const MAX_3D_PREVIEWS = 8;

const PlanetPreviewFallback: React.FC<{
    planet: CelestialBody;
    worldTexture?: WorldTextureSet | null;
    className?: string;
}> = ({ planet, worldTexture, className }) => {
    const color = planet.color ?? '#4a8c6a';
    const mapDataUrl = React.useMemo(() => {
        const canvas = worldTexture?.colorMap?.image;
        if (canvas && canvas instanceof HTMLCanvasElement) {
            try {
                return canvas.toDataURL('image/png');
            } catch {
                return null;
            }
        }
        return null;
    }, [worldTexture?.colorMap?.image]);

    if (mapDataUrl) {
        return (
            <div
                className={className}
                style={{
                    aspectRatio: '16/10',
                    minHeight: 140,
                    background: '#0d0d14',
                    overflow: 'hidden',
                }}
            >
                <img
                    src={mapDataUrl}
                    alt={`Cartographic map of ${planet.name}`}
                    className="w-full h-full object-cover object-center"
                    style={{ imageRendering: 'auto' }}
                />
            </div>
        );
    }

    return (
        <div
            className={className}
            style={{
                aspectRatio: '16/10',
                minHeight: 140,
                background: `radial-gradient(circle at 30% 30%, ${color}99, ${color}44 40%, ${color}22 70%, #0a0a12)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Globe size={40} style={{ color: `${color}88` }} />
        </div>
    );
};

export const WorldSelector: React.FC = () => {
    const { cosmosList, setActiveWorldPlanet, setActiveView } = useStore();

    const cosmosWithPlanets = cosmosList
        .map(cosmos => ({
            ...cosmos,
            planets: (cosmos.bodies || []).filter(body => body.type === 'planet'),
        }))
        .filter(c => c.planets.length > 0);

    const allPlanets = cosmosWithPlanets.flatMap(c => c.planets);
    const textureMap = useWorldTextures(allPlanets);
    const planetIdsFor3D = new Set(allPlanets.slice(0, MAX_3D_PREVIEWS).map(p => p.id));
    const totalPlanets = allPlanets.length;

    if (totalPlanets === 0) {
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
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700 min-h-[50vh]">
            {cosmosWithPlanets.map((cosmos) => (
                <section key={cosmos.id}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-300">
                            <Orbit size={18} />
                        </div>
                        <div>
                            <h2 className="text-lg font-medium text-white">{cosmos.name}</h2>
                            <p className="text-xs text-white/40">
                                {cosmos.planets.length} {cosmos.planets.length === 1 ? 'Planet' : 'Planets'}
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {cosmos.planets.map((planet) => (
                            <div
                                key={planet.id}
                                className="group relative bg-white/[0.08] backdrop-blur-md border border-white/15 rounded-2xl overflow-hidden transition-all hover:border-white/25 hover:bg-white/12"
                            >
                                <div
                                    className="absolute -right-4 -top-4 w-24 h-24 blur-3xl opacity-20 pointer-events-none transition-opacity group-hover:opacity-40"
                                    style={{ backgroundColor: planet.color }}
                                />
                                <div className="relative flex flex-col h-full">
                                    <div className="rounded-t-2xl overflow-hidden shrink-0">
                                        {planetIdsFor3D.has(planet.id) ? (
                                            <ErrorBoundary
                                                fallback={
                                                    <PlanetPreviewFallback planet={planet} worldTexture={textureMap.get(planet.id)} className="w-full" />
                                                }
                                            >
                                                <PlanetPreview
                                                    planet={planet}
                                                    worldTexture={textureMap.get(planet.id)}
                                                    className="w-full"
                                                />
                                            </ErrorBoundary>
                                        ) : (
                                            <PlanetPreviewFallback planet={planet} worldTexture={textureMap.get(planet.id)} className="w-full" />
                                        )}
                                    </div>
                                    <div className="p-5 flex flex-col flex-1">
                                        <h4 className="text-lg font-medium text-white mb-0.5">{planet.name}</h4>
                                        <span className="text-xs text-white/40 uppercase tracking-widest mb-3">
                                            {planet.visual?.surface?.type || 'standard'} world
                                        </span>
                                        <p className="text-sm text-white/60 line-clamp-2 mb-6 flex-1">
                                            {planet.description || "Synthesized planetary data ready for structural diorama construction."}
                                        </p>
                                        <button
                                            onClick={() => setActiveWorldPlanet(planet.id)}
                                            className="w-full flex items-center justify-between px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium text-white transition-all group/btn"
                                        >
                                            <span>Enter Planet</span>
                                            <ArrowRight size={16} className="transition-transform group-hover/btn:translate-x-1" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
};
