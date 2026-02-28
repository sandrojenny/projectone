import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useStore } from '../../store/useStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const IntroOverlay = () => {
    const mode = useStore((state) => state.mode);
    const setMode = useStore((state) => state.setMode);
    const prefersReducedMotion = useReducedMotion();
    const containerRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLHeadingElement>(null);
    const lineRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (mode !== 'COSMIC' || prefersReducedMotion) return;

        const ctx = gsap.context(() => {
            gsap.fromTo(textRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out' });
            gsap.fromTo(lineRef.current, { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 1, delay: 0.4, ease: 'power2.out' });
        }, containerRef);

        return () => ctx.revert();
    }, [mode, prefersReducedMotion]);

    // Auto-advance to MANIFEST after 4s if user doesn't click (avoids black screen confusion)
    useEffect(() => {
        if (mode !== 'COSMIC') return;
        const t = setTimeout(() => setMode('MANIFEST'), 4000);
        return () => clearTimeout(t);
    }, [mode, setMode]);

    if (mode !== 'COSMIC') return null;

    return (
        <div
            ref={containerRef}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center text-white p-6 cursor-pointer"
            onClick={() => setMode('MANIFEST')}
        >
            <div className="flex flex-col items-center space-y-4">
                <h1
                    ref={textRef}
                    className="text-base md:text-lg font-bold tracking-[0.4em] uppercase text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                >
                    Click to Enter Protocol
                </h1>
                <div
                    ref={lineRef}
                    className="w-px h-16 bg-gradient-to-b from-transparent via-white to-transparent origin-center"
                />
            </div>

            {/* Cinematic Borders */}
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-black to-transparent pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-black to-transparent pointer-events-none" />
        </div>
    );
};
