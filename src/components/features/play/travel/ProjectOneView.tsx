import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Home, MapPin, Users, type LucideIcon } from 'lucide-react';

export interface ProjectOnePlaceSlide {
    id: string;
    title: string;
    cosmosLabel?: string;
    planetLabel?: string;
    tone?:
        | 'oceanic'
        | 'forest'
        | 'mountain'
        | 'wetland'
        | 'desert'
        | 'volcanic'
        | 'ice'
        | 'metallic'
        | 'void'
        | 'temperate';
}

interface ProjectOneViewProps {
    places: ProjectOnePlaceSlide[];
    selectedPlaceId?: string;
    onSelectPlace: (placeId: string) => void;
    isExiting?: boolean;
}

type ProjectOneQuickAction = 'start' | 'places' | 'community';

const QUICK_ACTIONS: Array<{ id: ProjectOneQuickAction; label: string; Icon: LucideIcon }> = [
    { id: 'start', label: 'Start', Icon: Home },
    { id: 'places', label: 'Places', Icon: MapPin },
    { id: 'community', label: 'Community', Icon: Users },
];

const CARD_TINT_BY_BIOME: Record<NonNullable<ProjectOnePlaceSlide['tone']>, [string, string]> = {
    oceanic: ['rgba(10,22,34,0.92)', 'rgba(5,10,18,0.96)'],
    forest: ['rgba(15,29,20,0.92)', 'rgba(6,11,8,0.96)'],
    mountain: ['rgba(24,24,31,0.92)', 'rgba(10,10,14,0.96)'],
    wetland: ['rgba(16,32,29,0.92)', 'rgba(7,13,12,0.96)'],
    desert: ['rgba(29,23,16,0.92)', 'rgba(10,8,6,0.96)'],
    volcanic: ['rgba(36,17,13,0.92)', 'rgba(17,7,6,0.96)'],
    ice: ['rgba(17,26,36,0.92)', 'rgba(7,11,18,0.96)'],
    metallic: ['rgba(23,25,37,0.92)', 'rgba(9,10,18,0.96)'],
    void: ['rgba(19,15,31,0.92)', 'rgba(7,5,15,0.96)'],
    temperate: ['rgba(16,21,30,0.92)', 'rgba(6,8,15,0.96)'],
};

