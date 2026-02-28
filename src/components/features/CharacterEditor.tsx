import React, { useState, useEffect, useMemo } from 'react';
import {
    ArrowLeft, X, FileText, Sparkles, Globe, Brain, Shirt, Footprints, Hand,
    Wand2, Loader2, AlertCircle, Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useStore } from '../../store/useStore';
import type { CharacterGender } from '../../store/useStore';
import {
    generateImage,
    buildCharacterPrompt,
    isNanoBananaAvailable,
    NanoBananaError,
} from '../../services/nanoBananaApi';

const GENDER_OPTIONS: { value: CharacterGender | ''; label: string }[] = [
    { value: '', label: 'Nicht festgelegt' },
    { value: 'male', label: 'Männlich' },
    { value: 'female', label: 'Weiblich' },
    { value: 'other', label: 'Andere' },
    { value: 'unknown', label: 'Unbekannt' },
];

type TabId = 'basis' | 'eigenschaften' | 'herkunft' | 'koerper';

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'basis', label: 'Basis', icon: FileText },
    { id: 'eigenschaften', label: 'Eigenschaften', icon: Sparkles },
    { id: 'herkunft', label: 'Herkunft', icon: Globe },
    { id: 'koerper', label: 'Körperdetails', icon: Brain },
];

export const CharacterEditor: React.FC = () => {
    const {
        characterList,
        speciesList,
        updateCharacter,
        deleteCharacter,
        editingCharacterId,
        setEditingCharacter,
    } = useStore();

    const character = characterList.find((c) => c.id === editingCharacterId);
    const species = character ? speciesList.find((s) => s.id === character.speciesId) : null;

    const [activeTab, setActiveTab] = useState<TabId>('basis');

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [gender, setGender] = useState<CharacterGender | ''>('');
    const [traitsInput, setTraitsInput] = useState('');
    const [origin, setOrigin] = useState('');
    const [headDetails, setHeadDetails] = useState('');
    const [torsoDetails, setTorsoDetails] = useState('');
    const [legsDetails, setLegsDetails] = useState('');
    const [armsDetails, setArmsDetails] = useState('');
    const [generatedCardImage, setGeneratedCardImage] = useState<string | null>(null);
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [imageError, setImageError] = useState<string | null>(null);

    useEffect(() => {
        if (character) {
            setName(character.name);
            setDescription(character.description ?? '');
            setGender(character.gender ?? '');
            setTraitsInput(character.traits && character.traits.length > 0 ? character.traits.join(', ') : '');
            setOrigin(character.origin ?? '');
            setHeadDetails(character.bodyDetails?.head ?? '');
            setTorsoDetails(character.bodyDetails?.torso ?? '');
            setLegsDetails(character.bodyDetails?.legs ?? '');
            setArmsDetails(character.bodyDetails?.arms ?? '');
            setGeneratedCardImage(character.cardImageUrl ?? null);
            setImageError(null);
        }
    }, [editingCharacterId, character, species]);

    const traits = useMemo(
        () => traitsInput.split(/[,;]/).map((t) => t.trim()).filter(Boolean),
        [traitsInput]
    );

    const effectiveTraits = traits.length > 0 ? traits : (species?.traits ?? []);
    const effectiveOrigin = origin.trim() || species?.origin || undefined;
    const effectiveBodyDetails = {
        head: headDetails.trim() || species?.bodyDetails?.head || undefined,
        torso: torsoDetails.trim() || species?.bodyDetails?.torso || undefined,
        legs: legsDetails.trim() || species?.bodyDetails?.legs || undefined,
        arms: armsDetails.trim() || species?.bodyDetails?.arms || undefined,
    };

    const handleSave = () => {
        if (!character) return;
        const charTraits = traits.length > 0 ? traits : undefined;
        const charOrigin = origin.trim() || undefined;
        const hasBodyOverride = [headDetails, torsoDetails, legsDetails, armsDetails].some((s) => s.trim());
        const charBodyDetails = hasBodyOverride
            ? {
                  head: headDetails.trim() || undefined,
                  torso: torsoDetails.trim() || undefined,
                  legs: legsDetails.trim() || undefined,
                  arms: armsDetails.trim() || undefined,
              }
            : undefined;

        updateCharacter(character.id, {
            name: name.trim(),
            description: description.trim() || undefined,
            gender: gender || undefined,
            traits: charTraits,
            origin: charOrigin,
            bodyDetails: charBodyDetails,
            cardImageUrl: generatedCardImage ?? undefined,
        });
        setEditingCharacter(null);
    };

    const handleBack = () => {
        setEditingCharacter(null);
    };

    const handleDelete = () => {
        if (!character) return;
        if (!window.confirm(`Figur „${character.name}" wirklich löschen?`)) return;
        deleteCharacter(character.id);
        // editingCharacterId wird in deleteCharacter automatisch zurückgesetzt
    };

    const handleGenerate = async () => {
        if (!isNanoBananaAvailable()) {
            setGeneratedCardImage(null);
            setImageError(
                'Replicate API-Token fehlt. Bitte VITE_REPLICATE_API_TOKEN in .env setzen und Dev-Server neu starten.'
            );
            return;
        }
        setIsGeneratingImage(true);
        setImageError(null);
        try {
            const prompt = buildCharacterPrompt({
                name: name || 'Unbenannte Figur',
                description: description || undefined,
                gender: gender || undefined,
                traits: effectiveTraits,
                origin: effectiveOrigin,
                head: effectiveBodyDetails.head,
                torso: effectiveBodyDetails.torso,
                legs: effectiveBodyDetails.legs,
                arms: effectiveBodyDetails.arms,
            });
            const url = await generateImage({
                prompt,
                aspectRatio: '2:3',
                resolution: '1K',
                outputFormat: 'png',
            });
            setGeneratedCardImage(url);
            if (character && url) {
                updateCharacter(character.id, { cardImageUrl: url });
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Bildgenerierung fehlgeschlagen';
            setImageError(message);
            setGeneratedCardImage(null);
            if (err instanceof NanoBananaError) {
                console.error('[NanoBanana]', message, err.details);
            } else {
                console.error('[NanoBanana]', message, err);
            }
        } finally {
            setIsGeneratingImage(false);
        }
    };

    if (!character) return null;

    return (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-cosmic-dark border border-white/15 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
                <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={handleBack}
                            className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <div>
                            <h3 className="text-lg font-medium text-white">Figur bearbeiten</h3>
                            {species && (
                                <p className="text-[10px] text-white/50 uppercase tracking-wider">
                                    Spezies: {species.name}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => setEditingCharacter(null)}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Horizontale Tabs */}
                <div className="shrink-0 border-b border-white/10 overflow-x-auto">
                    <div className="flex gap-0.5 px-4 min-w-0">
                        {TABS.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setActiveTab(id)}
                                className={clsx(
                                    'flex items-center gap-2 px-4 py-3 text-[11px] font-medium uppercase tracking-wider whitespace-nowrap transition-colors border-b-2 -mb-px',
                                    activeTab === id
                                        ? 'text-emerald-400 border-emerald-500/60 bg-emerald-500/5'
                                        : 'text-white/50 border-transparent hover:text-white/80 hover:bg-white/5'
                                )}
                            >
                                <Icon size={14} />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <div className="p-6">
                        {/* Species-Referenz (nur bei Basis) */}
                        {species && activeTab === 'basis' && (
                            <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
                                <p className="text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                    Basis (Spezies)
                                </p>
                                <p className="text-sm text-white/70">
                                    {species.description}
                                </p>
                                {species.traits.length > 0 && (
                                    <p className="text-xs text-white/50 mt-2">
                                        Eigenschaften: {species.traits.join(', ')}
                                    </p>
                                )}
                            </div>
                        )}

                        {activeTab === 'basis' && (
                            <div className="flex gap-6">
                                <div className="flex-1 min-w-0 space-y-4">
                                    <div>
                                        <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">Name</label>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="z.B. Lumari A"
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">Beschreibung</label>
                                        <textarea
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Individuelle Beschreibung (optional)"
                                            rows={3}
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 resize-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">Geschlecht</label>
                                        <select
                                            value={gender}
                                            onChange={(e) => setGender((e.target.value || '') as CharacterGender | '')}
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                        >
                                            {GENDER_OPTIONS.map((opt) => (
                                                <option key={opt.value || 'none'} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    {isNanoBananaAvailable() && (
                                        <button
                                            type="button"
                                            onClick={handleGenerate}
                                            disabled={isGeneratingImage}
                                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-40"
                                        >
                                            {isGeneratingImage ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                                            {isGeneratingImage ? 'Generiere…' : 'Kartenbild generieren'}
                                        </button>
                                    )}
                                </div>
                                <div className="shrink-0 w-[180px]">
                                    <div
                                        className="relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-black/40 border border-white/10"
                                        style={{
                                            background: generatedCardImage ? undefined : 'linear-gradient(180deg, rgba(16,185,129,0.15) 0%, rgba(6,78,59,0.1) 50%, rgba(0,0,0,0.4) 100%)',
                                        }}
                                    >
                                        {isGeneratingImage ? (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                                                <Loader2 size={24} className="text-amber-400/80 animate-spin" />
                                                <span className="text-[9px] text-amber-200/70">Generiere…</span>
                                            </div>
                                        ) : imageError ? (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-2">
                                                <AlertCircle size={20} className="text-amber-500/80" />
                                                <span className="text-[9px] text-amber-200/80 text-center leading-tight">{imageError}</span>
                                            </div>
                                        ) : generatedCardImage ? (
                                            <img src={generatedCardImage} alt={name || 'Figur'} className="absolute inset-0 w-full h-full object-cover" />
                                        ) : (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <div className="w-12 h-12 rounded-full bg-emerald-500/20 border-2 border-amber-500/30 flex items-center justify-center">
                                                    <Brain size={24} className="text-emerald-400/80" strokeWidth={1.5} />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'eigenschaften' && (
                            <div>
                                <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                    Eigenschaften (kommagetrennt, leer = Spezies-Default)
                                </label>
                                <input
                                    type="text"
                                    value={traitsInput}
                                    onChange={(e) => setTraitsInput(e.target.value)}
                                    placeholder={species?.traits.join(', ') || 'biolumineszent, amphibisch'}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                />
                            </div>
                        )}

                        {activeTab === 'herkunft' && (
                            <div>
                                <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                    Herkunft (optional, leer = Spezies-Default)
                                </label>
                                <input
                                    type="text"
                                    value={origin}
                                    onChange={(e) => setOrigin(e.target.value)}
                                    placeholder={species?.origin || 'z.B. Planet Xylos'}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                />
                            </div>
                        )}

                        {activeTab === 'koerper' && (
                            <div className="space-y-4">
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest mb-2"><Hand size={12} /> Kopf</label>
                                    <input
                                        type="text"
                                        value={headDetails}
                                        onChange={(e) => setHeadDetails(e.target.value)}
                                        placeholder={species?.bodyDetails?.head || 'z.B. Leuchtende Augen'}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                    />
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest mb-2"><Shirt size={12} /> Torso</label>
                                    <input
                                        type="text"
                                        value={torsoDetails}
                                        onChange={(e) => setTorsoDetails(e.target.value)}
                                        placeholder={species?.bodyDetails?.torso || 'z.B. Schlanker Körperbau'}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                    />
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest mb-2"><Footprints size={12} /> Beine</label>
                                    <input
                                        type="text"
                                        value={legsDetails}
                                        onChange={(e) => setLegsDetails(e.target.value)}
                                        placeholder={species?.bodyDetails?.legs || 'z.B. Schwimmhäute'}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                    />
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 text-[10px] text-white/40 uppercase tracking-widest mb-2"><Hand size={12} /> Arme</label>
                                    <input
                                        type="text"
                                        value={armsDetails}
                                        onChange={(e) => setArmsDetails(e.target.value)}
                                        placeholder={species?.bodyDetails?.arms || 'z.B. Membranen zwischen Fingern'}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                    />
                                </div>
                            </div>
                        )}

                    </div>
                </div>

                <div className="p-4 border-t border-white/10 flex items-center justify-between shrink-0">
                    <button
                        type="button"
                        onClick={handleDelete}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 transition-colors"
                    >
                        <Trash2 size={16} />
                        Löschen
                    </button>
                    <div className="flex gap-2">
                        <button
                            onClick={handleBack}
                            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 transition-colors"
                        >
                            Abbrechen
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!name.trim()}
                            className="px-4 py-2 rounded-lg bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-500/50 text-emerald-200 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Speichern
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
