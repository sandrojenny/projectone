import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import { Group } from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const WorldPlanet = () => {
    const meshRef = useRef<Group>(null);
    const reduceMotion = useReducedMotion();

    useFrame((_, delta) => {
        if (!meshRef.current) return;

        // Rotate significantly slower if reduced motion is enabled
        // or stop completely if strict. Here we just slow it down for "subtle" feel.
        const speed = reduceMotion ? 0.05 : 0.2;

        meshRef.current.rotation.y += delta * speed;
        meshRef.current.rotation.x += delta * (speed * 0.5);
    });

    return (
        <group ref={meshRef}>
            <Sphere args={[1.5, 64, 64]}>
                <MeshDistortMaterial
                    color="#ffffff"
                    emissive="#4a4a4a"
                    emissiveIntensity={0.5}
                    roughness={0.4}
                    metalness={0.8}
                    distort={reduceMotion ? 0 : 0.4}
                    speed={reduceMotion ? 0 : 2}
                    wireframe={true}
                    transparent={true}
                    opacity={0.3}
                />
            </Sphere>
        </group>
    );
};
