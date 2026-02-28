import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Cylinder } from '@react-three/drei';
import * as THREE from 'three';

function hashToColor(str: string): string {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    }
    const hue = Math.abs(h % 360);
    return `hsl(${hue}, 60%, 55%)`;
}

function hashToDarkColor(str: string): string {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    }
    const hue = Math.abs(h % 360);
    return `hsl(${hue}, 50%, 25%)`;
}

function hashToLightColor(str: string): string {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    }
    const hue = Math.abs(h % 360);
    return `hsl(${hue}, 45%, 75%)`;
}

function hashToShadowColor(str: string): string {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    }
    const hue = Math.abs(h % 360);
    return `hsl(${hue}, 55%, 38%)`;
}

export interface SpeciesBodyDetails {
    head?: string;
    torso?: string;
    legs?: string;
    arms?: string;
}

interface SpeciesFigureProps {
    name: string;
    traits: string[];
    description?: string;
    bodyDetails?: SpeciesBodyDetails;
}

export function parseSpeciesFeatures(
    traits: string[],
    description: string,
    bodyDetails?: SpeciesBodyDetails
): {
    bioluminescent: boolean;
    aquatic: boolean;
    furry: boolean;
    reptilian: boolean;
    avian: boolean;
    insectoid: boolean;
    tall: boolean;
    small: boolean;
} {
    const allText = [
        description,
        ...traits,
        bodyDetails?.head ?? '',
        bodyDetails?.torso ?? '',
        bodyDetails?.legs ?? '',
        bodyDetails?.arms ?? '',
    ]
        .join(' ')
        .toLowerCase();
    const has = (keywords: string[]) => keywords.some((k) => allText.includes(k));
    return {
        bioluminescent: has(['biolumineszent', 'bioluminescent', 'glow', 'leucht', 'leuchtend', 'luminesc', 'glühend', 'gluehend', 'strahlend']),
        aquatic: has(['amphibisch', 'amphib', 'aquatisch', 'aquatic', 'wasser', 'ocean', 'marine', 'kiemen', 'schwimm', 'flosse', 'flossen', 'unterwasser']),
        furry: has(['pelzig', 'fell', 'fuzzy', 'haar', 'haare', 'flausch', 'behaart', 'pelz']),
        reptilian: has(['reptil', 'reptilian', 'schupp', 'schuppen', 'schuppig', 'echse', 'kralle', 'klauen', 'eidechse']),
        avian: has(['vogel', 'vögel', 'voegel', 'flügel', 'fluegel', 'federn', 'avian', 'schnabel', 'schnäbel']),
        insectoid: has(['insekt', 'chitin', 'panzer', 'facetten', 'antenne', 'antennen', 'fühler', 'fuehler', 'sechsbein']),
        tall: has(['groß', 'gross', 'große', 'grosse', 'hoch', 'lang', 'tall', 'schlank', 'langgliedrig', 'riesig']),
        small: has(['klein', 'winzig', 'zwerg', 'small', 'kompakt', 'gedrungen', 'kurz']),
    };
}

const SHADOW_PROPS = { castShadow: true, receiveShadow: true };

