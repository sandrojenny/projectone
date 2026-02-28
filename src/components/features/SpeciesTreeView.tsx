import React, { useMemo, useState, useRef, useLayoutEffect, useEffect } from 'react';
import { clsx } from 'clsx';
import { useStore } from '../../store/useStore';
import type { Species, Character } from '../../store/useStore';
import { Dna, UserPlus, Baby, ZoomIn, ZoomOut, X, Heart, Link, TreeDeciduous, Shield } from 'lucide-react';

/** Kompakte Darstellung für bessere Übersicht */
const CARD_WIDTH = 200;
const CARD_HEIGHT = 340; /* Header + 2:3 Bild + Footer */
const PARTNER_BUTTON_WIDTH = 36;
const BUTTON_ROW_HEIGHT = 32;
const HORIZONTAL_GAP = 40;
const VERTICAL_GAP = 48;

export function mergeCharactersForOffspring(
    a: Character,
    b: Character,
    species: Species
): Partial<Character> {
    const traitsA = a.traits ?? species.traits ?? [];
    const traitsB = b.traits ?? species.traits ?? [];
    const traits = [...new Set([...traitsA, ...traitsB])];
    const descParts = [a.description, b.description].filter(Boolean);
    const description = descParts.length
        ? `Mischung aus ${a.name} und ${b.name}. ${descParts.join(' ')}`
        : `Mischung aus ${a.name} und ${b.name}.`;
    const origin = a.origin && b.origin ? `${a.origin} / ${b.origin}` : a.origin ?? b.origin;
    const bodyDetails = {
        head: [a.bodyDetails?.head, b.bodyDetails?.head].filter(Boolean).join(' ') || undefined,
        torso: [a.bodyDetails?.torso, b.bodyDetails?.torso].filter(Boolean).join(' ') || undefined,
        legs: [a.bodyDetails?.legs, b.bodyDetails?.legs].filter(Boolean).join(' ') || undefined,
        arms: [a.bodyDetails?.arms, b.bodyDetails?.arms].filter(Boolean).join(' ') || undefined,
    };
    return {
        name: `Kind von ${a.name} & ${b.name}`,
        description,
        traits,
        origin: origin || undefined,
        bodyDetails: Object.keys(bodyDetails).some((k) => (bodyDetails as Record<string, string | undefined>)[k])
            ? bodyDetails
            : undefined,
        parent1Id: a.id,
        parent2Id: b.id,
    };
}

const NODE_WIDTH = CARD_WIDTH + PARTNER_BUTTON_WIDTH + 8;
const NODE_HEIGHT = CARD_HEIGHT + BUTTON_ROW_HEIGHT + 4;
const COUPLE_GAP = 16;
const FAMILY_HEADER_HEIGHT = 36;
const FAMILY_CREST_HEIGHT = 72;
const CONNECTION_GAP = 24;

interface ChildPosition {
    character: Character;
    x: number;
    y: number;
    partner?: Character;
    isExternalPartner?: boolean;
    slotWidth: number;
}

interface FamilyBlock {
    id: string;
    familyName: string;
    parents: Character[];
    children: Character[];
    x: number;
    y: number;
    width: number;
    height: number;
    parentPositions: { character: Character; x: number; y: number; isPartner?: boolean }[];
    childPositions: ChildPosition[];
}

function getFamilyName(parents: Character[]): string {
    if (parents.length === 0) return 'Familie';
    if (parents.length === 1) return `Familie ${parents[0].name}`;
    return `Familie ${parents[0].name} & ${parents[1].name}`;
}

