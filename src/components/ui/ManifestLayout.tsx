import React, { useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import gsap from 'gsap';
import Lenis from 'lenis';
import { useStore } from '../../store/useStore';
import { Sidebar } from './Sidebar';
import { CosmosOverview } from '../features/CosmosOverview';
import { CosmosCanvas } from '../features/CosmosCanvas';
import { LoreWiki } from '../features/LoreWiki';
import { SpeciesView } from '../features/SpeciesView';
import { WorldsView } from '../features/WorldsView';
import { MarketplaceHub } from '../features/MarketplaceHub';
import { SettingsView } from '../features/SettingsView';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import 'lenis/dist/lenis.css';

export const ManifestLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const mode = useStore((state) => state.mode);
    const activeView = useStore((state) => state.activeView);
    const selectedCosmosId = useStore((state) => state.selectedCosmosId);
    const prefersReducedMotion = useReducedMotion();
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    // Initialize Lenis for smooth scrolling
    useEffect(() => {
        // Only init if we are in Manifest mode (UI is visible)
        if (mode !== 'MANIFEST') return;

        const lenis = new Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            touchMultiplier: 2,
        });

        // Sync scroll to store
        // Note: In production, consider using a ref or transient update to avoid re-rendering unrelated components
        lenis.on('scroll', ({ progress }: { progress: number }) => {
            useStore.getState().setScrollProgress(progress);
        });

        function raf(time: number) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }

        requestAnimationFrame(raf);

        return () => {
            lenis.destroy();
        };
    }, [mode]);

    // GSAP fade-in when entering MANIFEST mode (respects reduced motion)
    useEffect(() => {
        if (mode !== 'MANIFEST' || prefersReducedMotion || !contentRef.current) return;
        gsap.fromTo(contentRef.current, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' });
    }, [mode, prefersReducedMotion]);

    return (
        <div
            className={clsx(
                "relative z-10 w-full h-screen transition-opacity duration-1000 flex overflow-hidden",
                mode === 'MANIFEST' ? 'opacity-100' : 'opacity-0 pointer-events-none'
            )}
        >
            {/* Fixed Sidebar */}
            <div className="hidden md:block h-full border-r border-white/10 bg-cosmic-dark/50 backdrop-blur-xl shrink-0">
                <Sidebar />
            </div>

            {/* Main Scrollable Content */}
            <main className="flex-1 h-full relative overflow-y-auto no-scrollbar" ref={scrollContainerRef}>

                {/* Mobile Header (visible only on small screens) */}
                <nav className="md:hidden fixed top-0 left-0 w-full p-6 flex justify-between items-center text-white mix-blend-difference z-50 pointer-events-none">
                    <h1 className="text-xl font-bold tracking-widest pointer-events-auto">PROJECT ONE</h1>
                </nav>

                <div
                    ref={contentRef}
                    className={clsx(
                        "relative",
                        selectedCosmosId
                            ? "w-full h-full flex flex-col"
                            : "pt-32 px-4 md:px-12 max-w-5xl mx-auto min-h-[200vh] pb-32"
                    )}
                >
                    {!selectedCosmosId && (
                        <header className="mb-12">
                            <h1 className="text-4xl md:text-6xl font-light tracking-tight text-white mb-4">
                                Manifest <span className="text-white/30">// 001</span>
                            </h1>
                            <p className="text-lg text-white/50 max-w-2xl">
                                Define the structural constants of your world.
                                From here, the architecture emerges.
                            </p>
                        </header>
                    )}

                    {/* View Switcher */}
                    {selectedCosmosId ? (
                        <CosmosCanvas />
                    ) : activeView === 'COSMOS' ? (
                        <CosmosOverview />
                    ) : activeView === 'SPECIES' ? (
                        <SpeciesView />
                    ) : activeView === 'WIKI' ? (
                        <LoreWiki />
                    ) : activeView === 'WORLDS' ? (
                        <WorldsView />
                    ) : activeView === 'MARKETPLACE' ? (
                        <MarketplaceHub />
                    ) : activeView === 'SETTINGS' ? (
                        <SettingsView />
                    ) : (
                        children
                    )}

                    {!selectedCosmosId && (
                        <footer className="mt-32 pt-12 border-t border-white/10 text-white/20 text-sm">
                            Project One System // v0.1.0
                        </footer>
                    )}
                </div>
            </main>
        </div>
    );
};
