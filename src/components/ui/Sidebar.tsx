import { useState } from 'react';
import { LayoutGrid, BookOpen, Settings, Orbit, ChevronLeft, ChevronRight, Circle, Store, Dna, Home, type LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { useStore } from '../../store/useStore';

const NavItem = ({
    icon: Icon,
    label,
    active = false,
    collapsed = false,
    onClick,
    isSubItem = false,
}: {
    icon: LucideIcon,
    label: string,
    active?: boolean,
    collapsed?: boolean,
    onClick?: () => void,
    isSubItem?: boolean,
}) => (
    <button
        onClick={onClick}
        title={collapsed ? label : undefined}
        className={clsx(
            "flex items-center gap-3 p-3 rounded-lg transition-all duration-200 group bg-transparent border-none outline-none shadow-none ring-0 focus:ring-0 focus:outline-none focus:shadow-none hover:ring-0 hover:outline-none hover:shadow-none active:ring-0 active:outline-none active:shadow-none",
            active ? "text-white" : "text-white/60 hover:text-white",
            collapsed ? "justify-center w-full" : "w-full",
            isSubItem && "pl-8"
        )}
    >
        <Icon size={18} className={clsx("transition-transform group-hover:scale-110", active && "text-blue-300", isSubItem && "opacity-80")} />
        {!collapsed && (
            <span className={clsx("font-medium tracking-wide whitespace-nowrap overflow-hidden transition-all duration-300 opacity-100", isSubItem ? "text-xs" : "text-sm")}>
                {label}
            </span>
        )}
    </button>
);

export const Sidebar = () => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const { activeView, setActiveView, setSelectedCosmos, setMode } = useStore();

    const handleNav = (view: Parameters<typeof setActiveView>[0]) => {
        setSelectedCosmos(null);
        setActiveView(view);
    };

    const handleBackToStartscreen = () => {
        setSelectedCosmos(null);
        setActiveView('DASHBOARD');
        setMode('MODE_SELECTION');
    };

    return (
        <aside
            className={clsx(
                "h-full flex flex-col justify-between py-8 transition-all duration-300 ease-in-out relative group/sidebar",
                isCollapsed ? "w-20" : "w-64"
            )}
        >
            {/* Toggle Button */}
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className={clsx(
                    "absolute -right-3 top-9 bg-black/50 backdrop-blur-md border border-white/10 rounded-full p-1 text-white/60 hover:text-white hover:bg-white/10 transition-all z-50 cursor-pointer outline-none",
                    "opacity-0 group-hover/sidebar:opacity-100 focus:opacity-100" // Only show on hover for cleaner look
                )}
            >
                {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>

            <div className="space-y-2">
                <div className={clsx("px-3 mb-8 transition-all duration-300 overflow-hidden", isCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto")}>
                    <h2 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em] whitespace-nowrap">Universe</h2>
                </div>

                <NavItem
                    icon={LayoutGrid}
                    label="Dashboard"
                    active={activeView === 'DASHBOARD'}
                    collapsed={isCollapsed}
                    onClick={() => handleNav('DASHBOARD')}
                />
                <div>
                    <NavItem
                        icon={Orbit}
                        label="Cosmos"
                        active={activeView === 'COSMOS'}
                        collapsed={isCollapsed}
                        onClick={() => handleNav('COSMOS')}
                    />
                    {!isCollapsed && (
                        <NavItem
                            icon={Circle}
                            label="Planets"
                            active={activeView === 'WORLDS'}
                            collapsed={false}
                            onClick={() => handleNav('WORLDS')}
                            isSubItem
                        />
                    )}
                </div>
                <NavItem
                    icon={Dna}
                    label="Species"
                    active={activeView === 'SPECIES'}
                    collapsed={isCollapsed}
                    onClick={() => handleNav('SPECIES')}
                />
                <NavItem
                    icon={BookOpen}
                    label="Stories"
                    active={activeView === 'WIKI'}
                    collapsed={isCollapsed}
                    onClick={() => handleNav('WIKI')}
                />
            </div>

            <div className="space-y-2">
                <div className="w-full h-px bg-white/10 my-4" />
                <NavItem
                    icon={Home}
                    label="Startscreen"
                    collapsed={isCollapsed}
                    onClick={handleBackToStartscreen}
                />
                <NavItem
                    icon={Store}
                    label="Marketplace"
                    active={activeView === 'MARKETPLACE'}
                    collapsed={isCollapsed}
                    onClick={() => handleNav('MARKETPLACE')}
                />
                <NavItem
                    icon={Settings}
                    label="System Config"
                    active={activeView === 'SETTINGS'}
                    collapsed={isCollapsed}
                    onClick={() => handleNav('SETTINGS')}
                />
            </div>
        </aside>
    );
};
