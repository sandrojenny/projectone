import { clsx } from 'clsx';
import { useState } from 'react';

export interface NavigatorOption {
    id: string;
    label: string;
}

interface TravelLayerNavigatorProps {
    cosmosOptions: NavigatorOption[];
    selectedCosmosId: string | null;
    onSelectCosmos: (id: string | null) => void;
    planetOptions: NavigatorOption[];
    selectedPlanetId?: string;
    onSelectPlanet: (id?: string) => void;
    placeOptions: NavigatorOption[];
    selectedPlaceId?: string;
    onSelectPlace: (id?: string) => void;
    onExplore: () => void;
}

interface RowProps {
    label: string;
    sub: string;
    value: string;
    options: NavigatorOption[];
    placeholder: string;
    onChange: (value: string) => void;
}

const NavigatorRow = ({ label, sub, value, options, placeholder, onChange }: RowProps) => {
    return (
        <div className="grid grid-cols-[72px_1fr] gap-2 items-center">
            <div className="text-right pr-1">
                <div className="text-[9px] uppercase tracking-[0.24em] text-red-300/85">{sub}</div>
                <div className="text-[10px] uppercase tracking-[0.24em] text-amber-100/85">{label}</div>
            </div>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="h-9 rounded-md border border-amber-300/45 bg-black/35 text-amber-100 text-xs uppercase tracking-[0.18em] px-3 outline-none focus:border-amber-200/85 focus:ring-2 focus:ring-amber-300/20"
            >
                <option value="">{placeholder}</option>
                {options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
};

export const TravelLayerNavigator = ({
    cosmosOptions,
    selectedCosmosId,
    onSelectCosmos,
    planetOptions,
    selectedPlanetId,
    onSelectPlanet,
    placeOptions,
    selectedPlaceId,
    onSelectPlace,
    onExplore,
}: TravelLayerNavigatorProps) => {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[80]">
            <div className="w-[560px] max-w-[94vw] rounded-xl border border-amber-400/35 bg-gradient-to-b from-[#1f0b08]/90 via-[#12090b]/90 to-[#0b0507]/90 shadow-[0_0_26px_rgba(255,110,64,0.2)] backdrop-blur-md px-3 py-3">
                <div className={clsx('flex items-center gap-2 px-1', collapsed ? '' : 'mb-2')}>
                    <span className="text-[10px] uppercase tracking-[0.28em] text-amber-200/80">Navigator</span>
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-400/90 shadow-[0_0_8px_rgba(255,80,80,0.9)]" />
                    <button
                        type="button"
                        onClick={() => setCollapsed((prev) => !prev)}
                        className="ml-auto h-7 min-w-[120px] rounded-md border border-white/20 bg-black/30 px-3 text-[10px] uppercase tracking-[0.2em] text-white/75 hover:text-white hover:border-amber-300/45 transition-all"
                    >
                        {collapsed ? 'Expand' : 'Collapse'}
                    </button>
                </div>

                {!collapsed && (
                    <>
                        <div className="space-y-2">
                            <NavigatorRow
                                label="Cosmos"
                                sub="00"
                                value={selectedCosmosId ?? ''}
                                options={cosmosOptions}
                                placeholder="Select Cosmos"
                                onChange={(v) => onSelectCosmos(v || null)}
                            />
                            <NavigatorRow
                                label="Planet"
                                sub="01"
                                value={selectedPlanetId ?? ''}
                                options={planetOptions}
                                placeholder="Select Planet"
                                onChange={(v) => onSelectPlanet(v || undefined)}
                            />
                            <NavigatorRow
                                label="Place"
                                sub="02"
                                value={selectedPlaceId ?? ''}
                                options={placeOptions}
                                placeholder="Select Place"
                                onChange={(v) => onSelectPlace(v || undefined)}
                            />
                        </div>

                        <button
                            onClick={onExplore}
                            className={clsx(
                                'mt-3 w-full h-10 rounded-md border text-xs uppercase tracking-[0.24em] transition-all',
                                'border-amber-300/70 bg-amber-300/18 text-amber-100 hover:bg-amber-300/28',
                                'shadow-[inset_0_0_0_1px_rgba(255,214,153,0.28),0_0_14px_rgba(255,158,81,0.2)]',
                            )}
                        >
                            Explore
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};
