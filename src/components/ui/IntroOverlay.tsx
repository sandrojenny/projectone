import { useStore } from '../../store/useStore';

export const IntroOverlay = () => {
    const mode = useStore((state) => state.mode);
    const setMode = useStore((state) => state.setMode);

    if (mode !== 'COSMIC') return null;

    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center text-white p-6 cursor-pointer"
            onClick={() => setMode('MANIFEST')}
        >
            <div className="animate-pulse flex flex-col items-center space-y-4">
                <h1 className="text-sm font-bold tracking-[0.5em] uppercase opacity-70">
                    Click to Enter Protocol
                </h1>
                <div className="w-px h-16 bg-gradient-to-b from-transparent via-white to-transparent" />
            </div>

            {/* Cinematic Borders */}
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-black to-transparent pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-black to-transparent pointer-events-none" />
        </div>
    );
};