export const SpeciesFigure: React.FC<SpeciesFigureProps> = ({ name, traits, description = '', bodyDetails }) => {
    const groupRef = useRef<THREE.Group>(null);
    const color = name ? hashToColor(name) : '#34d399';
    const darkColor = name ? hashToDarkColor(name) : '#166534';
    const lightColor = name ? hashToLightColor(name) : '#6ee7b7';
    const shadowColor = name ? hashToShadowColor(name) : '#047857';

    const features = useMemo(
        () => parseSpeciesFeatures(traits, description, bodyDetails),
        [traits, description, bodyDetails]
    );
    const { bioluminescent: hasBioluminescent, aquatic: hasAquatic, furry: hasFurry, reptilian: hasReptilian, avian: hasAvian, insectoid: hasInsectoid, tall: isTall, small: isSmall } = features;

    const scale = useMemo(() => {
        if (isTall) return 1.12;
        if (isSmall) return 0.88;
        return 1;
    }, [isTall, isSmall]);

    const toonGradient = useMemo(() => {
        const tex = new THREE.CanvasTexture(
            (() => {
                const c = document.createElement('canvas');
                c.width = 4;
                c.height = 4;
                const ctx = c.getContext('2d')!;
                const g = ctx.createLinearGradient(0, 0, 0, 4);
                g.addColorStop(0, '#1a1a1a');
                g.addColorStop(0.25, '#555555');
                g.addColorStop(0.5, '#999999');
                g.addColorStop(0.75, '#dddddd');
                g.addColorStop(1, '#ffffff');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, 4, 4);
                return c;
            })()
        );
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
        return tex;
    }, []);

    useFrame((_, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.3;
        }
    });

    const ToonMat = ({ c, emissive = false, shadowed = false }: { c: string; emissive?: boolean; shadowed?: boolean }) => (
        <meshToonMaterial
            color={shadowed ? shadowColor : c}
            gradientMap={toonGradient}
            emissive={emissive && hasBioluminescent ? c : '#000000'}
            emissiveIntensity={emissive && hasBioluminescent ? 0.35 : 0}
        />
    );

    return (
        <group ref={groupRef} position={[0, 0, 0]} scale={scale}>
            {/* Kopf */}
            <Sphere args={[0.5, 16, 14]} position={[0, 1.8, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} emissive />
            </Sphere>

            {/* Ohren / Antennen (Insekt) / Federtuffs (Vogel) */}
            {hasInsectoid ? (
                <>
                    <mesh position={[-0.4, 2.15, 0.1]} castShadow>
                        <cylinderGeometry args={[0.02, 0.02, 0.35, 6]} />
                        <ToonMat c={darkColor} />
                    </mesh>
                    <mesh position={[0.4, 2.15, 0.1]} castShadow>
                        <cylinderGeometry args={[0.02, 0.02, 0.35, 6]} />
                        <ToonMat c={darkColor} />
                    </mesh>
                </>
            ) : hasAvian ? (
                <>
                    <mesh position={[-0.38, 2.08, 0.15]} castShadow>
                        <coneGeometry args={[0.08, 0.2, 6]} />
                        <ToonMat c={color} />
                    </mesh>
                    <mesh position={[0.38, 2.08, 0.15]} castShadow>
                        <coneGeometry args={[0.08, 0.2, 6]} />
                        <ToonMat c={color} />
                    </mesh>
                </>
            ) : (
                <>
                    <Sphere args={[0.12, 8, 6]} position={[-0.42, 2.05, 0]} {...SHADOW_PROPS}>
                        <ToonMat c={color} />
                    </Sphere>
                    <Sphere args={[0.12, 8, 6]} position={[0.42, 2.05, 0]} {...SHADOW_PROPS}>
                        <ToonMat c={color} />
                    </Sphere>
                </>
            )}

            {/* Augen – Standard oder Facetten (Insekt) */}
            {hasInsectoid ? (
                <>
                    <Sphere args={[0.12, 8, 6]} position={[-0.2, 1.88, 0.42]} {...SHADOW_PROPS}>
                        <meshToonMaterial color="#0a0a0a" gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.12, 8, 6]} position={[0.2, 1.88, 0.42]} {...SHADOW_PROPS}>
                        <meshToonMaterial color="#0a0a0a" gradientMap={toonGradient} />
                    </Sphere>
                </>
            ) : (
                <>
                    <Sphere args={[0.1, 10, 8]} position={[-0.2, 1.88, 0.42]} {...SHADOW_PROPS}>
                        <meshToonMaterial color="#0d0d0d" gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.1, 10, 8]} position={[0.2, 1.88, 0.42]} {...SHADOW_PROPS}>
                        <meshToonMaterial color="#0d0d0d" gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.05, 6, 5]} position={[-0.2, 1.9, 0.5]}>
                        <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.05, 6, 5]} position={[0.2, 1.9, 0.5]}>
                        <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.035, 4, 3]} position={[-0.22, 1.92, 0.54]}>
                        <meshBasicMaterial color="#ffffff" />
                    </Sphere>
                    <Sphere args={[0.035, 4, 3]} position={[0.18, 1.92, 0.54]}>
                        <meshBasicMaterial color="#ffffff" />
                    </Sphere>
                </>
            )}

            {/* Augenbrauen (nicht bei Insekt/Vogel) */}
            {!hasInsectoid && !hasAvian && (
                <>
                    <Cylinder args={[0.02, 0.02, 0.2, 4]} position={[-0.2, 2.0, 0.48]} rotation={[0, 0, 0.15]} {...SHADOW_PROPS}>
                        <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                    </Cylinder>
                    <Cylinder args={[0.02, 0.02, 0.2, 4]} position={[0.2, 2.0, 0.48]} rotation={[0, 0, -0.15]} {...SHADOW_PROPS}>
                        <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                    </Cylinder>
                </>
            )}

            {/* Nase/Schnauze – oder Schnabel (Vogel) / Reptil-Schnauze */}
            {hasAvian ? (
                <mesh position={[0, 1.72, 0.55]} rotation={[0.2, 0, 0]} castShadow>
                    <coneGeometry args={[0.06, 0.2, 6]} />
                    <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                </mesh>
            ) : (
                <>
                    <Sphere args={[hasReptilian ? 0.14 : 0.12, 10, 8]} position={[0, 1.7, 0.5]} {...SHADOW_PROPS}>
                        <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.06, 6, 5]} position={[0, 1.68, 0.58]}>
                        <meshToonMaterial color="#1a1a1a" gradientMap={toonGradient} />
                    </Sphere>
                </>
            )}

            {/* Mund – kleine Linie (nicht bei Vogel/Schnabel) */}
            {!hasAvian && (
                <Cylinder args={[0.015, 0.015, 0.12, 4]} position={[0, 1.62, 0.52]} rotation={[0, 0, Math.PI / 2]} {...SHADOW_PROPS}>
                    <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
                </Cylinder>
            )}

            {/* Wangen – leichte Röte (nicht bei Reptil/Insekt/Vogel) */}
            {!hasReptilian && !hasInsectoid && !hasAvian && (
                <>
                    <Sphere args={[0.06, 6, 5]} position={[-0.35, 1.75, 0.35]}>
                        <meshToonMaterial color={lightColor} gradientMap={toonGradient} />
                    </Sphere>
                    <Sphere args={[0.06, 6, 5]} position={[0.35, 1.75, 0.35]}>
                        <meshToonMaterial color={lightColor} gradientMap={toonGradient} />
                    </Sphere>
                </>
            )}

            {/* Hals – mit Adamsapfel */}
            <Cylinder args={[0.16, 0.22, 0.32, 10]} position={[0, 1.4, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Sphere args={[0.08, 6, 5]} position={[0, 1.35, 0.05]}>
                <ToonMat c={color} shadowed />
            </Sphere>

            {/* Schlüsselbein */}
            <Cylinder args={[0.03, 0.03, 0.35, 4]} position={[-0.25, 1.32, 0.15]} rotation={[0, 0, 0.4]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>
            <Cylinder args={[0.03, 0.03, 0.35, 4]} position={[0.25, 1.32, 0.15]} rotation={[0, 0, -0.4]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>

            {/* Schultern */}
            <Sphere args={[0.24, 10, 8]} position={[-0.38, 1.22, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>
            <Sphere args={[0.24, 10, 8]} position={[0.38, 1.22, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>

            {/* Brustkorb */}
            <Cylinder args={[0.4, 0.5, 0.5, 12]} position={[0, 1.0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} emissive />
            </Cylinder>

            {/* Bauch – Unterkörper leicht schattiert */}
            <Cylinder args={[0.42, 0.38, 0.4, 12]} position={[0, 0.65, 0.02]} {...SHADOW_PROPS}>
                <ToonMat c={color} emissive shadowed />
            </Cylinder>
            <Sphere args={[0.36, 10, 8]} position={[0, 0.48, 0.1]} {...SHADOW_PROPS}>
                <meshToonMaterial
                    color={shadowColor}
                    gradientMap={toonGradient}
                    emissive={hasBioluminescent ? color : '#000000'}
                    emissiveIntensity={hasBioluminescent ? 0.12 : 0}
                />
            </Sphere>

            {/* Linker Arm – Unterarm/Hand leicht schattiert */}
            <Cylinder args={[0.1, 0.14, 0.38, 8]} position={[-0.52, 1.12, 0]} rotation={[0, 0, 0.5]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>
            <Sphere args={[0.1, 6, 5]} position={[-0.68, 0.98, 0.08]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>
            <Cylinder args={[0.07, 0.09, 0.32, 6]} position={[-0.82, 0.82, 0.15]} rotation={[0.25, 0, 0.55]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Sphere args={[0.08, 6, 5]} position={[-0.95, 0.68, 0.22]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Sphere args={[0.09, 8, 6]} position={[-1.0, 0.58, 0.28]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Cylinder args={[0.025, 0.025, 0.12, 4]} position={[-1.05, 0.5, 0.35]} rotation={[0.3, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Cylinder args={[0.02, 0.02, 0.1, 4]} position={[-1.02, 0.48, 0.38]} rotation={[0.4, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Cylinder args={[0.02, 0.02, 0.1, 4]} position={[-0.98, 0.48, 0.38]} rotation={[0.4, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>

            {/* Rechter Arm – Unterarm/Hand leicht schattiert */}
            <Cylinder args={[0.1, 0.14, 0.38, 8]} position={[0.52, 1.12, 0]} rotation={[0, 0, -0.5]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>
            <Sphere args={[0.1, 6, 5]} position={[0.68, 0.98, 0.08]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>
            <Cylinder args={[0.07, 0.09, 0.32, 6]} position={[0.82, 0.82, 0.15]} rotation={[0.25, 0, -0.55]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Sphere args={[0.08, 6, 5]} position={[0.95, 0.68, 0.22]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Sphere args={[0.09, 8, 6]} position={[1.0, 0.58, 0.28]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Cylinder args={[0.025, 0.025, 0.12, 4]} position={[1.05, 0.5, 0.35]} rotation={[0.3, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Cylinder args={[0.02, 0.02, 0.1, 4]} position={[1.02, 0.48, 0.38]} rotation={[0.4, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Cylinder args={[0.02, 0.02, 0.1, 4]} position={[0.98, 0.48, 0.38]} rotation={[0.4, 0, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>

            {/* Linkes Bein – Unterschenkel leicht schattiert */}
            <Cylinder args={[0.16, 0.2, 0.38, 8]} position={[-0.22, -0.02, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>
            <Sphere args={[0.14, 6, 5]} position={[-0.24, -0.22, 0.02]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>
            <Cylinder args={[0.11, 0.13, 0.32, 6]} position={[-0.24, -0.42, 0.05]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Sphere args={[0.1, 6, 5]} position={[-0.24, -0.58, 0.08]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Sphere args={[0.13, 8, 6]} position={[-0.24, -0.68, 0.12]} {...SHADOW_PROPS}>
                <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
            </Sphere>

            {/* Rechtes Bein – Unterschenkel leicht schattiert */}
            <Cylinder args={[0.16, 0.2, 0.38, 8]} position={[0.22, -0.02, 0]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Cylinder>
            <Sphere args={[0.14, 6, 5]} position={[0.24, -0.22, 0.02]} {...SHADOW_PROPS}>
                <ToonMat c={color} />
            </Sphere>
            <Cylinder args={[0.11, 0.13, 0.32, 6]} position={[0.24, -0.42, 0.05]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Cylinder>
            <Sphere args={[0.1, 6, 5]} position={[0.24, -0.58, 0.08]} {...SHADOW_PROPS}>
                <ToonMat c={color} shadowed />
            </Sphere>
            <Sphere args={[0.13, 8, 6]} position={[0.24, -0.68, 0.12]} {...SHADOW_PROPS}>
                <meshToonMaterial color={darkColor} gradientMap={toonGradient} />
            </Sphere>

            {/* Aquatic: Flosse/Kamm – detaillierter */}
            {hasAquatic && (
                <group position={[0, 2.2, 0]} rotation={[0.3, 0, 0]}>
                    <mesh castShadow>
                        <coneGeometry args={[0.22, 0.45, 12]} />
                        <meshToonMaterial
                            color={color}
                            gradientMap={toonGradient}
                            transparent
                            opacity={0.9}
                        />
                    </mesh>
                    <mesh position={[0, 0.25, 0]} castShadow>
                        <coneGeometry args={[0.15, 0.3, 8]} />
                        <meshToonMaterial color={color} gradientMap={toonGradient} transparent opacity={0.8} />
                    </mesh>
                </group>
            )}

            {/* Pelzig: kleine Fell-Spikes */}
            {hasFurry && (
                <>
                    {[-0.3, 0, 0.3].map((x) => (
                        <mesh key={x} position={[x, 1.95, 0.25]} castShadow>
                            <coneGeometry args={[0.04, 0.12, 4]} />
                            <ToonMat c={color} />
                        </mesh>
                    ))}
                </>
            )}

            {/* Reptil: Rückenkamm / Schuppenkamm */}
            {hasReptilian && (
                <group position={[0, 1.2, -0.35]}>
                    {[-0.35, -0.15, 0.05, 0.25, 0.45].map((y, i) => (
                        <mesh key={i} position={[0, y, 0]} castShadow>
                            <coneGeometry args={[0.06, 0.15, 4]} />
                            <ToonMat c={darkColor} />
                        </mesh>
                    ))}
                </group>
            )}

        </group>
    );
};
