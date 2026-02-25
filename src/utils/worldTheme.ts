import type { SurfaceType, ModifierType, ModifierDensity } from '../store/useStore';

export const hatch = (color: string, angle = -45, gap = 8, width = 1) =>
    `repeating-linear-gradient(${angle}deg,transparent,transparent ${gap}px,${color} ${gap}px,${color} ${gap + width}px)`;

export const crosshatch = (color: string, gap = 10, width = 0.5) =>
    `${hatch(color, 45, gap, width)},${hatch(color, -45, gap, width)}`;

export interface SurfaceTheme {
    land: string;
    modColor: Record<ModifierType, string>;
    modHatch: Record<ModifierType, string>;
    bg: string;
    stroke: string;
    grid: string;
    oceanDeep: string;
    oceanShallow: string;
}

function hexToRgb(hex: string): [number, number, number] {
    const h = hex.replace('#', '');
    return [
        parseInt(h.substring(0, 2), 16),
        parseInt(h.substring(2, 4), 16),
        parseInt(h.substring(4, 6), 16),
    ];
}

function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function darkenHex(hex: string, factor: number): string {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r * factor, g * factor, b * factor);
}

function blendHex(a: string, b: string, weightA: number): string {
    const [ar, ag, ab] = hexToRgb(a);
    const [br, bg, bb] = hexToRgb(b);
    const w = weightA;
    return rgbToHex(ar * w + br * (1 - w), ag * w + bg * (1 - w), ab * w + bb * (1 - w));
}

export const DENSITY_OPACITY: Record<ModifierDensity, number> = {
    light: 0.40,
    medium: 0.55,
    dense: 0.72,
};

