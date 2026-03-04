import { useEffect, useMemo, useRef, useState } from 'react';
import {
    useStore,
    type MainCharacterRole,
    type MainCharacterTemperament,
} from '../../../../store/useStore';
import { clsx } from 'clsx';

const ROLE_OPTIONS: Array<{ value: MainCharacterRole; label: string }> = [
    { value: 'captain', label: 'Captain' },
    { value: 'scout', label: 'Scout' },
    { value: 'engineer', label: 'Engineer' },
    { value: 'diplomat', label: 'Diplomat' },
    { value: 'scientist', label: 'Scientist' },
];

const TEMPERAMENT_OPTIONS: Array<{ value: MainCharacterTemperament; label: string }> = [
    { value: 'calm', label: 'Calm' },
    { value: 'bold', label: 'Bold' },
    { value: 'curious', label: 'Curious' },
    { value: 'stoic', label: 'Stoic' },
    { value: 'chaotic', label: 'Chaotic' },
];

interface CharacterViewProps {
    entranceNonce: number;
}

export const CharacterView = ({ entranceNonce }: CharacterViewProps) => {
    const characterList = useStore((s) => s.characterList);
    const tribe = useStore((s) => s.tribe);
    const mainCharacter = useStore((s) => s.mainCharacter);
    const setMainCharacter = useStore((s) => s.setMainCharacter);
    const bokehCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isEntering, setIsEntering] = useState(true);

    const previewColor = useMemo(
        () => `hsl(${mainCharacter.avatarHue} 78% 58%)`,
        [mainCharacter.avatarHue],
    );

    useEffect(() => {
        setIsEntering(true);
        const frame = window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => setIsEntering(false));
        });
        return () => window.cancelAnimationFrame(frame);
    }, [entranceNonce]);

    useEffect(() => {
        const canvas = bokehCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let raf = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let viewportWidth = window.innerWidth;
        let viewportHeight = window.innerHeight;
        let lastTime = 0;

        type BokehBlob = {
            x: number;
            y: number;
            r: number;
            hue: number;
            alpha: number;
            vx: number;
            vy: number;
            phase: number;
            blur: number;
            isBlurred: boolean;
        };

        const blobs: BokehBlob[] = [];

        const randomBlob = (w: number, h: number): BokehBlob => {
            const isBlurred = Math.random() < 0.65;
            return {
                x: Math.random() * w,
                y: Math.random() * h,
                r: isBlurred ? 24 + Math.random() * 88 : 6 + Math.random() * 26,
                hue: 190 + Math.random() * 80,
                alpha: isBlurred ? 0.05 + Math.random() * 0.12 : 0.06 + Math.random() * 0.16,
                vx: (Math.random() - 0.5) * 0.7,
                vy: (Math.random() - 0.5) * 0.7,
                phase: Math.random() * Math.PI * 2,
                blur: isBlurred ? 14 + Math.random() * 40 : 0,
                isBlurred,
            };
        };

        const resize = () => {
            viewportWidth = window.innerWidth;
            viewportHeight = window.innerHeight;
            canvas.width = Math.max(1, Math.floor(viewportWidth * dpr));
            canvas.height = Math.max(1, Math.floor(viewportHeight * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const blobCount = Math.max(26, Math.min(56, Math.floor((viewportWidth * viewportHeight) / 38000)));
            blobs.length = 0;
            for (let i = 0; i < blobCount; i++) blobs.push(randomBlob(viewportWidth, viewportHeight));
        };

        const step = (now: number) => {
            if (!lastTime) lastTime = now;
            const dt = Math.min((now - lastTime) / 16.6667, 2.5);
            lastTime = now;
            ctx.clearRect(0, 0, viewportWidth, viewportHeight);
            ctx.globalCompositeOperation = 'lighter';

            for (let i = 0; i < blobs.length; i++) {
                const b = blobs[i];
                const driftX = Math.sin(b.phase * 0.95 + i * 0.17) * 0.2;
                const driftY = Math.cos(b.phase * 0.72 + i * 0.11) * 0.16;
                b.x += (b.vx + driftX) * dt;
                b.y += (b.vy + driftY) * dt;
                b.phase += (0.03 + Math.random() * 0.012) * dt;

                if (b.x < -b.r) b.x = viewportWidth + b.r;
                if (b.x > viewportWidth + b.r) b.x = -b.r;
                if (b.y < -b.r) b.y = viewportHeight + b.r;
                if (b.y > viewportHeight + b.r) b.y = -b.r;

                const pulse = 0.8 + (Math.sin(b.phase) * 0.5 + 0.5) * 0.35;
                const alpha = Math.max(0.03, b.alpha * pulse);

                const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
                grad.addColorStop(0, `hsla(${b.hue}, 90%, 70%, ${alpha})`);
                grad.addColorStop(0.45, `hsla(${b.hue}, 85%, 60%, ${alpha * 0.55})`);
                grad.addColorStop(1, `hsla(${b.hue}, 80%, 40%, 0)`);

                ctx.save();
                if (b.isBlurred) {
                    ctx.filter = `blur(${b.blur}px)`;
                }
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.fill();

                if (!b.isBlurred) {
                    ctx.fillStyle = `hsla(${b.hue}, 95%, 78%, ${Math.min(0.4, alpha + 0.08)})`;
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, Math.max(1, b.r * 0.18), 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            ctx.globalCompositeOperation = 'source-over';
            raf = window.requestAnimationFrame(step);
        };

        resize();
        raf = window.requestAnimationFrame(step);
        window.addEventListener('resize', resize);

        return () => {
            window.cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-cosmic-dark">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(145,190,255,0.14),transparent_55%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,12,22,0.6),rgba(2,4,8,0.92))]" />
            <canvas ref={bokehCanvasRef} className="absolute inset-0 z-[1] w-full h-full block pointer-events-none" />

            <div
                className={clsx(
                    'relative z-10 h-full w-full flex items-center justify-center p-6 md:p-8 transition-all duration-500 ease-out',
                    isEntering ? 'opacity-0 translate-y-4 scale-[0.99]' : 'opacity-100 translate-y-0 scale-100',
                )}
            >
                <div className="w-full max-w-5xl rounded-2xl border border-white/15 bg-black/30 backdrop-blur-md p-6 md:p-8">
                    <p className="text-[11px] uppercase tracking-[0.34em] text-cyan-200/70 mb-3">Profile</p>
                    <h2 className="text-2xl md:text-3xl font-semibold tracking-[0.12em] uppercase text-white/95">
                        Haupt-Profil gestalten
                    </h2>

                    <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
                        <div className="rounded-xl border border-white/15 bg-black/35 p-5 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Name</span>
                                    <input
                                        value={mainCharacter.name}
                                        onChange={(e) => setMainCharacter({ name: e.target.value })}
                                        className="mt-2 w-full h-10 rounded-md border border-white/20 bg-black/40 px-3 text-sm text-white outline-none focus:border-cyan-300/60"
                                        placeholder="Name"
                                    />
                                </label>
                                <label className="block">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Herkunft</span>
                                    <input
                                        value={mainCharacter.origin}
                                        onChange={(e) => setMainCharacter({ origin: e.target.value })}
                                        className="mt-2 w-full h-10 rounded-md border border-white/20 bg-black/40 px-3 text-sm text-white outline-none focus:border-cyan-300/60"
                                        placeholder="Origin"
                                    />
                                </label>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Rolle</span>
                                    <select
                                        value={mainCharacter.role}
                                        onChange={(e) => setMainCharacter({ role: e.target.value as MainCharacterRole })}
                                        className="mt-2 w-full h-10 rounded-md border border-white/20 bg-black/40 px-3 text-sm text-white outline-none focus:border-cyan-300/60"
                                    >
                                        {ROLE_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block">
                                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Temperament</span>
                                    <select
                                        value={mainCharacter.temperament}
                                        onChange={(e) => setMainCharacter({ temperament: e.target.value as MainCharacterTemperament })}
                                        className="mt-2 w-full h-10 rounded-md border border-white/20 bg-black/40 px-3 text-sm text-white outline-none focus:border-cyan-300/60"
                                    >
                                        {TEMPERAMENT_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <label className="block">
                                <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Aussehen-Farbe</span>
                                <input
                                    type="range"
                                    min={0}
                                    max={360}
                                    value={mainCharacter.avatarHue}
                                    onChange={(e) => setMainCharacter({ avatarHue: Number(e.target.value) })}
                                    className="mt-3 w-full accent-cyan-300"
                                />
                            </label>

                            <label className="block">
                                <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">Bio</span>
                                <textarea
                                    value={mainCharacter.bio}
                                    onChange={(e) => setMainCharacter({ bio: e.target.value })}
                                    rows={4}
                                    className="mt-2 w-full rounded-md border border-white/20 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-300/60 resize-none"
                                    placeholder="Kurzbeschreibung deines Haupt-Charakters"
                                />
                            </label>
                        </div>

                        <div className="rounded-xl border border-white/15 bg-black/35 p-5 flex flex-col">
                            <p className="text-[10px] uppercase tracking-[0.2em] text-white/55 mb-3">Live Preview</p>
                            <div className="rounded-xl border border-white/15 bg-black/40 p-4">
                                <div className="flex items-center gap-4">
                                    <div
                                        className="w-16 h-16 rounded-full border border-white/35 shadow-[0_0_14px_rgba(110,210,255,0.25)]"
                                        style={{ backgroundColor: previewColor }}
                                    />
                                    <div>
                                        <p className="text-lg uppercase tracking-[0.08em] text-white/95">{mainCharacter.name || 'Unnamed'}</p>
                                        <p className="text-xs uppercase tracking-[0.16em] text-cyan-200/75">
                                            {mainCharacter.role} · {mainCharacter.temperament}
                                        </p>
                                    </div>
                                </div>
                                <p className="mt-4 text-xs uppercase tracking-[0.14em] text-white/60">{mainCharacter.origin}</p>
                                <p className="mt-2 text-sm text-white/75 leading-relaxed">{mainCharacter.bio}</p>
                            </div>

                            <div className="mt-4 grid grid-cols-3 gap-3">
                                <div className="rounded-lg border border-white/15 bg-black/40 px-3 py-3">
                                    <p className="text-[9px] uppercase tracking-[0.16em] text-white/50">Crew</p>
                                    <p className="text-sm text-white/90">{characterList.length}</p>
                                </div>
                                <div className="rounded-lg border border-white/15 bg-black/40 px-3 py-3">
                                    <p className="text-[9px] uppercase tracking-[0.16em] text-white/50">Tribe</p>
                                    <p className="text-sm text-white/90">{tribe.name || 'Unnamed'}</p>
                                </div>
                                <div className="rounded-lg border border-white/15 bg-black/40 px-3 py-3">
                                    <p className="text-[9px] uppercase tracking-[0.16em] text-white/50">Focus</p>
                                    <p className="text-sm text-white/90">{tribe.focus}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