export const ProjectOneView = ({ places, selectedPlaceId, onSelectPlace, isExiting = false }: ProjectOneViewProps) => {
    const sliderRef = useRef<HTMLDivElement>(null);
    const particlesCanvasRef = useRef<HTMLCanvasElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [activeQuickAction, setActiveQuickAction] = useState<ProjectOneQuickAction>('places');

    useEffect(() => {
        const el = sliderRef.current;
        if (!el) return;

        const updateButtons = () => {
            const epsilon = 4;
            setCanScrollLeft(el.scrollLeft > epsilon);
            setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - epsilon);
        };

        updateButtons();
        el.addEventListener('scroll', updateButtons, { passive: true });
        window.addEventListener('resize', updateButtons);

        return () => {
            el.removeEventListener('scroll', updateButtons);
            window.removeEventListener('resize', updateButtons);
        };
    }, [places.length]);

    useEffect(() => {
        const canvas = particlesCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let raf = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let viewportWidth = window.innerWidth;
        let viewportHeight = window.innerHeight;

        type Particle = {
            x: number;
            y: number;
            vx: number;
            vy: number;
            r: number;
            phase: number;
            twinkle: number;
        };
        type Star = {
            x: number;
            y: number;
            r: number;
            alpha: number;
            phase: number;
        };

        const particles: Particle[] = [];
        const stars: Star[] = [];

        const randomParticle = (w: number, h: number): Particle => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.32,
            vy: (Math.random() - 0.5) * 0.32,
            r: 0.6 + Math.random() * 1.6,
            phase: Math.random() * Math.PI * 2,
            twinkle: 0.35 + Math.random() * 0.65,
        });
        const randomStar = (w: number, h: number): Star => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.4 + Math.random() * 1.2,
            alpha: 0.08 + Math.random() * 0.2,
            phase: Math.random() * Math.PI * 2,
        });

        const resize = () => {
            viewportWidth = window.innerWidth;
            viewportHeight = window.innerHeight;
            canvas.width = Math.max(1, Math.floor(viewportWidth * dpr));
            canvas.height = Math.max(1, Math.floor(viewportHeight * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const particleCount = Math.max(120, Math.min(260, Math.floor((viewportWidth * viewportHeight) / 14000)));
            const starCount = Math.max(90, Math.min(220, Math.floor((viewportWidth * viewportHeight) / 19000)));

            particles.length = 0;
            for (let i = 0; i < particleCount; i++) {
                particles.push(randomParticle(viewportWidth, viewportHeight));
            }
            stars.length = 0;
            for (let i = 0; i < starCount; i++) {
                stars.push(randomStar(viewportWidth, viewportHeight));
            }
        };

        const step = () => {
            ctx.clearRect(0, 0, viewportWidth, viewportHeight);

            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                s.phase += 0.01;
                const alpha = s.alpha + Math.sin(s.phase) * 0.04;
                ctx.beginPath();
                ctx.fillStyle = `rgba(155, 218, 255, ${Math.max(0.04, alpha).toFixed(3)})`;
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.phase += 0.02 + p.twinkle * 0.006;

                if (p.x < -24) p.x = viewportWidth + 24;
                if (p.x > viewportWidth + 24) p.x = -24;
                if (p.y < -24) p.y = viewportHeight + 24;
                if (p.y > viewportHeight + 24) p.y = -24;

                const alpha = 0.11 + (Math.sin(p.phase) * 0.5 + 0.5) * 0.28;
                ctx.beginPath();
                ctx.fillStyle = `rgba(130, 210, 255, ${alpha.toFixed(3)})`;
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }

            raf = window.requestAnimationFrame(step);
        };

        resize();
        step();
        window.addEventListener('resize', resize);

        return () => {
            window.cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, []);

    const scrollSlider = (direction: 'left' | 'right') => {
        const el = sliderRef.current;
        if (!el) return;
        const delta = el.clientWidth * 0.82;
        el.scrollBy({ left: direction === 'left' ? -delta : delta, behavior: 'smooth' });
    };

    return (
        <div className="fixed inset-0 bg-cosmic-dark">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(120,180,255,0.18),transparent_52%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,12,22,0.55),rgba(2,4,8,0.92))]" />
            <canvas ref={particlesCanvasRef} className="absolute inset-0 z-[1] w-full h-full block pointer-events-none" />

            <div
                className={clsx(
                    'relative z-10 w-full pt-28 transition-all duration-500 ease-out',
                    isExiting ? 'opacity-0 -translate-y-4 scale-[0.985]' : 'opacity-100 translate-y-0 scale-100',
                )}
            >
                <div className="w-full px-4 md:px-8">
                    <div className="mb-12 flex items-center justify-center gap-6">
                        {QUICK_ACTIONS.map(({ id, label, Icon }) => {
                            const active = activeQuickAction === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setActiveQuickAction(id)}
                                    className={clsx(
                                        'w-14 h-14 rounded-full border border-solid border-white transition-all flex items-center justify-center bg-transparent',
                                        active
                                            ? 'text-white'
                                            : 'text-white/85 hover:text-white',
                                    )}
                                    aria-label={label}
                                    title={label}
                                >
                                    <Icon size={18} />
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 z-[9] w-14 bg-[#060910]/96" />
                        <div className="pointer-events-none absolute inset-y-0 right-0 z-[9] w-14 bg-[#060910]/96" />

                        <button
                            type="button"
                            onClick={() => scrollSlider('left')}
                            disabled={!canScrollLeft}
                            className={clsx(
                                'absolute left-2 top-1/2 -translate-y-1/2 z-30 h-12 w-12 rounded-full border transition-all',
                                canScrollLeft
                                    ? 'border-white/20 bg-white/60 text-black/90 hover:bg-white/60'
                                    : 'border-white/15 bg-white/30 text-black/40 cursor-not-allowed',
                            )}
                            aria-label="Vorherige Places"
                        >
                            ‹
                        </button>

                        <button
                            type="button"
                            onClick={() => scrollSlider('right')}
                            disabled={!canScrollRight}
                            className={clsx(
                                'absolute right-2 top-1/2 -translate-y-1/2 z-30 h-12 w-12 rounded-full border transition-all',
                                canScrollRight
                                    ? 'border-white/20 bg-white/60 text-black/90 hover:bg-white/60'
                                    : 'border-white/15 bg-white/30 text-black/40 cursor-not-allowed',
                            )}
                            aria-label="Nächste Places"
                        >
                            ›
                        </button>

                        <div className="pointer-events-none absolute inset-y-0 left-14 z-10 w-24 bg-gradient-to-r from-[#060910]/95 to-transparent" />
                        <div className="pointer-events-none absolute inset-y-0 right-14 z-10 w-24 bg-gradient-to-l from-[#060910]/95 to-transparent" />

                        <div
                            ref={sliderRef}
                            className="w-full overflow-x-auto pb-2 pr-14 pl-14 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                        >
                        <div className="flex items-stretch gap-3 min-w-max pr-6">
                            {places.map((place) => {
                                const active = selectedPlaceId === place.id;
                                const [start, end] = CARD_TINT_BY_BIOME[place.tone ?? 'temperate'];
                                return (
                                    <button
                                        key={place.id}
                                        onClick={() => onSelectPlace(place.id)}
                                        style={{ backgroundImage: `linear-gradient(to bottom, ${start}, ${end})` }}
                                        className={clsx(
                                            'w-[200px] md:w-[240px] h-[320px] rounded-xl border p-4 text-left transition-all flex flex-col',
                                            'backdrop-blur-sm',
                                            active
                                                ? 'border-cyan-300/80 shadow-[0_0_24px_rgba(90,220,255,0.28)]'
                                                : 'border-white/20 hover:border-cyan-300/55 hover:bg-black/55',
                                        )}
                                    >
                                        <p className="text-[10px] uppercase tracking-[0.24em] text-cyan-200/80 mb-2">
                                            Place
                                        </p>
                                        <h3 className="text-lg uppercase tracking-[0.08em] text-white/95">
                                            {place.title}
                                        </h3>
                                        <div className="mt-auto pt-4 text-xs uppercase tracking-[0.2em] text-white/55">
                                            <p>{place.cosmosLabel ?? 'Unknown Cosmos'}</p>
                                            <p>{place.planetLabel ?? 'Unknown Planet'}</p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    </div>
                </div>
            </div>

            <div
                className={clsx(
                    'absolute inset-0 z-20 pointer-events-none bg-black transition-opacity duration-500',
                    isExiting ? 'opacity-35' : 'opacity-0',
                )}
            />
        </div>
    );
};