export const SURFACE_THEMES: Record<SurfaceType, SurfaceTheme> = {
    rocky: {
        land: '#c8bfa8',
        modColor: { forest: '#8a9a5b', mountain: '#9a8c98', wetland: '#6a8a7a', lake: '#778da9' },
        modHatch: {
            forest: 'none',
            mountain: hatch('rgba(58,53,47,0.04)', 45, 12, 1),
            wetland: hatch('rgba(58,53,47,0.05)', 0, 8, 1),
            lake: hatch('rgba(58,53,47,0.07)'),
        },
        bg: '#908070', stroke: '#3a352f', grid: '#c8bfa8',
        oceanDeep: '#685848', oceanShallow: '#a89888',
    },
    lava: {
        land: '#a89080',
        modColor: { forest: '#9a8070', mountain: '#786058', wetland: '#7a7060', lake: '#c86040' },
        modHatch: {
            forest: hatch('rgba(100,50,20,0.05)', 30, 14, 1),
            mountain: crosshatch('rgba(80,30,10,0.06)', 10, 0.5),
            wetland: hatch('rgba(100,50,20,0.04)', 0, 10, 1),
            lake: `${hatch('rgba(100,30,10,0.09)', -45, 6, 1)},${hatch('rgba(100,30,10,0.04)', 45, 10, 1)}`,
        },
        bg: '#2a1208', stroke: '#e08050', grid: '#803820',
        oceanDeep: '#180604', oceanShallow: '#5a2818',
    },
    ice: {
        land: '#b8c8d4',
        modColor: { forest: '#8aacb0', mountain: '#7898a8', wetland: '#7a9aa0', lake: '#6088a8' },
        modHatch: {
            forest: hatch('rgba(40,70,90,0.04)', 60, 14, 1),
            mountain: crosshatch('rgba(40,70,90,0.05)', 12, 0.5),
            wetland: hatch('rgba(40,70,90,0.04)', 0, 10, 1),
            lake: `${crosshatch('rgba(40,70,90,0.07)', 8, 0.8)},${hatch('rgba(40,70,90,0.04)', -45, 6, 1)}`,
        },
        bg: '#c0d8e8', stroke: '#3a5868', grid: '#3a5868',
        oceanDeep: '#90a8c0', oceanShallow: '#a8c0d8',
    },
    ocean: {
        land: '#a0b8b8',
        modColor: { forest: '#6aaa90', mountain: '#7090a0', wetland: '#5a9a88', lake: '#5880a8' },
        modHatch: {
            forest: hatch('rgba(30,60,80,0.05)', -45, 8, 1),
            mountain: `${hatch('rgba(30,60,80,0.06)', -45, 7, 1)},${hatch('rgba(30,60,80,0.03)', 45, 12, 1)}`,
            wetland: hatch('rgba(30,60,80,0.05)', 0, 8, 1),
            lake: `${hatch('rgba(30,60,80,0.10)', -45, 5, 1)},${hatch('rgba(30,60,80,0.05)', 45, 8, 1)}`,
        },
        bg: '#1e3a5a', stroke: '#88c0d8', grid: '#2a5070',
        oceanDeep: '#0e2238', oceanShallow: '#2e5878',
    },
    sand: {
        land: '#d0c0a0',
        modColor: { forest: '#8a9058', mountain: '#b08048', wetland: '#7a8a58', lake: '#6aa898' },
        modHatch: {
            forest: hatch('rgba(80,60,20,0.03)', 20, 16, 1),
            mountain: hatch('rgba(80,60,20,0.06)', 30, 10, 1),
            wetland: hatch('rgba(80,60,20,0.04)', 0, 10, 1),
            lake: hatch('rgba(40,70,60,0.07)', -45, 7, 1),
        },
        bg: '#d8c498', stroke: '#5a4828', grid: '#5a4828',
        oceanDeep: '#b8a478', oceanShallow: '#c8b488',
    },
    metal: {
        land: '#b0b0b8',
        modColor: { forest: '#708870', mountain: '#787888', wetland: '#608078', lake: '#6878a0' },
        modHatch: {
            forest: crosshatch('rgba(50,50,60,0.03)', 16, 0.5),
            mountain: crosshatch('rgba(50,50,60,0.07)', 8, 0.8),
            wetland: hatch('rgba(50,50,60,0.04)', 0, 10, 0.5),
            lake: `${crosshatch('rgba(50,50,60,0.06)', 7, 0.8)},${hatch('rgba(50,50,60,0.03)', -45, 6, 1)}`,
        },
        bg: '#505860', stroke: '#b8c0c8', grid: '#788090',
        oceanDeep: '#383e48', oceanShallow: '#687078',
    },
    crystal: {
        land: '#b8b0c8',
        modColor: { forest: '#68a878', mountain: '#9878b0', wetland: '#5890a0', lake: '#6870b0' },
        modHatch: {
            forest: hatch('rgba(60,40,80,0.04)', 60, 14, 1),
            mountain: `${crosshatch('rgba(60,40,80,0.06)', 10, 0.5)},${hatch('rgba(60,40,80,0.02)', 0, 22, 1)}`,
            wetland: hatch('rgba(60,40,80,0.04)', 0, 10, 1),
            lake: `${crosshatch('rgba(60,40,80,0.07)', 7, 0.8)},${hatch('rgba(60,40,80,0.03)', -45, 5, 1)}`,
        },
        bg: '#382858', stroke: '#b898d8', grid: '#503870',
        oceanDeep: '#281840', oceanShallow: '#503870',
    },
    organic: {
        land: '#a8b898',
        modColor: { forest: '#68a858', mountain: '#808068', wetland: '#589878', lake: '#588880' },
        modHatch: {
            forest: `${hatch('rgba(30,60,20,0.04)', 20, 12, 1)},${hatch('rgba(30,60,20,0.02)', -50, 18, 1)}`,
            mountain: hatch('rgba(30,60,20,0.04)', 30, 12, 1),
            wetland: hatch('rgba(30,60,20,0.04)', 0, 10, 1),
            lake: `${hatch('rgba(30,60,20,0.07)', -45, 6, 1)},${hatch('rgba(30,60,20,0.03)', 30, 10, 1)}`,
        },
        bg: '#1e3818', stroke: '#90c080', grid: '#2e4828',
        oceanDeep: '#102810', oceanShallow: '#2e4828',
    },
    gaseous: {
        land: '#c8c0a8',
        modColor: { forest: '#a0a868', mountain: '#887898', wetland: '#808868', lake: '#6878a0' },
        modHatch: {
            forest: hatch('rgba(70,60,30,0.03)', 10, 16, 1),
            mountain: hatch('rgba(70,60,30,0.05)', 45, 10, 1),
            wetland: hatch('rgba(70,60,30,0.04)', 0, 10, 1),
            lake: `${hatch('rgba(40,50,70,0.07)', -45, 6, 1)},${hatch('rgba(40,50,70,0.03)', 30, 10, 1)}`,
        },
        bg: '#d8c898', stroke: '#504830', grid: '#504830',
        oceanDeep: '#b8a870', oceanShallow: '#c8b880',
    },
};
