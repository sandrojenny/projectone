import React from 'react';
import { clsx } from 'clsx';

interface GlassPanelProps {
    children: React.ReactNode;
    className?: string;
    intensity?: 'low' | 'medium' | 'high';
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
    children,
    className,
    intensity = 'medium'
}) => {
    const intensityStyles = {
        low: 'bg-white/5 backdrop-blur-sm border-white/5',
        medium: 'bg-white/10 backdrop-blur-md border-white/10',
        high: 'bg-white/20 backdrop-blur-lg border-white/20'
    };

    return (
        <div
            className={clsx(
                "rounded-2xl border transition-all duration-300",
                intensityStyles[intensity],
                "hover:bg-white/15 hover:border-white/20", // Subtle interaction
                className
            )}
        >
            {children}
        </div>
    );
};
