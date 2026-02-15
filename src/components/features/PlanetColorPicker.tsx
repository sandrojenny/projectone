import React, { useState, useEffect, useRef, useCallback } from 'react';

interface PlanetColorPickerProps {
    color: string;
    onChange: (color: string) => void;
}

// Helper: HSV to Hex
const hsvToHex = (h: number, s: number, v: number) => {
    let r: number, g: number, b: number;
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i % 6) {
        case 0: r = v, g = t, b = p; break;
        case 1: r = q, g = v, b = p; break;
        case 2: r = p, g = v, b = t; break;
        case 3: r = p, g = q, b = v; break;
        case 4: r = t, g = p, b = v; break;
        case 5: r = v, g = p, b = q; break;
        default: r = 0, g = 0, b = 0; break;
    }
    const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
};

// Helper: Hex to HSV
const hexToHsv = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = (max === 0 ? 0 : d / max);
    const v = max;
    if (max !== min) {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h, s, v };
};

export const PlanetColorPicker: React.FC<PlanetColorPickerProps> = ({ color, onChange }) => {
    const [hsv, setHsv] = useState(() => hexToHsv(color));
    const containerRef = useRef<HTMLDivElement>(null);
    const svRef = useRef<HTMLDivElement>(null);
    const [isDraggingHue, setIsDraggingHue] = useState(false);
    const [isDraggingSV, setIsDraggingSV] = useState(false);

    useEffect(() => {
        const newHsv = hexToHsv(color);
        if (hsvToHex(newHsv.h, newHsv.s, newHsv.v) !== color.toUpperCase()) {
            setHsv(newHsv);
        }
    }, [color]);

    const handleHueMove = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const angle = Math.atan2(e.clientY - center.y, e.clientX - center.x);
        let h = (angle * 180 / Math.PI + 360) % 360 / 360;
        const newHex = hsvToHex(h, hsv.s, hsv.v);
        setHsv(prev => ({ ...prev, h }));
        onChange(newHex);
    }, [hsv.s, hsv.v, onChange]);

    const handleSVMove = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!svRef.current) return;
        const rect = svRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
        const newHex = hsvToHex(hsv.h, x, y);
        setHsv(prev => ({ ...prev, s: x, v: y }));
        onChange(newHex);
    }, [hsv.h, onChange]);

    useEffect(() => {
        const onMouseMove = (e: MouseEvent) => {
            if (isDraggingHue) handleHueMove(e);
            if (isDraggingSV) handleSVMove(e);
        };
        const onMouseUp = () => {
            setIsDraggingHue(false);
            setIsDraggingSV(false);
        };
        if (isDraggingHue || isDraggingSV) {
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, [isDraggingHue, isDraggingSV, handleHueMove, handleSVMove]);

    const rgb = (() => {
        const res = hsvToHex(hsv.h, hsv.s, hsv.v);
        const r = parseInt(res.slice(1, 3), 16);
        const g = parseInt(res.slice(3, 5), 16);
        const b = parseInt(res.slice(5, 7), 16);
        return { r, g, b };
    })();

    const hueColor = hsvToHex(hsv.h, 1, 1);

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500 select-none">
            <div ref={containerRef} className="relative aspect-square w-full flex items-center justify-center p-2">
                <div
                    className="absolute inset-0 rounded-full border-[10px] border-transparent cursor-pointer"
                    style={{
                        background: 'conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red) border-box',
                        WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
                        WebkitMaskComposite: 'destination-out',
                        maskComposite: 'exclude'
                    }}
                    onMouseDown={(e) => { setIsDraggingHue(true); handleHueMove(e); }}
                />

                <div
                    ref={svRef}
                    className="relative w-3/4 h-3/4 rounded-full overflow-hidden shadow-inner flex items-center justify-center cursor-crosshair"
                    style={{
                        background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)`,
                        backgroundColor: hueColor
                    }}
                    onMouseDown={(e) => { setIsDraggingSV(true); handleSVMove(e); }}
                >
                    <div
                        className="absolute w-3 h-3 rounded-full border-2 border-white shadow-md pointer-events-none"
                        style={{
                            left: `${hsv.s * 100}%`,
                            bottom: `${hsv.v * 100}%`,
                            transform: 'translate(-50%, 50%)'
                        }}
                    />
                </div>

                <div
                    className="absolute w-4 h-4 rounded-full border-2 border-white shadow-lg z-10 pointer-events-none"
                    style={{
                        left: `${50 + 44 * Math.cos(hsv.h * 2 * Math.PI)}%`,
                        top: `${50 + 44 * Math.sin(hsv.h * 2 * Math.PI)}%`,
                        backgroundColor: hueColor,
                        transform: 'translate(-50%, -50%)'
                    }}
                />
            </div>

            <div className="space-y-3">
                <div className="h-1.5 w-full rounded-full relative overflow-hidden bg-white/5 border border-white/5"
                    style={{ background: `linear-gradient(90deg, transparent, ${color})` }}>
                </div>

                <div className="grid grid-cols-4 gap-2">
                    <div className="col-span-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 px-1 text-center font-mono text-[8px] text-white/60">
                            {hsvToHex(hsv.h, hsv.s, hsv.v).replace('#', '')}
                        </div>
                        <span className="text-[7px] text-white/20 uppercase font-bold">Hex</span>
                    </div>
                    {['R', 'G', 'B'].map((label) => (
                        <div key={label} className="col-span-1 flex flex-col items-center gap-1">
                            <div className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 px-1 text-center font-mono text-[8px] text-white/60">
                                {label === 'R' ? rgb.r : label === 'G' ? rgb.g : rgb.b}
                            </div>
                            <span className="text-[7px] text-white/20 uppercase font-bold">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            <p className="text-[7px] text-white/10 text-center tracking-widest uppercase font-bold">
                Dynamic Manifest Engine v2.4
            </p>
        </div>
    );
};
