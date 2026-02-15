import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { Search, Tag, Clock, BookOpen } from 'lucide-react';

export const LoreWiki = () => {
    const { loreEntries } = useStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | 'ALL'>('ALL');

    const filteredEntries = loreEntries.filter(entry => {
        const matchesSearch = entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            entry.content.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'ALL' || entry.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const categories = ['ALL', 'CELESTIAL', 'HISTORY', 'CULTURE', 'TECHNOLOGY'];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                    <input
                        type="text"
                        placeholder="Search the archives..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-white focus:outline-none focus:ring-1 focus:ring-white/20 transition-all"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-4 py-1.5 rounded-full text-xs tracking-widest transition-all ${selectedCategory === cat
                                ? 'bg-white text-black'
                                : 'bg-white/5 text-white/50 hover:bg-white/10'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </header>

            {filteredEntries.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl group">
                    <BookOpen className="w-12 h-12 text-white/10 mx-auto mb-4 group-hover:text-white/20 transition-colors" />
                    <p className="text-white/30 font-light mb-6">No lore fragments found in the archives.</p>
                    <button className="px-6 py-2 bg-white/5 hover:bg-white/10 text-white text-sm rounded-full transition-all border border-white/10">
                        Record New Lore
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredEntries.map(entry => (
                        <GlassPanel key={entry.id} className="p-6 group cursor-pointer hover:border-white/20 transition-all">
                            <div className="flex justify-between items-start mb-4">
                                <span className="text-[10px] tracking-[0.2em] text-white/40 uppercase bg-white/5 px-2 py-0.5 rounded">
                                    {entry.category}
                                </span>
                                <div className="flex items-center gap-2 text-white/20">
                                    <Clock className="w-3 h-3" />
                                    <span className="text-[10px]">{new Date(entry.lastModified).toLocaleDateString()}</span>
                                </div>
                            </div>
                            <h3 className="text-xl font-light text-white mb-2 group-hover:text-white transition-colors">{entry.title}</h3>
                            <p className="text-sm text-white/40 line-clamp-3 font-light mb-4 leading-relaxed">
                                {entry.content}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {entry.tags.map(tag => (
                                    <span key={tag} className="flex items-center gap-1 text-[10px] text-white/30">
                                        <Tag className="w-2 h-2" />
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </GlassPanel>
                    ))}
                </div>
            )}
        </div>
    );
};