function buildFamilyTree(characterList: Character[]): { blocks: FamilyBlock[]; width: number; height: number } {
    const list = Array.isArray(characterList) ? characterList : [];
    const byId = new Map(list.filter((c) => c && c.id).map((c) => [c.id, c]));
    let roots = list
        .filter((c) => {
            if (!c.parent1Id && !c.parent2Id) return true;
            const p1InList = !c.parent1Id || byId.has(c.parent1Id);
            const p2InList = !c.parent2Id || byId.has(c.parent2Id);
            return !p1InList || !p2InList;
        })
        .sort((a, b) => {
            if (a.isFirstCardCharacter && !b.isFirstCardCharacter) return -1;
            if (!a.isFirstCardCharacter && b.isFirstCardCharacter) return 1;
            if (a.cardImageUrl && !b.cardImageUrl) return -1;
            if (!a.cardImageUrl && b.cardImageUrl) return 1;
            return 0;
        });
    if (roots.length === 0 && list.length > 0) roots = [...list];

    const getChildren = (p1: Character, p2: Character | null): Character[] => {
        return list.filter((c) => {
            if (!c || !c.id) return false;
            if (c.parent1Id && c.parent2Id) {
                if (!p2) return false;
                return (c.parent1Id === p1.id && c.parent2Id === p2.id) || (c.parent1Id === p2.id && c.parent2Id === p1.id);
            }
            return p2 === null && c.parent1Id === p1.id;
        });
    };

    const blocks: FamilyBlock[] = [];
    const placed = new Set<string>();
    const units: { parents: Character[]; children: Character[] }[] = [];

    for (const c of roots) {
        if (!c || !c.id) continue;
        if (placed.has(c.id)) continue;
        const partner = c.partnerId ? byId.get(c.partnerId) ?? null : null;
        const parents: Character[] = partner ? [c, partner] : [c];
        for (const p of parents) placed.add(p.id);
        const children = partner ? getChildren(c, partner) : getChildren(c, null);
        units.push({ parents, children });
    }

    let blockX = 0;
    let blockY = 0;
    let rowHeight = 0;
    let maxWidth = 0;

    const processUnits = (unitList: { parents: Character[]; children: Character[] }[], depth: number) => {
        if (depth > 20) return;
        for (const unit of unitList) {
            const parents = (unit.parents ?? []).filter((p): p is Character => !!p && !!p.id);
            if (parents.length === 0) continue;

            const children = (unit.children ?? []).filter((c): c is Character => !!c && !!c.id);
            const childIds = new Set(children.map((c) => c.id));
            const childSlots: ChildPosition[] = children.map((c) => {
                const partner = c.partnerId ? byId.get(c.partnerId) ?? undefined : undefined;
                const isExternalPartner = !!partner && !childIds.has(partner.id);
                const slotWidth = partner ? CARD_WIDTH * 2 + COUPLE_GAP : NODE_WIDTH;
                return { character: c, x: 0, y: FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + NODE_HEIGHT + CONNECTION_GAP, partner, isExternalPartner, slotWidth };
            });
            const childRowWidthCalc = childSlots.reduce((sum, s) => sum + s.slotWidth, 0) + (childSlots.length > 1 ? (childSlots.length - 1) * COUPLE_GAP : 0);
            const numParents = parents.length;
            const numChildren = childSlots.length;
            const parentRowWidth = numParents === 2 ? NODE_WIDTH * 2 + COUPLE_GAP : NODE_WIDTH;
            const blockW = Math.max(parentRowWidth, childRowWidthCalc) + 32;
            const childStartX = (blockW - childRowWidthCalc) / 2;
            let childX = childStartX;
            for (const slot of childSlots) {
                slot.x = childX;
                childX += slot.slotWidth + COUPLE_GAP;
            }
            const blockH =
                FAMILY_CREST_HEIGHT +
                FAMILY_HEADER_HEIGHT +
                NODE_HEIGHT +
                CONNECTION_GAP +
                (numChildren > 0 ? NODE_HEIGHT + 24 : 0);

            const parentStartX = (blockW - parentRowWidth) / 2;
            const parentPositions = parents.map((p, i) => ({
                character: p,
                x: parentStartX + i * (NODE_WIDTH + COUPLE_GAP),
                y: FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT,
                isPartner: i === 1,
            }));

            const childPositions = childSlots;

            blocks.push({
                id: parents.map((p) => p.id).sort().join('-'),
                familyName: getFamilyName(parents),
                parents,
                children,
                x: blockX,
                y: blockY,
                width: blockW,
                height: blockH,
                parentPositions,
                childPositions,
            });

            rowHeight = Math.max(rowHeight, blockH);
            blockX += blockW + HORIZONTAL_GAP;
            maxWidth = Math.max(maxWidth, blockX - HORIZONTAL_GAP);
        }

        blockY += rowHeight + VERTICAL_GAP;
        blockX = 0;
        rowHeight = 0;

        const nextUnits: { parents: Character[]; children: Character[] }[] = [];
        const processed = new Set<string>();
        for (const unit of unitList) {
            for (const child of unit.children ?? []) {
                if (!child || !child.id) continue;
                if (processed.has(child.id)) continue;
                const partner = child.partnerId ? byId.get(child.partnerId) ?? null : null;
                const childParents: Character[] = partner ? [child, partner] : [child];
                for (const p of childParents) {
                    if (p && p.id) processed.add(p.id);
                }
                const childChildren = partner ? getChildren(child, partner) : getChildren(child, null);
                nextUnits.push({ parents: childParents, children: childChildren });
            }
        }
        if (nextUnits.length > 0) processUnits(nextUnits, depth + 1);
    };

    processUnits(units, 0);
    return { blocks, width: maxWidth, height: blockY };
}

