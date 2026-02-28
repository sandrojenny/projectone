import React, { useState } from 'react';
import { clsx } from 'clsx';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { validateWorld, type ValidationResult } from '../../utils/worldValidation';
import { CheckCircle, XCircle, AlertTriangle, FileSearch } from 'lucide-react';

export const ReviewTool: React.FC = () => {
    const { userProfile, worldsData, activeWorldPlanetId } = useStore();
    const [selectedWorldId, setSelectedWorldId] = useState<string | null>(activeWorldPlanetId);
    const [result, setResult] = useState<ValidationResult | null>(null);

    const canAccess = userProfile.tier === 'PARTNER';

    const runValidation = () => {
        if (!selectedWorldId) return;
        const world = worldsData[selectedWorldId];
        if (!world) {
            setResult({ valid: false, errors: ['Welt nicht gefunden.'], warnings: [] });
            return;
        }
        const validation = validateWorld({
            gridSize: world.gridSize,
            cells: world.cells,
            version: 2,
        });
        setResult(validation);
    };

    if (!canAccess) {
        return (
            <GlassPanel className="p-8 text-center">
                <AlertTriangle size={32} className="mx-auto text-amber-400/60 mb-4" />
                <h3 className="text-lg font-medium text-white mb-2">Exklusiv für Partner</h3>
                <p className="text-sm text-white/50">
                    Das Review-Dashboard ist nur für Creator-Partner verfügbar.
                </p>
            </GlassPanel>
        );
    }

    const worldIds = Object.keys(worldsData);

    return (
        <div className="space-y-6">
            <GlassPanel className="p-6">
                <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
                    <FileSearch size={20} />
                    Qualitätskontrolle
                </h3>
                <p className="text-sm text-white/50 mb-4">
                    Validiere Welten vor der Einreichung zur Verifizierung.
                </p>
                <div className="flex gap-4">
                    <select
                        value={selectedWorldId ?? ''}
                        onChange={(e) => {
                            setSelectedWorldId(e.target.value || null);
                            setResult(null);
                        }}
                        className="flex-1 px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white"
                    >
                        <option value="">Welt wählen...</option>
                        {worldIds.map((id) => (
                            <option key={id} value={id}>
                                {worldsData[id]?.planetId ?? id}
                            </option>
                        ))}
                    </select>
                    <button
                        onClick={runValidation}
                        disabled={!selectedWorldId}
                        className="px-6 py-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Prüfen
                    </button>
                </div>
            </GlassPanel>

            {result && (
                <GlassPanel
                    className={clsx(
                        "p-6",
                        result.valid ? "border-green-500/20" : "border-red-500/20"
                    )}
                >
                    <div className="flex items-center gap-3 mb-4">
                        {result.valid ? (
                            <CheckCircle size={24} className="text-green-400" />
                        ) : (
                            <XCircle size={24} className="text-red-400" />
                        )}
                        <span className={result.valid ? "text-green-400" : "text-red-400"}>
                            {result.valid ? 'Validierung bestanden' : 'Validierung fehlgeschlagen'}
                        </span>
                    </div>
                    {result.errors.length > 0 && (
                        <ul className="space-y-1 text-sm text-red-300/90">
                            {result.errors.map((e, i) => (
                                <li key={i}>• {e}</li>
                            ))}
                        </ul>
                    )}
                    {result.warnings.length > 0 && (
                        <ul className="mt-2 space-y-1 text-sm text-amber-300/90">
                            {result.warnings.map((w, i) => (
                                <li key={i}>• {w}</li>
                            ))}
                        </ul>
                    )}
                </GlassPanel>
            )}
        </div>
    );
};
