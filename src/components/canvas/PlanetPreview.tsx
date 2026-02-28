import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';
import type { CelestialBody } from '../../store/useStore';
import { createAtmosphereMaterial } from '../../shaders/atmosphereFresnel';
import type { WorldTextureSet } from '../../hooks/useWorldTexture';

interface PlanetPreviewSceneProps {
    planet: CelestialBody;
    worldTexture?: WorldTextureSet | null;
}

function PlanetPreviewScene({ planet, worldTexture }: PlanetPreviewSceneProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const atmoRef = useRef<THREE.Mesh>(null);

    const vs = planet?.visual;
    const hasAtmo = !!(vs?.atmosphere?.presence && vs.atmosphere.presence !== 'none');
    const atmoColor = vs?.atmosphere?.color ?? '#87ceeb';
    const atmoIntensity =
        vs?.atmosphere?.presence === 'thin' ? 0.3 :
        vs?.atmosphere?.presence === 'moderate' ? 0.5 :
        vs?.atmosphere?.presence === 'dense' ? 0.7 : 0.2;

    const atmoMaterial = useMemo(() => {
        if (!hasAtmo) return null;
        return createAtmosphereMaterial(atmoColor, atmoIntensity, 2.5);
    }, [hasAtmo, atmoColor, atmoIntensity]);

    useEffect(() => {
        return () => { atmoMaterial?.dispose(); };
    }, [atmoMaterial]);

    useFrame((_, delta) => {
        if (meshRef.current) meshRef.current.rotation.y += delta * 0.4;
        if (atmoRef.current) atmoRef.current.rotation.y += delta * 0.15;
    });

    const hasTexture = !!worldTexture?.colorMap;
    const surfaceProps = useMemo(() => {
        if (hasTexture && worldTexture) {
            return {
                map: worldTexture.colorMap,
                normalMap: worldTexture.normalMap ?? undefined,
                normalScale: worldTexture.normalMap ? new THREE.Vector2(1.2, 1.2) : undefined,
                roughnessMap: worldTexture.roughnessMap ?? undefined,
                color: '#ffffff' as const,
                roughness: 1.0,
                metalness: 0.05,
            };
        }
        return {
            color: planet.color ?? '#4a8c6a',
            roughness: 0.8,
            metalness: 0.1,
        };
    }, [hasTexture, worldTexture, planet.color]);

    return (
        <group>
            <Sphere ref={meshRef} args={[1, 32, 24]}>
                <meshStandardMaterial {...surfaceProps} />
            </Sphere>
            {hasAtmo && atmoMaterial && (
                <Sphere ref={atmoRef} args={[1.08, 32, 24]}>
                    <primitive object={atmoMaterial} attach="material" />
                </Sphere>
            )}
        </group>
    );
}

interface PlanetPreviewProps {
    planet: CelestialBody;
    worldTexture?: WorldTextureSet | null;
    className?: string;
}

export const PlanetPreview: React.FC<PlanetPreviewProps> = ({ planet, worldTexture, className }) => {
    return (
        <div
            className={className}
            style={{
                aspectRatio: '16/10',
                minHeight: 140,
                height: 140,
                background: '#0d0d14',
                position: 'relative',
            }}
        >
            <Canvas
                camera={{ position: [0, 0, 2.8], fov: 45 }}
                gl={{ antialias: true, alpha: false }}
                dpr={[1, 2]}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            >
                <color attach="background" args={['#0d0d14']} />
                <ambientLight intensity={0.6} />
                <directionalLight position={[3, 2, 4]} intensity={1.5} />
                <directionalLight position={[-2, -1, 2]} intensity={0.5} />
                <pointLight position={[0, 0, 3]} intensity={0.4} />
                <PlanetPreviewScene planet={planet} worldTexture={worldTexture} />
            </Canvas>
        </div>
    );
};