interface SpeciesTreeViewProps {
    speciesId: string;
    onSelectCharacter: (id: string) => void;
}

const generateId = () => `char-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const SpeciesTreeView: React.FC<SpeciesTreeViewProps> = ({
    speciesId,
    onSelectCharacter,
}) => {
    const { characterList, addCharacter, updateCharacter, speciesList, familyNames, setFamilyName, familyCrests } = useStore();
    const [zoom, setZoom] = useState(1);
    const [partnerModal, setPartnerModal] = useState<{ character: Character } | null>(null);
    const [editingFamilyId, setEditingFamilyId] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const hasAutoZoomedRef = useRef(false);
    const dragRef = useRef<{ startX: number; startY: number; scrollLeft: number; scrollTop: number } | null>(null);

    const characters = useMemo(
        () => (characterList ?? []).filter((c) => c && c.speciesId === speciesId),
        [characterList, speciesId]
    );
    const species = speciesList.find((s) => s.id === speciesId);

    const { blocks, width, height } = useMemo(() => buildFamilyTree(characters), [characters]);

    useLayoutEffect(() => {
        if (characters.length === 0 || hasAutoZoomedRef.current) return;
        const el = containerRef.current;
        if (!el) return;
        const treeW = width + 80;
        const treeH = height + 80;
        const cw = el.clientWidth - 80;
        const ch = el.clientHeight - 140;
        if (cw <= 0 || ch <= 0 || treeW <= 0 || treeH <= 0) return;
        hasAutoZoomedRef.current = true;
        const z = Math.min(cw / treeW, ch / treeH, 2);
        setZoom(Math.max(0.25, Math.min(2, z)));
    }, [characters.length, width, height]);

    useLayoutEffect(() => {
        const el = containerRef.current;
        if (!el || blocks.length === 0) return;
        if (el.scrollWidth > el.clientWidth) {
            el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
        }
    }, [blocks.length, width, zoom]);

    const handlePanStart = (clientX: number, clientY: number) => {
        const el = containerRef.current;
        if (!el) return;
        dragRef.current = {
            startX: clientX,
            startY: clientY,
            scrollLeft: el.scrollLeft,
            scrollTop: el.scrollTop,
        };
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        handlePanStart(e.clientX, e.clientY);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        const t = e.touches[0];
        if (t) handlePanStart(t.clientX, t.clientY);
    };

    useEffect(() => {
        const handlePanMove = (clientX: number, clientY: number) => {
            const d = dragRef.current;
            if (!d) return;
            const el = containerRef.current;
            if (!el) return;
            el.scrollLeft = d.scrollLeft + (d.startX - clientX);
            el.scrollTop = d.scrollTop + (d.startY - clientY);
        };
        const handleMouseMove = (e: MouseEvent) => handlePanMove(e.clientX, e.clientY);
        const handleTouchMove = (e: TouchEvent) => {
            if (!dragRef.current) return;
            e.preventDefault();
            const t = e.touches[0];
            if (t) handlePanMove(t.clientX, t.clientY);
        };
        const handlePanEnd = () => {
            dragRef.current = null;
        };
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handlePanEnd);
        document.addEventListener('touchmove', handleTouchMove, { passive: false });
        document.addEventListener('touchend', handlePanEnd);
        document.addEventListener('touchcancel', handlePanEnd);
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handlePanEnd);
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handlePanEnd);
            document.removeEventListener('touchcancel', handlePanEnd);
        };
    }, []);

    const handleNodeClick = (id: string) => {
        onSelectCharacter(id);
    };

    const handleNodeDoubleClick = (id: string) => {
        onSelectCharacter(id);
    };

    const handleAddPartnerNew = (character: Character) => {
        const newPartner: Character = {
            id: generateId(),
            speciesId,
            name: 'Neue Figur',
            description: '',
            traits: species?.traits ?? [],
            lastModified: Date.now(),
        };
        addCharacter(newPartner);
        updateCharacter(character.id, { partnerId: newPartner.id });
        updateCharacter(newPartner.id, { partnerId: character.id });
        setPartnerModal(null);
        onSelectCharacter(newPartner.id);
    };

    const handleLinkPartner = (character: Character, partnerId: string) => {
        const partner = characters.find((c) => c.id === partnerId);
        if (!partner || partner.id === character.id) return;
        if (partner.partnerId) updateCharacter(partner.partnerId, { partnerId: undefined });
        if (character.partnerId) updateCharacter(character.partnerId, { partnerId: undefined });
        updateCharacter(character.id, { partnerId: partner.id });
        updateCharacter(partner.id, { partnerId: character.id });
        setPartnerModal(null);
    };

    const handleAddChild = (character: Character) => {
        if (character.partnerId) {
            const partner = characters.find((c) => c.id === character.partnerId);
            if (partner && species) {
                const merged = mergeCharactersForOffspring(character, partner, species);
                const newChar: Character = {
                    id: generateId(),
                    speciesId,
                    name: merged.name ?? 'Unbenannt',
                    description: merged.description ?? '',
                    traits: merged.traits ?? species.traits ?? [],
                    origin: merged.origin,
                    bodyDetails: merged.bodyDetails,
                    parent1Id: character.id,
                    parent2Id: character.partnerId,
                    lastModified: Date.now(),
                };
                addCharacter(newChar);
                onSelectCharacter(newChar.id);
            }
        } else {
            const newChild: Character = {
                id: generateId(),
                speciesId,
                name: `Kind von ${character.name}`,
                description: '',
                traits: character.traits ?? species?.traits ?? [],
                origin: character.origin ?? species?.origin,
                bodyDetails: character.bodyDetails ?? species?.bodyDetails,
                parent1Id: character.id,
                lastModified: Date.now(),
            };
            addCharacter(newChild);
            onSelectCharacter(newChild.id);
        }
    };


    return (
        <div className="flex flex-col w-full flex-1 min-h-[400px] bg-[#0a0a0e]">
            {/* Fixer Header – bleibt an Ort und Stelle */}
            <div className="shrink-0 px-8 pt-8 pb-4">
                <div className="flex items-center justify-between w-full">
                    <h3 className="text-sm font-medium text-white/70 uppercase tracking-wider">
                        Family-Tree
                    </h3>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 rounded-lg bg-white/5 border border-white/10 overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
                                className="p-2 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                                title="Verkleinern"
                            >
                                <ZoomOut size={14} />
                            </button>
                            <span className="px-2 text-[10px] font-medium text-white/80 min-w-[3rem] text-center">
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                type="button"
                                onClick={() => setZoom((z) => Math.min(2, z + 0.25))}
                                className="p-2 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                                title="Vergrößern"
                            >
                                <ZoomIn size={14} />
                            </button>
                        </div>
                    </div>
                </div>
                {characters.length > 0 && (
                    <p className="text-[10px] text-white/40 mt-2">
                        Klick: Figur bearbeiten • Linien zeigen Eltern-Kind-Beziehungen
                    </p>
                )}
            </div>

            {/* Nur der Tree-Bereich scrollt und zoomt – per Drag verschiebbar, Tree zentriert */}
            <div
                ref={containerRef}
                className="flex-1 min-h-0 overflow-auto px-8 pb-8 cursor-grab active:cursor-grabbing select-none touch-none min-h-[200px] flex justify-center"
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
            >
                {characters.length === 0 ? (
                    <div className="min-h-[300px] flex flex-col items-center justify-center py-20 text-white/60">
                        <Dna size={48} className="mb-4 opacity-50" />
                        <p className="text-sm mb-4">Noch keine Figuren dieser Species.</p>
                        <button
                            onClick={() => {
                                const newChar: Character = {
                                    id: generateId(),
                                    speciesId,
                                    name: species?.name ?? 'Erste Figur',
                                    description: species?.description ?? '',
                                    traits: species?.traits ?? [],
                                    origin: species?.origin,
                                    bodyDetails: species?.bodyDetails,
                                    cardImageUrl: species?.cardImageUrl,
                                    isFirstCardCharacter: true,
                                    lastModified: Date.now(),
                                };
                                addCharacter(newChar);
                                onSelectCharacter(newChar.id);
                            }}
                            className="px-5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-sm transition-all"
                        >
                            Erste Figur anlegen
                        </button>
                    </div>
                ) : blocks.length === 0 ? (
                    <div className="min-h-[300px] flex flex-col items-center justify-center py-20 text-amber-400/80">
                        <p className="text-sm mb-4">Figuren vorhanden, aber Stammbaum konnte nicht aufgebaut werden.</p>
                        <p className="text-xs text-white/40">Bitte prüfen Sie die Eltern-Zuordnungen.</p>
                    </div>
                ) : (
                    <div
                        className="relative inline-block shrink-0"
                        style={{
                            width: (width + 80) * zoom,
                            height: (height + 80) * zoom,
                        }}
                    >
                        <div
                            style={{
                                transform: `scale(${zoom})`,
                                transformOrigin: 'top left',
                                width: width + 80,
                                height: height + 80,
                            }}
                            className="relative"
                        >
                        <div className="relative" style={{ padding: 40 }}>
                            {blocks.map((block) => {
                                const p1 = block.parentPositions[0];
                                const p2 = block.parentPositions[1];
                                const parentBottom = FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + NODE_HEIGHT;
                                const childMidY = FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + NODE_HEIGHT + CONNECTION_GAP / 2;
                                const childTop = FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + NODE_HEIGHT + CONNECTION_GAP;

                                return (
                                    <div
                                        key={block.id}
                                        className="absolute rounded-lg border-2 border-white/35 bg-white/[0.03]"
                                        style={{
                                            left: block.x,
                                            top: block.y,
                                            width: block.width,
                                            height: block.height,
                                        }}
                                    >
                                        {/* Familienwappen – oberhalb der Familiengruppierung, mittig zentriert */}
                                        <div className="absolute top-0 left-0 right-0 flex justify-center pt-2">
                                            <div className="w-14 h-14 rounded-lg overflow-hidden border-2 border-amber-500/40 bg-gradient-to-b from-amber-900/40 to-amber-950/60 flex items-center justify-center shadow-lg">
                                                {familyCrests?.[block.id] ? (
                                                    <img src={familyCrests[block.id]} alt="Familienwappen" className="w-full h-full object-cover" />
                                                ) : (
                                                    <Shield size={28} className="text-amber-400/80" strokeWidth={1.5} />
                                                )}
                                            </div>
                                        </div>
                                        <div
                                            className="absolute left-0 right-0 h-9 flex items-center justify-center border-b border-white/20 cursor-text"
                                            style={{ top: FAMILY_CREST_HEIGHT }}
                                            onMouseDown={(e) => e.stopPropagation()}
                                            onTouchStart={(e) => e.stopPropagation()}
                                        >
                                            {editingFamilyId === block.id ? (
                                                <input
                                                    type="text"
                                                    value={familyNames[block.id] ?? block.familyName}
                                                    onChange={(e) => setFamilyName(block.id, e.target.value)}
                                                    onBlur={() => setEditingFamilyId(null)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            (e.target as HTMLInputElement).blur();
                                                        }
                                                        if (e.key === 'Escape') {
                                                            setFamilyName(block.id, '');
                                                            setEditingFamilyId(null);
                                                        }
                                                    }}
                                                    autoFocus
                                                    className="w-full max-w-[90%] text-xs font-semibold text-white/90 bg-white/10 border border-white/30 rounded px-2 py-1 text-center focus:outline-none focus:ring-1 focus:ring-white/50"
                                                />
                                            ) : (
                                                <span
                                                    onClick={() => setEditingFamilyId(block.id)}
                                                    className="text-xs font-semibold text-white/90 truncate hover:text-white hover:bg-white/10 rounded px-2 py-1 transition-colors"
                                                    title="Klicken zum Bearbeiten"
                                                >
                                                    {(familyNames?.[block.id]?.trim() || block.familyName) || 'Familie'}
                                                </span>
                                            )}
                                        </div>

                                        {/* Verbindungslinien: Partner (Herz), Eltern/Kinder (Baum-Icon) */}
                                        <svg className="absolute inset-0 pointer-events-none w-full h-full overflow-visible">
                                            {p2 && (
                                                <g>
                                                    <line
                                                        x1={p1.x + CARD_WIDTH}
                                                        y1={FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + CARD_HEIGHT / 2}
                                                        x2={p2.x}
                                                        y2={FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + CARD_HEIGHT / 2}
                                                        stroke="rgba(255,182,193,0.7)"
                                                        strokeWidth={2}
                                                    />
                                                    <foreignObject x={(p1.x + CARD_WIDTH + p2.x) / 2 - 10} y={FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + CARD_HEIGHT / 2 - 10} width={20} height={20}>
                                                        <div className="flex items-center justify-center w-full h-full bg-[#0a0a0e] rounded-full">
                                                            <Heart size={12} className="text-pink-400/90" strokeWidth={2.5} />
                                                        </div>
                                                    </foreignObject>
                                                </g>
                                            )}
                                            {block.childPositions.length > 0 && (
                                                <>
                                                    <line
                                                        x1={p1.x + CARD_WIDTH / 2}
                                                        y1={parentBottom}
                                                        x2={p1.x + CARD_WIDTH / 2}
                                                        y2={childMidY}
                                                        stroke="rgba(144,238,144,0.6)"
                                                        strokeWidth={2}
                                                    />
                                                    {p2 && (
                                                        <line
                                                            x1={p2.x + CARD_WIDTH / 2}
                                                            y1={parentBottom}
                                                            x2={p2.x + CARD_WIDTH / 2}
                                                            y2={childMidY}
                                                            stroke="rgba(144,238,144,0.6)"
                                                            strokeWidth={2}
                                                        />
                                                    )}
                                                    {block.childPositions.map((ch) => {
                                                        const slotCenterX = ch.x + ch.slotWidth / 2;
                                                        const midParentX = p2 ? (p1.x + CARD_WIDTH + p2.x) / 2 : p1.x + CARD_WIDTH / 2;
                                                        return (
                                                            <g key={ch.character.id}>
                                                                <line
                                                                    x1={midParentX}
                                                                    y1={childMidY}
                                                                    x2={slotCenterX}
                                                                    y2={childMidY}
                                                                    stroke="rgba(144,238,144,0.6)"
                                                                    strokeWidth={2}
                                                                />
                                                                <line
                                                                    x1={slotCenterX}
                                                                    y1={childMidY}
                                                                    x2={slotCenterX}
                                                                    y2={childTop}
                                                                    stroke="rgba(144,238,144,0.6)"
                                                                    strokeWidth={2}
                                                                />
                                                            </g>
                                                        );
                                                    })}
                                                    <foreignObject x={(p2 ? (p1.x + CARD_WIDTH + p2.x) / 2 : p1.x + CARD_WIDTH / 2) - 10} y={childMidY - 10} width={20} height={20}>
                                                        <div className="flex items-center justify-center w-full h-full bg-[#0a0a0e] rounded-full" title="Eltern-Kind-Verbindung">
                                                            <TreeDeciduous size={12} className="text-emerald-400/90" strokeWidth={2} />
                                                        </div>
                                                    </foreignObject>
                                                    {block.childPositions.map((ch) => {
                                                        if (!ch.partner) return null;
                                                        const childCenterX = ch.x + CARD_WIDTH / 2;
                                                        const partnerCenterX = ch.x + CARD_WIDTH + COUPLE_GAP + CARD_WIDTH / 2;
                                                        const coupleMidY = FAMILY_CREST_HEIGHT + FAMILY_HEADER_HEIGHT + NODE_HEIGHT + CONNECTION_GAP + CARD_HEIGHT / 2;
                                                        return (
                                                            <g key={`partner-${ch.character.id}-${ch.partner.id}`}>
                                                                <line
                                                                    x1={childCenterX}
                                                                    y1={coupleMidY}
                                                                    x2={partnerCenterX}
                                                                    y2={coupleMidY}
                                                                    stroke="rgba(255,182,193,0.7)"
                                                                    strokeWidth={2}
                                                                />
                                                                <foreignObject x={(childCenterX + partnerCenterX) / 2 - 10} y={coupleMidY - 10} width={20} height={20}>
                                                                    <div className="flex items-center justify-center w-full h-full bg-[#0a0a0e] rounded-full">
                                                                        <Heart size={12} className="text-pink-400/90" strokeWidth={2.5} />
                                                                    </div>
                                                                </foreignObject>
                                                            </g>
                                                        );
                                                    })}
                                                </>
                                            )}
                                        </svg>

                                        {block.parentPositions.map((pos) => (
                                            <div key={pos.character.id} className="absolute flex flex-col" style={{ left: pos.x, top: pos.y, width: NODE_WIDTH }}>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleNodeClick(pos.character.id)}
                                                        onDoubleClick={() => handleNodeDoubleClick(pos.character.id)}
                                                        className={clsx('rounded-lg overflow-hidden flex flex-col transition-all text-left shrink-0', 'border border-white/20 hover:border-white/40 hover:z-10', 'bg-[#141418]')}
                                                        style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                                                    >
                                                        <div className="shrink-0 h-10 flex items-center justify-center px-3 border-b border-white/10">
                                                            <h3 className="text-sm font-medium text-white truncate max-w-full">{pos.character.name}</h3>
                                                        </div>
                                                        <div className="shrink-0 flex-1 min-h-0 px-2 py-2">
                                                            <div className="relative w-full h-full min-h-[180px] rounded overflow-hidden bg-white/5" style={{ background: pos.character.cardImageUrl ? undefined : 'rgba(16,185,129,0.08)' }}>
                                                                {pos.character.cardImageUrl ? (
                                                                    <img src={pos.character.cardImageUrl} alt={pos.character.name} className="absolute inset-0 w-full h-full object-cover" />
                                                                ) : (
                                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                                        <Dna size={36} className="text-white/30" strokeWidth={1.5} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                    {!pos.isPartner && (
                                                        <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); setPartnerModal({ character: pos.character }); }} className="shrink-0 w-9 h-9 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors" title="Partner hinzufügen">
                                                            <UserPlus size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                                {pos.character.partnerId ? (
                                                    <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleAddChild(pos.character); }} className="mt-1.5 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 text-[10px] font-medium transition-colors" title="Kind hinzufügen">
                                                        <Baby size={12} /> Kind
                                                    </button>
                                                ) : (
                                                    <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); setPartnerModal({ character: pos.character }); }} className="mt-1.5 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 text-[10px] font-medium transition-colors" title="Partner für Kinder">
                                                        <Heart size={12} /> Partner
                                                    </button>
                                                )}
                                            </div>
                                        ))}

                                        {block.childPositions.map((pos) => (
                                            <div key={pos.character.id} className="absolute flex flex-col" style={{ left: pos.x, top: pos.y, width: pos.slotWidth }}>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleNodeClick(pos.character.id)}
                                                        onDoubleClick={() => handleNodeDoubleClick(pos.character.id)}
                                                        className={clsx('rounded-lg overflow-hidden flex flex-col transition-all text-left shrink-0', 'border border-white/20 hover:border-white/40 hover:z-10', 'bg-[#141418]')}
                                                        style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                                                    >
                                                        <div className="shrink-0 h-10 flex items-center justify-center px-3 border-b border-white/10">
                                                            <h3 className="text-sm font-medium text-white truncate max-w-full">{pos.character.name}</h3>
                                                        </div>
                                                        <div className="shrink-0 flex-1 min-h-0 px-2 py-2">
                                                            <div className="relative w-full h-full min-h-[180px] rounded overflow-hidden bg-white/5" style={{ background: pos.character.cardImageUrl ? undefined : 'rgba(16,185,129,0.08)' }}>
                                                                {pos.character.cardImageUrl ? (
                                                                    <img src={pos.character.cardImageUrl} alt={pos.character.name} className="absolute inset-0 w-full h-full object-cover" />
                                                                ) : (
                                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                                        <Dna size={36} className="text-white/30" strokeWidth={1.5} />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                    {pos.partner ? (
                                                        <div className="relative shrink-0">
                                                            <button
                                                                onClick={() => handleNodeClick(pos.partner!.id)}
                                                                onDoubleClick={() => handleNodeDoubleClick(pos.partner!.id)}
                                                                className={clsx('rounded-lg overflow-hidden flex flex-col transition-all text-left shrink-0', 'border border-white/20 hover:border-white/40 hover:z-10', 'bg-[#141418]')}
                                                                style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
                                                            >
                                                                {pos.isExternalPartner && (
                                                                    <div className="absolute top-1.5 right-1.5 z-10 p-1 rounded-md bg-amber-500/30 border border-amber-400/50" title="Externer Partner (aus anderer Familiengruppierung)">
                                                                        <Link size={12} className="text-amber-300" strokeWidth={2.5} />
                                                                    </div>
                                                                )}
                                                                <div className="shrink-0 h-10 flex items-center justify-center px-3 border-b border-white/10">
                                                                    <h3 className="text-sm font-medium text-white truncate max-w-full">{pos.partner.name}</h3>
                                                                </div>
                                                                <div className="shrink-0 flex-1 min-h-0 px-2 py-2">
                                                                    <div className="relative w-full h-full min-h-[180px] rounded overflow-hidden bg-white/5" style={{ background: pos.partner.cardImageUrl ? undefined : 'rgba(16,185,129,0.08)' }}>
                                                                        {pos.partner.cardImageUrl ? (
                                                                            <img src={pos.partner.cardImageUrl} alt={pos.partner.name} className="absolute inset-0 w-full h-full object-cover" />
                                                                        ) : (
                                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                                                <Dna size={36} className="text-white/30" strokeWidth={1.5} />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); setPartnerModal({ character: pos.character }); }} className="shrink-0 w-9 h-9 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors" title="Partner hinzufügen">
                                                            <UserPlus size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                                {pos.character.partnerId ? (
                                                    <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); handleAddChild(pos.character); }} className="mt-1.5 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 text-[10px] font-medium transition-colors" title="Kind hinzufügen">
                                                        <Baby size={12} /> Kind
                                                    </button>
                                                ) : (
                                                    <button type="button" onClick={(e) => { e.stopPropagation(); e.preventDefault(); setPartnerModal({ character: pos.character }); }} className="mt-1.5 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 text-[10px] font-medium transition-colors" title="Partner für Kinder">
                                                        <Heart size={12} /> Partner
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Partner-Auswahl-Modal */}
            {partnerModal && (
                <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-cosmic-dark border border-white/15 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-4 border-b border-white/10 flex items-center justify-between">
                            <h3 className="text-lg font-medium text-white">
                                Partner für {partnerModal.character.name}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPartnerModal(null)}
                                className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-4 space-y-4">
                            <button
                                type="button"
                                onClick={() => handleAddPartnerNew(partnerModal.character)}
                                className="w-full flex items-center gap-3 p-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 transition-colors"
                            >
                                <UserPlus size={24} />
                                <div className="text-left">
                                    <span className="font-medium block">Neue Figur erstellen</span>
                                    <span className="text-sm text-emerald-300/70">Erstellt eine neue Figur und verknüpft sie als Partner</span>
                                </div>
                            </button>
                            <div>
                                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-2">Bestehende Figur verknüpfen</p>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {characters
                                        .filter((c) => c.id !== partnerModal.character.id && c.id !== partnerModal.character.partnerId)
                                        .map((c) => (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => handleLinkPartner(partnerModal.character, c.id)}
                                                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition-colors"
                                            >
                                                <span className="font-medium text-white">{c.name}</span>
                                            </button>
                                        ))}
                                    {characters.filter((c) => c.id !== partnerModal.character.id && c.id !== partnerModal.character.partnerId).length === 0 && (
                                        <p className="text-white/40 text-sm py-2">Keine weiteren Figuren ohne Partner.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
