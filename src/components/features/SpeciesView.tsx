import React from 'react';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { Dna, Plus, Trash2, Pencil } from 'lucide-react';
import { SpeciesEditor } from './SpeciesEditor';

export const SpeciesView: React.FC = () => {
    const { speciesList, deleteSpecies, setEditingSpecies, editingSpeciesId } = useStore();

    if (editingSpeciesId) {
        return <SpeciesEditor />;
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-light text-white flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                            <Dna size={24} />
                        </div>
                        Species
                    </h2>
                    <p className="text-white/50 mt-1">
                        Erfinde und verwalte eigene Spezies für deine Welten.
                    </p>
                </div>
                <button
                    onClick={() => setEditingSpecies('new')}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 rounded-xl text-emerald-300 transition-all"
                >
                    <Plus size={18} />
                    <span>Neue Spezies</span>
                </button>
            </header>

            {speciesList.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl group">
                    <Dna className="w-12 h-12 text-white/10 mx-auto mb-4 group-hover:text-white/20 transition-colors" />
                    <p className="text-white/30 font-light mb-6">Noch keine Spezies erstellt.</p>
                    <button
                        onClick={() => setEditingSpecies('new')}
                        className="px-6 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-sm rounded-full transition-all border border-emerald-500/40"
                    >
                        Erste Spezies anlegen
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {speciesList.map((species) => (
                        <GlassPanel key={species.id} className="p-6 group transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-xl font-medium text-white">{species.name}</h3>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => setEditingSpecies(species.id)}
                                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
                                        title="Bearbeiten"
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    <button
                                        onClick={() => deleteSpecies(species.id)}
                                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300 transition-all"
                                        title="Löschen"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            {species.description && (
                                <p className="text-sm text-white/60 mb-4 line-clamp-3">{species.description}</p>
                            )}
                            {species.origin && (
                                <p className="text-xs text-white/40 mb-2">
                                    Herkunft: {species.origin}
                                </p>
                            )}
                            {species.traits.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {species.traits.map((trait) => (
                                        <span
                                            key={trait}
                                            className="text-[10px] px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-300/90"
                                        >
                                            {trait}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </GlassPanel>
                    ))}
                </div>
            )}
        </div>
    );
};
