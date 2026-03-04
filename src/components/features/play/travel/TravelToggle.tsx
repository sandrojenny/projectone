import { clsx } from 'clsx';
import type { TravelViewMode } from '../../../../store/useStore';

interface TravelToggleProps {
    value: TravelViewMode;
    onChange: (mode: TravelViewMode) => void;
}

export const TravelToggle = ({ value, onChange }: TravelToggleProps) => {
    return (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-black/40 border border-white/15 rounded-full p-1 backdrop-blur-md">
            <button
                onClick={() => onChange('PROJECT_ONE')}
                className={clsx(
                    'px-5 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition-all',
                    value === 'PROJECT_ONE' ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white',
                )}
            >
                Project One
            </button>
            <button
                onClick={() => onChange('COCKPIT_3D')}
                className={clsx(
                    'px-5 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition-all',
                    value === 'COCKPIT_3D' ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white',
                )}
            >
                Cockpit
            </button>
            <button
                onClick={() => onChange('SHIP_ISO')}
                className={clsx(
                    'px-5 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition-all',
                    value === 'SHIP_ISO' ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white',
                )}
            >
                Home
            </button>
            <button
                onClick={() => onChange('CHARACTER')}
                className={clsx(
                    'px-5 py-2 rounded-full text-xs uppercase tracking-[0.2em] transition-all',
                    value === 'CHARACTER' ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white',
                )}
            >
                Profile
            </button>
        </div>
    );
};
