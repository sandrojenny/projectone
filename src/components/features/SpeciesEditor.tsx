import React, { useState, useEffect, useMemo } from 'react';
import {
    ArrowLeft, Dna, ChevronDown, ChevronRight, FileText, Sparkles, Globe, LayoutGrid,
    Brain, Shirt, Footprints, Hand, Wand2, Loader2, AlertCircle, type LucideIcon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useStore } from '../../store/useStore';
import { GlassPanel } from '../ui/GlassPanel';
import { SpeciesTreeView } from './SpeciesTreeView';
import { CharacterEditor } from './CharacterEditor';
import { ErrorBoundary } from '../utils/ErrorBoundary';
import {
    generateImage,
    buildSpeciesPrompt,
    isNanoBananaAvailable,
    NanoBananaError,
} from '../../services/nanoBananaApi';

const generateId = () => `species-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function generateSpeciesFromDescription(description: string, traits: string[]): { head: string; torso: string; legs: string; arms: string } {
    const desc = description.toLowerCase();
    const traitList = traits.map((t) => t.toLowerCase());
    const has = (keywords: string[]) =>
        keywords.some((k) => desc.includes(k) || traitList.some((t) => t.includes(k)));

    const bioluminescent = has(['biolumineszent', 'glow', 'leucht', 'luminesc']);
    const aquatic = has(['amphibisch', 'aquatisch', 'wasser', 'ocean', 'marine', 'schwimm']);
    const telepathic = has(['telepathisch', 'telepath']);
    const furry = has(['pelzig', 'fell', 'fuzzy', 'haar', 'flausch']);
    const reptilian = has(['reptil', 'schupp', 'echse']);
    const avian = has(['vogel', 'flügel', 'federn', 'avian']);
    const insectoid = has(['insekt', 'chitin', 'panzer']);
    const tall = has(['groß', 'hoch', 'lang', 'tall']);
    const small = has(['klein', 'winzig', 'zwerg', 'small']);

    let head = '';
    let torso = '';
    let legs = '';
    let arms = '';

    if (bioluminescent) head += 'Leuchtende Augen und/oder Hautpartien. ';
    if (aquatic) head += 'Kiemen oder Kiemenschlitze an den Seiten. ';
    if (telepathic) head += 'Große, ausdrucksvolle Augen. ';
    if (furry) head += 'Dichtes Fell oder Flaum. ';
    if (reptilian) head += 'Schuppige Haut, schlitzförmige Pupillen. ';
    if (avian) head += 'Schnabel oder vogelartige Gesichtsform, Federn. ';
    if (insectoid) head += 'Facettenaugen, Fühler oder Antennen. ';
    if (!head) head = 'Standard humanoides Gesicht mit zwei Augen, Nase und Mund. ';

    if (bioluminescent) torso += 'Leichte Biolumineszenz entlang der Wirbelsäule. ';
    if (aquatic) torso += 'Schlanker, stromlinienförmiger Körperbau. ';
    if (furry) torso += 'Bewachsen mit weichem Fell. ';
    if (reptilian) torso += 'Schuppige Haut, flacher Brustkorb. ';
    if (avian) torso += 'Leicht gebaut, hohle Knochen. ';
    if (insectoid) torso += 'Chitinpanzer, segmentierter Körper. ';
    if (tall) torso += 'Langer, schlanker Torso. ';
    if (small) torso += 'Kompakter, gedrungener Körperbau. ';
    if (!torso) torso = 'Proportionierter Brustkorb und Bauch. ';

    if (aquatic) legs += 'Schwimmhäute zwischen den Zehen, kräftige Waden. ';
    if (reptilian) legs += 'Kräftige Beine mit Klauen. ';
    if (avian) legs += 'Dünne Beine, Greifzehen oder Krallen. ';
    if (insectoid) legs += 'Segmentierte Beine, möglicherweise mehr als zwei. ';
    if (tall) legs += 'Lange, schlanke Gliedmaßen. ';
    if (small) legs += 'Kurze, stämmige Beine. ';
    if (!legs) legs = 'Normale Beinproportionen, zweibeinig. ';

    if (aquatic) arms += 'Membranen zwischen den Fingern. ';
    if (avian) arms += 'Arme können zu Flügeln oder Schwingen modifiziert sein. ';
    if (insectoid) arms += 'Mehrere Gliedmaßenpaare, chitinöse Hände. ';
    if (tall) arms += 'Lange, geschmeidige Arme. ';
    if (small) arms += 'Kurze Arme mit zierlichen Händen. ';
    if (!arms) arms = 'Zwei Arme mit jeweils fünf Fingern. ';

    return {
        head: head.trim(),
        torso: torso.trim(),
        legs: legs.trim(),
        arms: arms.trim(),
    };
}

export const SpeciesEditor: React.FC = () => {
    const {
        speciesList,
        cosmosList,
        addSpecies,
        updateSpecies,
        editingSpeciesId,
        setEditingSpecies,
        editingCharacterId,
        setEditingCharacter,
    } = useStore();

    const [isBasicExpanded, setIsBasicExpanded] = useState(true);
    const [isTraitsExpanded, setIsTraitsExpanded] = useState(true);
    const [isOriginExpanded, setIsOriginExpanded] = useState(true);
    const [isHeadExpanded, setIsHeadExpanded] = useState(true);
    const [isTorsoExpanded, setIsTorsoExpanded] = useState(true);
    const [isLegsExpanded, setIsLegsExpanded] = useState(true);
    const [isArmsExpanded, setIsArmsExpanded] = useState(true);
    const [previewMode, setPreviewMode] = useState<'family-tree' | 'card'>('card');

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [cosmosId, setCosmosId] = useState<string>('');
    const [planetId, setPlanetId] = useState<string>('');
    const [traitsInput, setTraitsInput] = useState('');
    const [headDetails, setHeadDetails] = useState('');
    const [torsoDetails, setTorsoDetails] = useState('');
    const [legsDetails, setLegsDetails] = useState('');
    const [armsDetails, setArmsDetails] = useState('');
    const [generatedCardImage, setGeneratedCardImage] = useState<string | null>(null);
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [imageError, setImageError] = useState<string | null>(null);
    const isNew = editingSpeciesId === 'new';
    const existingSpecies = !isNew ? speciesList.find((s) => s.id === editingSpeciesId) : null;

    useEffect(() => {
        if (existingSpecies) {
            setName(existingSpecies.name);
            setDescription(existingSpecies.description);
            setCosmosId(existingSpecies.cosmosId ?? '');
            setPlanetId(existingSpecies.planetId ?? '');
            setTraitsInput(existingSpecies.traits.join(', '));
            setHeadDetails(existingSpecies.bodyDetails?.head ?? '');
            setTorsoDetails(existingSpecies.bodyDetails?.torso ?? '');
            setLegsDetails(existingSpecies.bodyDetails?.legs ?? '');
            setArmsDetails(existingSpecies.bodyDetails?.arms ?? '');
            setGeneratedCardImage(existingSpecies.cardImageUrl ?? null);
        } else if (isNew) {
            setName('');
            setDescription('');
            setCosmosId('');
            setPlanetId('');
            setTraitsInput('');
            setHeadDetails('');
            setTorsoDetails('');
            setLegsDetails('');
            setArmsDetails('');
            setGeneratedCardImage(null);
            setImageError(null);
        }
    }, [editingSpeciesId, existingSpecies, isNew]);

    const ViewToggleButton = ({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active: boolean; onClick: () => void }) => (
        <button
            onClick={onClick}
            className={clsx(
                "flex items-center gap-2 px-5 py-2 rounded-full text-[10px] tracking-[0.2em] transition-all duration-200 uppercase font-bold",
                active
                    ? "bg-white/15 text-white border border-white/20 shadow-[0_0_12px_rgba(255,255,255,0.06)]"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5 border border-transparent"
            )}
        >
            <Icon size={14} strokeWidth={active ? 2 : 1.5} />
            {label}
        </button>
    );

    const SectionHeader = ({
        title,
        icon: Icon,
        isExpanded,
        onToggle,
        colorClass = 'text-emerald-400',
    }: {
        title: string;
        icon: LucideIcon;
        isExpanded: boolean;
        onToggle: () => void;
        colorClass?: string;
    }) => (
        <button
            onClick={onToggle}
            className="flex items-center justify-between w-full group mb-4"
        >
            <div className="flex items-center gap-2">
                <Icon size={14} className={colorClass} />
                <h3 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold group-hover:text-white/60 transition-colors text-left">
                    {title}
                </h3>
            </div>
            {isExpanded ? <ChevronDown size={14} className="text-white/20" /> : <ChevronRight size={14} className="text-white/20" />}
        </button>
    );

    const handleSave = () => {
        const traits = traitsInput.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
        if (!name.trim()) return;

        const hasCardImage = !!generatedCardImage;
        const noOtherFirstCard = !speciesList.some(
            (s) => s.isFirstCardSpecies && s.id !== existingSpecies?.id
        );
        const isFirstCardSpecies = hasCardImage && noOtherFirstCard;

        if (isNew) {
            addSpecies({
                id: generateId(),
                name: name.trim(),
                description: description.trim(),
                traits,
                cosmosId: cosmosId || undefined,
                planetId: selectedPlanetValid ? planetId : undefined,
                bodyDetails: [headDetails, torsoDetails, legsDetails, armsDetails].some((s) => s.trim())
                    ? {
                          head: headDetails.trim() || undefined,
                          torso: torsoDetails.trim() || undefined,
                          legs: legsDetails.trim() || undefined,
                          arms: armsDetails.trim() || undefined,
                      }
                    : undefined,
                cardImageUrl: generatedCardImage ?? undefined,
                ...(isFirstCardSpecies && { isFirstCardSpecies: true }),
                lastModified: Date.now(),
            });
        } else if (existingSpecies) {
            updateSpecies(existingSpecies.id, {
                name: name.trim(),
                description: description.trim(),
                traits,
                cosmosId: cosmosId || undefined,
                planetId: selectedPlanetValid ? planetId : undefined,
                bodyDetails: [headDetails, torsoDetails, legsDetails, armsDetails].some((s) => s.trim())
                    ? {
                          head: headDetails.trim() || undefined,
                          torso: torsoDetails.trim() || undefined,
                          legs: legsDetails.trim() || undefined,
                          arms: armsDetails.trim() || undefined,
                      }
                    : undefined,
                cardImageUrl: generatedCardImage ?? undefined,
                ...(isFirstCardSpecies && { isFirstCardSpecies: true }),
            });
        }
        setEditingSpecies(null);
    };

    const handleBack = () => {
        setEditingSpecies(null);
    };

    const handleGenerate = async () => {
        if (previewMode === 'card') {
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
                const planetName = selectedPlanetValid ? planetsInCosmos.find((p) => p.id === planetId)?.name : undefined;
                const derivedOrigin = planetName && selectedCosmos
                    ? `${planetName} (${selectedCosmos.name})`
                    : selectedCosmos?.name;
                const prompt = buildSpeciesPrompt({
                    name: name || 'Unbenannte Spezies',
                    description,
                    traits,
                    origin: derivedOrigin || undefined,
                    head: headDetails || undefined,
                    torso: torsoDetails || undefined,
                    legs: legsDetails || undefined,
                    arms: armsDetails || undefined,
                });
                const url = await generateImage({
                    prompt,
                    aspectRatio: '2:3',
                    resolution: '1K',
                    outputFormat: 'png',
                });
                setGeneratedCardImage(url);
            } catch (err) {
                const message = err instanceof Error ? err.message : 'Bildgenerierung fehlgeschlagen';
                setImageError(message);
                setGeneratedCardImage(null);
                // Debug: Vollständige Fehlerdetails in Konsole für Ursachenanalyse
                if (err instanceof NanoBananaError) {
                    console.error('[NanoBanana]', message, err.details);
                } else {
                    console.error('[NanoBanana]', message, err);
                }
            } finally {
                setIsGeneratingImage(false);
            }
        } else {
            const generated = generateSpeciesFromDescription(description, traits);
            setHeadDetails(generated.head);
            setTorsoDetails(generated.torso);
            setLegsDetails(generated.legs);
            setArmsDetails(generated.arms);
        }
    };

    const traits = useMemo(
        () => traitsInput.split(/[,;]/).map((t) => t.trim()).filter(Boolean),
        [traitsInput]
    );

    const selectedCosmos = cosmosList.find((c) => c.id === cosmosId);
    const planetsInCosmos = useMemo(
        () => (selectedCosmos?.bodies ?? []).filter((b) => b.type === 'planet'),
        [selectedCosmos]
    );
    const selectedPlanetValid = planetId && planetsInCosmos.some((p) => p.id === planetId);

    return (
        <div className="fixed inset-0 z-20 h-screen w-full flex flex-col bg-cosmic-dark overflow-hidden animate-in fade-in duration-500">
            {/* Header – Toggle mittig */}
            <header className="relative flex justify-between items-center p-6 border-b border-white/10 shrink-0 backdrop-blur-xl bg-black/20 z-10">
                <div className="flex items-center gap-4">
                    <button
                        onClick={handleBack}
                        className="flex items-center gap-2 text-white/60 hover:text-white transition-colors group"
                    >
                        <div className="p-2 rounded-full bg-white/5 border border-white/10 group-hover:bg-white/10 transition-colors">
                            <ArrowLeft size={16} />
                        </div>
                        <span className="text-sm font-medium">Zurück zu Species</span>
                    </button>
                    <div>
                        <h1 className="text-2xl font-light text-white flex items-center gap-3">
                            <Dna size={20} className="text-emerald-400" />
                            {isNew ? 'Neue Spezies' : `Bearbeite ${existingSpecies?.name ?? 'Spezies'}`}
                        </h1>
                        <p className="text-[10px] text-white/30 uppercase tracking-[0.3em] font-medium">
                            Spezies-Editor • {previewMode === 'card' ? 'Card' : 'Family-Tree'}
                        </p>
                    </div>
                </div>

                <div className="absolute left-1/2 -translate-x-1/2 flex bg-black/40 backdrop-blur-xl p-1 rounded-full border border-white/15 shadow-lg shadow-black/20">
                    <ViewToggleButton
                        icon={LayoutGrid}
                        label="Card"
                        active={previewMode === 'card'}
                        onClick={() => setPreviewMode('card')}
                    />
                    <ViewToggleButton
                        icon={Dna}
                        label="Family-Tree"
                        active={previewMode === 'family-tree'}
                        onClick={() => setPreviewMode('family-tree')}
                    />
                </div>

                <button
                    onClick={handleSave}
                    disabled={!name.trim()}
                    className="px-6 py-2.5 bg-emerald-500/30 hover:bg-emerald-500/40 border border-emerald-500/50 rounded-xl text-emerald-200 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Speichern
                </button>
            </header>

            <div className="flex-1 flex overflow-hidden">
                {/* Linke Sidebar – Grundeigenschaften (nur bei Card-Modus) */}
                {previewMode !== 'family-tree' && (
                <aside className="w-[420px] border-r border-white/10 p-8 space-y-8 overflow-y-auto no-scrollbar bg-black/40 backdrop-blur-md shrink-0">
                    <div className="flex items-center justify-between gap-4 mb-2">
                        <h2 className="text-[10px] uppercase tracking-[0.3em] text-white/30 font-bold shrink-0">
                            Grundeigenschaften
                        </h2>
                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={isGeneratingImage}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-emerald-500/20"
                            title={
                                previewMode === 'card'
                                    ? isNanoBananaAvailable()
                                        ? 'Generiert Vorschaubild mit Replicate (Nano Banana 2)'
                                        : 'Replicate API-Token fehlt (VITE_REPLICATE_API_TOKEN)'
                                    : 'Füllt Körperbereiche aus'
                            }
                        >
                            {isGeneratingImage ? (
                                <Loader2 size={12} className="animate-spin" />
                            ) : (
                                <Wand2 size={12} />
                            )}
                            {isGeneratingImage ? 'Generiere…' : 'Generate'}
                        </button>
                    </div>
                    {/* Basis */}
                    <section>
                        <SectionHeader
                            title="Basis"
                            icon={FileText}
                            isExpanded={isBasicExpanded}
                            onToggle={() => setIsBasicExpanded(!isBasicExpanded)}
                            colorClass="text-emerald-400"
                        />
                        {isBasicExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-4">
                                    <div>
                                        <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2" title="Hier wird der Spezies-Name definiert">Spezies Name</label>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="z.B. Lumari"
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">Beschreibung</label>
                                        <textarea
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Kurze Beschreibung der Spezies..."
                                            rows={4}
                                            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 resize-none"
                                        />
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* Eigenschaften */}
                    <section>
                        <SectionHeader
                            title="Eigenschaften"
                            icon={Sparkles}
                            isExpanded={isTraitsExpanded}
                            onToggle={() => setIsTraitsExpanded(!isTraitsExpanded)}
                            colorClass="text-amber-400"
                        />
                        {isTraitsExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6">
                                    <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                        Eigenschaften (kommagetrennt)
                                    </label>
                                    <input
                                        type="text"
                                        value={traitsInput}
                                        onChange={(e) => setTraitsInput(e.target.value)}
                                        placeholder="biolumineszent, amphibisch, telepathisch"
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                                    />
                                </GlassPanel>
                            </div>
                        )}
                    </section>

                    {/* Herkunft */}
                    <section>
                        <SectionHeader
                            title="Herkunft"
                            icon={Globe}
                            isExpanded={isOriginExpanded}
                            onToggle={() => setIsOriginExpanded(!isOriginExpanded)}
                            colorClass="text-cyan-400"
                        />
                        {isOriginExpanded && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                <GlassPanel className="p-6 space-y-4">
                                    <div className="space-y-4">
                                        <p className="text-[10px] text-white/40 uppercase tracking-widest">Zuweisung</p>
                                        <div>
                                            <label className="block text-[10px] text-white/50 uppercase tracking-wider mb-1.5">Cosmos</label>
                                            <select
                                                value={cosmosId}
                                                onChange={(e) => {
                                                    const next = e.target.value;
                                                    setCosmosId(next);
                                                    if (!next) setPlanetId('');
                                                    else {
                                                        const nextCosmos = cosmosList.find((c) => c.id === next);
                                                        const hasPlanet = nextCosmos?.bodies?.some((b) => b.id === planetId && b.type === 'planet');
                                                        if (!hasPlanet) setPlanetId('');
                                                    }
                                                }}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/40 appearance-none cursor-pointer"
                                                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                                            >
                                                <option value="">— Kein Cosmos —</option>
                                                {cosmosList.map((c) => (
                                                    <option key={c.id} value={c.id}>{c.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] text-white/50 uppercase tracking-wider mb-1.5">Planet</label>
                                            <select
                                                value={selectedPlanetValid ? planetId : ''}
                                                onChange={(e) => setPlanetId(e.target.value)}
                                                disabled={!cosmosId}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/40 appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                                            >
                                                <option value="">— Kein Planet —</option>
                                                {planetsInCosmos.map((p) => (
                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                ))}
                                            </select>
                                            {!cosmosId && (
                                                <p className="text-[10px] text-white/30 mt-1">Zuerst einen Cosmos auswählen</p>
                                            )}
                                        </div>
                                    </div>
                                </GlassPanel>
                            </div>
                        )}
                    </section>
                </aside>
                )}

                {/* Rechter Bereich – Vorschau (mittig) + Körperbereiche rechts */}
                <div className="flex-1 flex overflow-hidden bg-[#07070a]">
                    {/* Vorschau – 3D oder Card */}
                    <div className="flex-1 relative flex flex-col min-w-0 min-h-[400px]">
                        <div className="flex-1 relative min-h-[400px]">
                        {previewMode === 'family-tree' && !isNew ? (
                            <ErrorBoundary
                                fallback={
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0e] text-amber-400 p-8 min-h-[400px]">
                                        <p className="text-sm mb-4">Family-Tree konnte nicht geladen werden.</p>
                                        <p className="text-xs text-white/40 text-center max-w-md">
                                            Bitte laden Sie die Seite neu. Falls das Problem besteht, prüfen Sie die Browser-Konsole (F12) auf Fehlermeldungen.
                                        </p>
                                    </div>
                                }
                            >
                                <div className="absolute inset-0 flex flex-col min-h-[400px]">
                                    <SpeciesTreeView
                                        speciesId={editingSpeciesId!}
                                        onSelectCharacter={(id) => setEditingCharacter(id)}
                                    />
                                </div>
                            </ErrorBoundary>
                        ) : previewMode === 'family-tree' && isNew ? (
                            <div className="absolute inset-0 flex items-center justify-center text-white/40">
                                <p className="text-sm">Speichern Sie die Spezies, um den Family-Tree zu bearbeiten.</p>
                            </div>
                        ) : null}
                        {previewMode === 'card' && (
                            <div className="absolute inset-0 flex items-center justify-center p-8">
                                {/* Sammelkarten-Design */}
                                <div
                                    className="relative w-[320px] max-h-[85vh] rounded-xl overflow-y-auto flex flex-col"
                                    style={{
                                        boxShadow: '0 0 0 2px rgba(212,175,55,0.4), 0 0 0 4px rgba(0,0,0,0.8), 0 25px 50px -12px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1)',
                                        background: 'linear-gradient(145deg, #1a1a1e 0%, #0d0d10 50%, #08080a 100%)',
                                    }}
                                >
                                    {/* Goldener Rahmen */}
                                    <div
                                        className="absolute inset-0 rounded-xl pointer-events-none"
                                        style={{
                                            boxShadow: 'inset 0 0 0 1px rgba(212,175,55,0.6), inset 0 0 20px rgba(212,175,55,0.05)',
                                        }}
                                    />
                                    {/* Innerer schwarzer Rand */}
                                    <div className="absolute inset-2 rounded-lg border border-amber-900/50 pointer-events-none" />

                                    {/* Kopfbereich – Name-Banner */}
                                    <div
                                        className="shrink-0 h-14 flex items-center justify-center px-4"
                                        style={{
                                            background: 'linear-gradient(180deg, rgba(212,175,55,0.25) 0%, rgba(212,175,55,0.08) 100%)',
                                            borderBottom: '1px solid rgba(212,175,55,0.3)',
                                        }}
                                    >
                                        <h3 className="text-lg font-bold text-amber-100 uppercase tracking-widest drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                                            {name || 'Unbenannte Spezies'}
                                        </h3>
                                    </div>

                                    {/* Kartenbild-Bereich – exakt 2:3, volle Breite, keine Ränder */}
                                    <div className="shrink-0 px-3 py-2">
                                        <div
                                            className="relative w-full aspect-[2/3] rounded-md overflow-hidden bg-black/40"
                                            style={{
                                                background: generatedCardImage
                                                    ? undefined
                                                    : 'linear-gradient(180deg, rgba(16,185,129,0.15) 0%, rgba(6,78,59,0.1) 50%, rgba(0,0,0,0.4) 100%)',
                                                border: '1px solid rgba(212,175,55,0.2)',
                                            }}
                                        >
                                        {isGeneratingImage ? (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                                                <Loader2 size={40} className="text-amber-400/80 animate-spin" />
                                                <span className="text-[10px] text-amber-200/70 uppercase tracking-wider">
                                                    Replicate (Nano Banana 2) generiert…
                                                </span>
                                            </div>
                                        ) : imageError ? (
                                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
                                                <AlertCircle size={32} className="text-amber-500/80 shrink-0" />
                                                <span className="text-[10px] text-amber-200/80 text-center leading-tight">
                                                    {imageError}
                                                </span>
                                                <span className="text-[9px] text-amber-600/70 mt-1">
                                                    Details in Browser-Konsole (F12 → Console)
                                                </span>
                                            </div>
                                        ) : generatedCardImage ? (
                                            <>
                                                <img
                                                    src={generatedCardImage}
                                                    alt={`Vorschau ${name || 'Spezies'}`}
                                                    className="absolute inset-0 w-full h-full object-cover"
                                                />
                                                <div
                                                    className="absolute inset-0 opacity-15 pointer-events-none"
                                                    style={{
                                                        background: 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.2) 50%, transparent 60%)',
                                                    }}
                                                />
                                            </>
                                        ) : (
                                            <>
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-amber-500/30 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                                                        <Dna size={48} className="text-emerald-400/80" strokeWidth={1.5} />
                                                    </div>
                                                </div>
                                                {isNanoBananaAvailable() && (
                                                    <div className="absolute bottom-2 left-2 right-2 text-center">
                                                        <span className="text-[9px] text-amber-600/80">
                                                            Generate klicken für AI-Vorschau
                                                        </span>
                                                    </div>
                                                )}
                                                <div
                                                    className="absolute inset-0 opacity-20 pointer-events-none"
                                                    style={{
                                                        background: 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%)',
                                                    }}
                                                />
                                            </>
                                        )}
                                        </div>
                                    </div>

                                    {/* Karten-Typ Badge */}
                                    <div
                                        className="shrink-0 h-6 flex items-center justify-center mb-2"
                                        style={{
                                            background: 'linear-gradient(0deg, rgba(0,0,0,0.9) 0%, transparent 100%)',
                                        }}
                                    >
                                        <span className="text-[8px] text-amber-600/80 uppercase tracking-[0.3em] font-bold">
                                            Spezies
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                        </div>
                    </div>

                    {/* Körperbereiche – rechts (nur bei Card-Modus) */}
                    {previewMode !== 'family-tree' && (
                    <aside className="w-[380px] border-l border-white/10 p-6 overflow-y-auto no-scrollbar bg-black/30 backdrop-blur-md shrink-0">
                        <h2 className="text-[10px] uppercase tracking-[0.3em] text-white/30 font-bold mb-6">
                            Körperbereiche
                        </h2>
                        <div className="space-y-4">
                            <section>
                                <SectionHeader
                                    title="Kopf"
                                    icon={Brain}
                                    isExpanded={isHeadExpanded}
                                    onToggle={() => setIsHeadExpanded(!isHeadExpanded)}
                                    colorClass="text-violet-400"
                                />
                                {isHeadExpanded && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        <GlassPanel className="p-4">
                                            <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                                Beschreibung
                                            </label>
                                            <textarea
                                                value={headDetails}
                                                onChange={(e) => setHeadDetails(e.target.value)}
                                                placeholder="Gesichtsform, Augen, Ohren, Haare, Besonderheiten..."
                                                rows={3}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-violet-500/40 resize-none text-sm"
                                            />
                                        </GlassPanel>
                                    </div>
                                )}
                            </section>
                            <section>
                                <SectionHeader
                                    title="Torso"
                                    icon={Shirt}
                                    isExpanded={isTorsoExpanded}
                                    onToggle={() => setIsTorsoExpanded(!isTorsoExpanded)}
                                    colorClass="text-amber-400"
                                />
                                {isTorsoExpanded && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        <GlassPanel className="p-4">
                                            <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                                Beschreibung
                                            </label>
                                            <textarea
                                                value={torsoDetails}
                                                onChange={(e) => setTorsoDetails(e.target.value)}
                                                placeholder="Brustkorb, Bauch, Rücken, Proportionen..."
                                                rows={3}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-amber-500/40 resize-none text-sm"
                                            />
                                        </GlassPanel>
                                    </div>
                                )}
                            </section>
                            <section>
                                <SectionHeader
                                    title="Beine"
                                    icon={Footprints}
                                    isExpanded={isLegsExpanded}
                                    onToggle={() => setIsLegsExpanded(!isLegsExpanded)}
                                    colorClass="text-cyan-400"
                                />
                                {isLegsExpanded && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        <GlassPanel className="p-4">
                                            <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                                Beschreibung
                                            </label>
                                            <textarea
                                                value={legsDetails}
                                                onChange={(e) => setLegsDetails(e.target.value)}
                                                placeholder="Beinform, Füße, Gang, Besonderheiten..."
                                                rows={3}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-cyan-500/40 resize-none text-sm"
                                            />
                                        </GlassPanel>
                                    </div>
                                )}
                            </section>
                            <section>
                                <SectionHeader
                                    title="Arme"
                                    icon={Hand}
                                    isExpanded={isArmsExpanded}
                                    onToggle={() => setIsArmsExpanded(!isArmsExpanded)}
                                    colorClass="text-rose-400"
                                />
                                {isArmsExpanded && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        <GlassPanel className="p-4">
                                            <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                                Beschreibung
                                            </label>
                                            <textarea
                                                value={armsDetails}
                                                onChange={(e) => setArmsDetails(e.target.value)}
                                                placeholder="Armlänge, Hände, Finger, Besonderheiten..."
                                                rows={3}
                                                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-rose-500/40 resize-none text-sm"
                                            />
                                        </GlassPanel>
                                    </div>
                                )}
                            </section>
                        </div>
                    </aside>
                    )}
                </div>
            </div>

            {editingCharacterId && <CharacterEditor />}
        </div>
    );
};
