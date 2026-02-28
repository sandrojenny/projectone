import React, { useState } from 'react';
import { Plus, Trash2, ArrowRight, Orbit, Pencil } from 'lucide-react';
import { useStore, type CosmosProject } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';

export const CosmosOverview = () => {
    const { cosmosList, addCosmos, updateCosmos, deleteCosmos, setSelectedCosmos } = useStore();
    const [isCreating, setIsCreating] = useState(false);
    const [newCosmosName, setNewCosmosName] = useState('');
    const [newCosmosDesc, setNewCosmosDesc] = useState('');
    const [editingCosmosId, setEditingCosmosId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCosmosName.trim()) return;

        const newCosmos: CosmosProject = {
            id: crypto.randomUUID(),
            name: newCosmosName,
            description: newCosmosDesc,
            createdAt: Date.now(),
            lastModified: Date.now(),
            bodies: [], // Initialize with empty array
        };

        addCosmos(newCosmos);
        setNewCosmosName('');
        setNewCosmosDesc('');
        setIsCreating(false);
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <header className="mb-8 flex justify-between items-start">
                <div>
                    <h2 className="text-2xl font-light text-white mb-2">My Cosmos</h2>
                    <p className="text-white/40">Manage your created universes.</p>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500/20 text-blue-200 hover:bg-blue-500/30 transition-colors border border-blue-400/30 hover:border-blue-400/50"
                >
                    <Plus size={16} />
                    <span className="text-sm font-medium">New Cosmos</span>
                </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Existing Cosmos Cards */}
                {cosmosList.map((cosmos) => (
                    <GlassPanel key={cosmos.id} className="relative group flex flex-col justify-between min-h-[200px] hover:bg-white/[0.02] transition-colors hover:border-white/20 p-6">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-300">
                                    <Orbit size={20} />
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => {
                                            setEditingCosmosId(cosmos.id);
                                            setEditingName(cosmos.name);
                                        }}
                                        className="text-white/20 hover:text-blue-400 transition-colors p-1"
                                        title="Name bearbeiten"
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    <button
                                        onClick={() => deleteCosmos(cosmos.id)}
                                        className="text-white/20 hover:text-red-400 transition-colors p-1"
                                        title="Delete Cosmos"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            {editingCosmosId === cosmos.id ? (
                                <input
                                    type="text"
                                    value={editingName}
                                    onChange={(e) => setEditingName(e.target.value)}
                                    onBlur={() => {
                                        if (editingName.trim()) {
                                            updateCosmos(cosmos.id, { name: editingName.trim() });
                                        }
                                        setEditingCosmosId(null);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            if (editingName.trim()) {
                                                updateCosmos(cosmos.id, { name: editingName.trim() });
                                            }
                                            setEditingCosmosId(null);
                                        }
                                        if (e.key === 'Escape') setEditingCosmosId(null);
                                    }}
                                    autoFocus
                                    className="w-full text-lg font-medium text-white mb-2 bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400/50"
                                />
                            ) : (
                                <h3
                                    onClick={() => {
                                        setEditingCosmosId(cosmos.id);
                                        setEditingName(cosmos.name);
                                    }}
                                    className="text-lg font-medium text-white mb-2 group-hover:text-blue-200 transition-colors cursor-pointer hover:underline underline-offset-2"
                                    title="Klicken zum Bearbeiten"
                                >
                                    {cosmos.name}
                                </h3>
                            )}
                            <p className="text-sm text-white/50 line-clamp-2">{cosmos.description || "No description provided."}</p>
                        </div>

                        <div className="pt-6 flex justify-between items-center border-t border-white/5 mt-4">
                            <span className="text-[10px] uppercase tracking-widest text-white/30">
                                {new Date(cosmos.createdAt ?? cosmos.lastModified ?? 0).toLocaleDateString()}
                            </span>
                            <button
                                onClick={() => setSelectedCosmos(cosmos.id)}
                                className="flex items-center gap-2 text-xs font-bold text-white/60 hover:text-white transition-colors group/btn"
                            >
                                ENTER COSMOS
                                <ArrowRight size={12} className="group-hover/btn:translate-x-1 transition-transform" />
                            </button>
                        </div>
                    </GlassPanel>
                ))}
            </div>

            {cosmosList.length === 0 && (
                <div className="text-center py-12">
                    <p className="text-white/20 text-sm">No active cosmos found in this sector.</p>
                </div>
            )}

            {/* Creation Modal */}
            {isCreating && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setIsCreating(false)}>
                    <div className="bg-cosmic-dark border border-white/10 rounded-xl p-8 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-light text-white mb-6">Initialize New Cosmos</h3>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-widest mb-2 block">Cosmos Name</label>
                                <input
                                    type="text"
                                    placeholder="Enter cosmos name"
                                    value={newCosmosName}
                                    onChange={(e) => setNewCosmosName(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-blue-400/50"
                                    autoFocus
                                />
                            </div>
                            <div>
                                <label className="text-xs text-white/40 uppercase tracking-widest mb-2 block">Description (Optional)</label>
                                <textarea
                                    placeholder="Describe your cosmos"
                                    value={newCosmosDesc}
                                    onChange={(e) => setNewCosmosDesc(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-md px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-blue-400/50 text-sm h-24 resize-none"
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsCreating(false)}
                                    className="flex-1 px-4 py-3 rounded-md text-sm font-medium text-white/50 hover:bg-white/5 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!newCosmosName.trim()}
                                    className="flex-1 px-4 py-3 rounded-md text-sm font-bold bg-blue-500/20 text-blue-200 hover:bg-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    Initialize
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
