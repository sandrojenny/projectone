import React from 'react';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { Package, MapPin, Sparkles } from 'lucide-react';

export const PlayModeOverlay: React.FC = () => {
    const { playerState } = useStore();
    const inventory = playerState.inventory;
    const discoveredCount = playerState.discoveredRegions.length;
    const xp = playerState.experience;

    return (
        <div className="absolute top-20 left-4 right-4 flex justify-between pointer-events-none z-30">
            <GlassPanel className="p-3 flex items-center gap-4" intensity="low">
                <div className="flex items-center gap-2">
                    <Package size={16} className="text-white/70" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/80">Inventar</span>
                </div>
                <div className="flex gap-2">
                    {Object.entries(inventory).length === 0 ? (
                        <span className="text-[9px] italic text-white/40">Leer</span>
                    ) : (
                        Object.entries(inventory).slice(0, 5).map(([id, count]) => (
                            <div
                                key={id}
                                className="px-2 py-1 rounded bg-white/10 text-[9px] font-bold text-white"
                            >
                                {id}: {count}
                            </div>
                        ))
                    )}
                </div>
            </GlassPanel>

            <GlassPanel className="p-3 flex items-center gap-4" intensity="low">
                <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-white/70" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                        Entdeckt: {discoveredCount}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-amber-400/80" />
                    <span className="text-[10px] font-bold text-amber-400/90">{xp} XP</span>
                </div>
            </GlassPanel>
        </div>
    );
};
