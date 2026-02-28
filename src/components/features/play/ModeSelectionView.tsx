import { useStore } from '../../../store/useStore';

export const ModeSelectionView = () => {
    const setMode = useStore((s) => s.setMode);

    return (
        <div className="fixed inset-0 z-50 bg-cosmic-dark flex items-center justify-center p-8">
            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
                <button
                    onClick={() => setMode('PLAY')}
                    className="group rounded-3xl border border-white/20 bg-white/5 hover:bg-white/10 transition-all duration-300 p-12 text-left"
                >
                    <p className="text-white/50 text-sm tracking-[0.3em] uppercase">Mode</p>
                    <h2 className="text-5xl md:text-6xl font-light text-white mt-3 tracking-[0.08em]">PLAY</h2>
                    <p className="text-white/60 mt-6 text-sm md:text-base">
                        Betritt erschaffene Welten, reise durch Sektoren und starte dein Abenteuer.
                    </p>
                </button>

                <button
                    onClick={() => setMode('CREATE')}
                    className="group rounded-3xl border border-white/20 bg-white/5 hover:bg-white/10 transition-all duration-300 p-12 text-left"
                >
                    <p className="text-white/50 text-sm tracking-[0.3em] uppercase">Mode</p>
                    <h2 className="text-5xl md:text-6xl font-light text-white mt-3 tracking-[0.08em]">CREATE</h2>
                    <p className="text-white/60 mt-6 text-sm md:text-base">
                        Öffne den bisherigen Creator-Bereich und gestalte neue Systeme und Planeten.
                    </p>
                </button>
            </div>
        </div>
    );
};
