export const CanvasFallback = () => {
    return (
        <div className="absolute inset-0 z-0 bg-cosmic-dark overflow-hidden">
            {/* Fallback when WebGL/3D fails */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_50%,rgba(60,60,80,0.2),transparent)]" />
        </div>
    );
};
