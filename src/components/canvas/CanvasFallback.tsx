

export const CanvasFallback = () => {
    return (
        <div className="absolute inset-0 z-0 bg-cosmic-dark flex items-center justify-center overflow-hidden">
            {/* Static decorative background for when 3D fails */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-700 via-gray-900 to-black" />
            <div className="static-stars absolute inset-0 opacity-50" style={{ background: 'url(/stars-bg.png)' }} />
            {/* Note: In a real app we'd need this asset or a CSS generated starfield */}
        </div>
    );
};
