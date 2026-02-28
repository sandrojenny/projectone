import React, { useState } from 'react';
import { useStore, type CreatorTier, REVENUE_SHARE } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { Store, Filter, ChevronRight, BadgeCheck } from 'lucide-react';
import { clsx } from 'clsx';

const TIER_LABELS: Record<CreatorTier, string> = {
    BASIC: 'Basic',
    VERIFIED: 'Verified',
    PREMIUM: 'Premium',
    PARTNER: 'Partner',
};

export const MarketplaceHub: React.FC = () => {
    const { marketplaceList, userProfile } = useStore();
    const [filter, setFilter] = useState<'all' | 'featured'>('all');

    const items = filter === 'featured'
        ? marketplaceList.filter((w) => w.creatorTier === 'PARTNER' || w.creatorTier === 'VERIFIED')
        : marketplaceList;

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <header className="mb-8 flex justify-between items-start">
                <div>
                    <h2 className="text-2xl font-light text-white mb-2 flex items-center gap-3">
                        <Store size={28} className="text-amber-400/80" />
                        Marketplace
                    </h2>
                    <p className="text-white/40">
                        Entdecke Welten von Creators. 70/20/10 Revenue-Share.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setFilter('all')}
                        className={clsx(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors border",
                            filter === 'all'
                                ? "bg-white/10 text-white border-white/20"
                                : "bg-transparent text-white/50 border-white/5 hover:text-white/80"
                        )}
                    >
                        <Filter size={14} />
                        Alle
                    </button>
                    <button
                        onClick={() => setFilter('featured')}
                        className={clsx(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors border",
                            filter === 'featured'
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                                : "bg-transparent text-white/50 border-white/5 hover:text-white/80"
                        )}
                    >
                        <BadgeCheck size={14} />
                        Featured
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((world) => (
                    <GlassPanel
                        key={world.id}
                        className="relative group flex flex-col min-h-[280px] hover:bg-white/[0.02] transition-colors hover:border-white/20 overflow-hidden"
                    >
                        <div className="aspect-video bg-black/30 flex items-center justify-center">
                            {world.thumbnailDataUrl ? (
                                <img
                                    src={world.thumbnailDataUrl}
                                    alt={world.title}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="text-white/20 text-4xl font-light">3D</div>
                            )}
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="text-lg font-medium text-white group-hover:text-amber-200/90 transition-colors">
                                    {world.title}
                                </h3>
                                <span className="text-amber-400 font-bold text-sm shrink-0">
                                    {world.price > 0 ? `€${world.price}` : 'Free'}
                                </span>
                            </div>
                            <p className="text-sm text-white/50 line-clamp-2 mb-3 flex-1">
                                {world.description || 'Keine Beschreibung.'}
                            </p>
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] uppercase tracking-wider text-white/40">
                                    {TIER_LABELS[world.creatorTier]} Creator
                                </span>
                                <button className="flex items-center gap-1 text-xs font-bold text-amber-400/90 hover:text-amber-300 transition-colors">
                                    Ansehen
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    </GlassPanel>
                ))}
            </div>

            {items.length === 0 && (
                <div className="text-center py-16">
                    <Store size={48} className="mx-auto text-white/10 mb-4" />
                    <p className="text-white/30 text-sm">Noch keine Welten im Marketplace.</p>
                    <p className="text-white/20 text-xs mt-2">
                        Veröffentliche deine Welten als Creator (Tier: {TIER_LABELS[userProfile.tier]}).
                    </p>
                </div>
            )}

            <GlassPanel className="p-6" intensity="low">
                <h4 className="text-sm font-bold text-white/80 uppercase tracking-wider mb-3">
                    Revenue-Share Modell
                </h4>
                <div className="flex gap-8 text-sm">
                    <span className="text-green-400/90">Creator: {REVENUE_SHARE.creator}%</span>
                    <span className="text-blue-400/90">Plattform: {REVENUE_SHARE.platform}%</span>
                    <span className="text-white/50">Steuern: {REVENUE_SHARE.tax}%</span>
                </div>
            </GlassPanel>
        </div>
    );
};
