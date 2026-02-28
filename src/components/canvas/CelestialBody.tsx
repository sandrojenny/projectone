import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Torus } from '@react-three/drei';
import * as THREE from 'three';
import { type CelestialBody, DEFAULT_VISUAL_SETTINGS } from '../../store/useStore';
import { createAtmosphereMaterial } from '../../shaders/atmosphereFresnel';
import { injectEarthBlend } from '../../shaders/earthBlendInjection';
import { getSharedEarthTexture } from '../../utils/earthTexture';

interface CelestialBodyProps {
    body: CelestialBody;
    isSelected: boolean;
    onClick: () => void;
    worldTexture?: THREE.CanvasTexture | null;
    worldNormalMap?: THREE.CanvasTexture | null;
    worldRoughnessMap?: THREE.CanvasTexture | null;
    worldEarthMaskMap?: THREE.CanvasTexture | null;
}

export const CelestialBodyComponent: React.FC<CelestialBodyProps> = ({ body, isSelected, onClick, worldTexture, worldNormalMap, worldRoughnessMap, worldEarthMaskMap }) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);
    const coreRef = useRef<THREE.Mesh>(null);
    const atmoRef = useRef<THREE.Mesh>(null);

    const surfaceRef = useRef<THREE.MeshStandardMaterial>(null);
    const planetSurfaceRef = useRef<THREE.MeshStandardMaterial>(null);
    const coronaRef = useRef<THREE.Material>(null);

    const vs = body.visual || DEFAULT_VISUAL_SETTINGS;

    // Derived properties for visual fidelity
    const isHighEnergyCore = ['molten', 'energy', 'dual'].includes(vs.core.type);
    const surfaceOpacity = isHighEnergyCore ? 0.85 : 1.0;

    // Orbital & Solar animation
    useFrame((state, delta) => {
        const time = state.clock.elapsedTime;

        if (groupRef.current && body.orbitRadius > 0) {
            const angleDeg = body.orbitAngle ?? 0;
            const angleRad = (angleDeg * Math.PI) / 180;
            groupRef.current.rotation.y = angleRad + time * (body.orbitSpeed ?? 0) * 0.5;
        }

        // Self rotation logic
        if (meshRef.current) {
            meshRef.current.rotation.y += delta * 0.5;
        }

        // Core Pulsation & specialized behavior
        if (coreRef.current && vs?.core.visibility !== 'hidden') {
            const pulseSpeed = vs.core.pulse === 'slow' ? 0.8 : vs.core.pulse === 'rhythmic' ? 2.5 : vs.core.pulse === 'chaotic' ? 5.0 : 0;
            const pulseIntensity = vs.core.pulse === 'static' ? 0 : 0.04;
            const pulseAmount = 1 + Math.sin(time * pulseSpeed) * pulseIntensity;

            // Energy core has a more intense vibration
            if (vs.core.type === 'energy') {
                const vibration = Math.sin(time * 15) * 0.01;
                coreRef.current.scale.set(pulseAmount + vibration, pulseAmount + vibration, pulseAmount + vibration);
            } else {
                coreRef.current.scale.set(pulseAmount, pulseAmount, pulseAmount);
            }
        }

        // Atmosphere Drift
        if (atmoRef.current && vs?.atmosphere.motion !== 'static') {
            atmoRef.current.rotation.y += delta * 0.2;
        }

        // Solar effects: Pulse intensity and distort surface
        if (body.type === 'sun' && surfaceRef.current) {
            surfaceRef.current.emissiveIntensity = 2.0 + Math.sin(time * 2) * 0.8;
        }
    });

    const surfaceMaterial = useMemo(() => {
        if (body.type === 'sun') {
            return (
                <meshStandardMaterial
                    ref={surfaceRef}
                    color={body.color}
                    emissive={body.color}
                    emissiveIntensity={2}
                    toneMapped={false}
                />
            );
        }

        interface SurfaceProps {
            roughness: number;
            metalness: number;
            emissive?: string;
            emissiveIntensity?: number;
            transparent?: boolean;
            opacity?: number;
        }

        const typeProps: Record<string, SurfaceProps> = {
            rocky:   { roughness: 0.8, metalness: 0.2 },
            lava:    { roughness: 0.4, metalness: 0.1, emissive: '#ff4400', emissiveIntensity: 0.3 },
            ice:     { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 },
            ocean:   { roughness: 0.0, metalness: 0.3, transparent: true, opacity: 0.9 },
            sand:    { roughness: 0.9, metalness: 0.05 },
            metal:   { roughness: 0.3, metalness: 0.7 },
            crystal: { roughness: 0.15, metalness: 0.4, emissive: '#6040a0', emissiveIntensity: 0.15 },
            organic: { roughness: 0.7, metalness: 0.05, emissive: '#204010', emissiveIntensity: 0.1 },
            gaseous: { roughness: 1.0, metalness: 0.0, transparent: true, opacity: 0.6 },
        };

        const surfaceType = vs?.surface.type || 'rocky';
        const props: SurfaceProps = typeProps[surfaceType] ?? { roughness: 0.7, metalness: 0.2 };
        const hasTexture = !!worldTexture;

        const hasNormal = !!worldNormalMap;
        const hasRoughness = !!worldRoughnessMap;

        return (
            <meshStandardMaterial
                ref={planetSurfaceRef}
                map={hasTexture ? worldTexture : undefined}
                normalMap={hasNormal ? worldNormalMap : undefined}
                normalScale={hasNormal ? new THREE.Vector2(1.2, 1.2) : undefined}
                roughnessMap={hasRoughness ? worldRoughnessMap : undefined}
                color={hasTexture ? '#ffffff' : body.color}
                roughness={hasRoughness ? 1.0 : props.roughness}
                metalness={hasTexture ? 0.05 : props.metalness}
                emissive={props.emissive ?? '#000000'}
                emissiveIntensity={props.emissiveIntensity ?? 0}
                transparent={!hasTexture && (isHighEnergyCore || !!props.transparent)}
                opacity={hasTexture ? 1.0 : (props.opacity ?? surfaceOpacity)}
            />
        );
    }, [body.type, body.color, vs?.surface.type, isHighEnergyCore, surfaceOpacity, worldTexture, worldNormalMap, worldRoughnessMap]);

    useEffect(() => {
        if (body.type === 'sun') return;
        if (!planetSurfaceRef.current || !worldEarthMaskMap || !worldTexture) return;
        injectEarthBlend(planetSurfaceRef.current, getSharedEarthTexture(), worldEarthMaskMap, 2.6);
    }, [body.type, worldEarthMaskMap, worldTexture]);

    const hasAtmosphere = vs?.atmosphere.presence !== 'none';
    const atmoMaterial = useMemo(() => {
        if (!hasAtmosphere || body.type === 'sun') return null;
        const intensity =
            vs.atmosphere.presence === 'thin' ? 0.3 :
            vs.atmosphere.presence === 'moderate' ? 0.5 :
            vs.atmosphere.presence === 'dense' ? 0.8 : 0.2;
        return createAtmosphereMaterial(vs.atmosphere.color, intensity, 3.0);
    }, [hasAtmosphere, body.type, vs.atmosphere.presence, vs.atmosphere.color]);

    useEffect(() => {
        return () => { atmoMaterial?.dispose(); };
    }, [atmoMaterial]);

    return (
        <group ref={groupRef}>
            {/* Orbit Path */}
            {body.orbitRadius > 0 && (
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[body.orbitRadius - 0.02, body.orbitRadius + 0.02, 64]} />
                    <meshBasicMaterial
                        color={isSelected ? '#4A90E2' : '#ffffff'}
                        transparent
                        opacity={isSelected ? 0.4 : 0.1}
                        side={THREE.DoubleSide}
                    />
                </mesh>
            )}

            {/* LAYER 1: CORE (Inside) */}
            {vs?.core.visibility !== 'hidden' && (
                <group>
                    {/* The Physical Core */}
                    <Sphere ref={coreRef} args={[body.size * 0.4, 32, 32]} position={[body.orbitRadius, 0, 0]}>
                        <meshStandardMaterial
                            color={vs.core.type === 'molten' ? '#ff4400' : vs.core.type === 'energy' ? '#00f2ff' : vs.core.type === 'dual' ? '#ffcc00' : body.color}
                            emissive={vs.core.type === 'molten' ? '#ff2200' : vs.core.type === 'energy' ? '#00ccff' : vs.core.type === 'hollow' ? '#333333' : '#000000'}
                            emissiveIntensity={vs.core.type === 'hollow' ? 0.5 : 4}
                            wireframe={vs.core.type === 'hollow'}
                        />
                    </Sphere>

                    {/* Inner Glow / subsurface scattering simulator */}
                    {isHighEnergyCore && (
                        <Sphere args={[body.size * 0.45, 32, 32]} position={[body.orbitRadius, 0, 0]}>
                            <meshBasicMaterial
                                color={vs.core.type === 'energy' ? '#00f2ff' : '#ff4400'}
                                transparent
                                opacity={0.3}
                            />
                        </Sphere>
                    )}
                </group>
            )}

            {/* LAYER 2: SURFACE BODY */}
            <Sphere
                ref={meshRef}
                args={[body.size, 64, 64]}
                position={[body.orbitRadius, 0, 0]}
                onClick={(e) => {
                    e.stopPropagation();
                    onClick();
                }}
            >
                {surfaceMaterial}

                {/* Boiling Surface Layer (Sun Only) */}
                {body.type === 'sun' && (
                    <MeshDistortMaterial
                        color={body.color}
                        emissive={body.color}
                        emissiveIntensity={1}
                        distort={0.3}
                        speed={2}
                        transparent
                        opacity={0.6}
                    />
                )}

                {/* Selection Ring */}
                {isSelected && (
                    <Sphere args={[body.size * 1.2, 32, 32]}>
                        <meshBasicMaterial
                            color="#4A90E2"
                            transparent
                            opacity={0.2}
                            wireframe
                        />
                    </Sphere>
                )}
            </Sphere>

            {/* LAYER 3: ATMOSPHERE (Fresnel rim-lighting) */}
            {vs?.atmosphere.presence !== 'none' && atmoMaterial && (
                <Sphere
                    ref={atmoRef}
                    args={[body.size * 1.1, 64, 64]}
                    position={[body.orbitRadius, 0, 0]}
                >
                    <primitive object={atmoMaterial} attach="material" />
                </Sphere>
            )}

            {/* LAYER 4: RINGS */}
            {vs?.rings.presence !== 'none' && (
                <group position={[body.orbitRadius, 0, 0]} rotation={[Math.PI / 2 + vs.rings.tilt, 0, 0]}>
                    <Torus args={[body.size * 1.8, 0.05, 2, 64]}>
                        <meshStandardMaterial
                            color={vs.rings.material === 'ice' ? '#ffffff' : '#888888'}
                            transparent
                            opacity={0.6}
                        />
                    </Torus>
                    {vs.rings.presence === 'double' && (
                        <Torus args={[body.size * 2.1, 0.03, 2, 64]}>
                            <meshStandardMaterial
                                color={vs.rings.material === 'ice' ? '#ddf2ff' : '#666666'}
                                transparent
                                opacity={0.4}
                            />
                        </Torus>
                    )}
                </group>
            )}

            {/* Explosive Corona / Glow effect for sun */}
            {body.type === 'sun' && (
                <group position={[body.orbitRadius, 0, 0]}>
                    {/* Corona Layer */}
                    <Sphere args={[body.size * 1.15, 64, 64]}>
                        <MeshDistortMaterial
                            ref={coronaRef}
                            color={body.color}
                            emissive={body.color}
                            emissiveIntensity={2}
                            distort={0.6}
                            speed={4}
                            transparent
                            opacity={0.3}
                        />
                    </Sphere>

                    {/* Static Outer Glow */}
                    <Sphere args={[body.size * 1.6, 32, 32]}>
                        <meshBasicMaterial
                            color={body.color}
                            transparent
                            opacity={0.15}
                        />
                    </Sphere>
                </group>
            )}
        </group>
    );
};
