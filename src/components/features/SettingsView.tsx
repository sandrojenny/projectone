import React from 'react';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { ReviewTool } from './ReviewTool';
import { Settings, User } from 'lucide-react';

export const SettingsView: React.FC = () => {
    const { userProfile } = useStore();

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <header className="mb-8">
                <h2 className="text-2xl font-light text-white mb-2 flex items-center gap-3">
                    <Settings size={28} className="text-white/60" />
                    System Config
                </h2>
                <p className="text-white/40">Einstellungen und Creator-Tools.</p>
            </header>

            <GlassPanel className="p-6">
                <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
                    <User size={20} />
                    Creator-Profil
                </h3>
                <div className="flex gap-6 text-sm">
                    <div>
                        <span className="text-white/40">Tier:</span>
                        <span className="ml-2 text-white font-medium">{userProfile.tier}</span>
                    </div>
                    <div>
                        <span className="text-white/40">Veröffentlichte Welten:</span>
                        <span className="ml-2 text-white">{userProfile.publishedWorlds.length}</span>
                    </div>
                    <div>
                        <span className="text-white/40">Pro-Abo:</span>
                        <span className="ml-2 text-white">{userProfile.subscriptionActive ? 'Aktiv' : 'Inaktiv'}</span>
                    </div>
                </div>
            </GlassPanel>

            <section>
                <h3 className="text-lg font-medium text-white mb-4">Review Dashboard</h3>
                <ReviewTool />
            </section>
        </div>
    );
};
