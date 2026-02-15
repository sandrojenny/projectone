import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, ContactShadows, Float } from '@react-three/drei';
import { useStore } from '../../store/useStore';
import type { TerrainType } from '../../store/useStore';

const TERRAIN_COLORS: Record<TerrainType, string> = {
    grass: '#d9e3d8',
    sand: '#e8e1d5',
    rock: '#cfd4d9',
    snow: '#eceef0',
    water: '#cbdbe5'
};

const GridCell = ({ x, z, terrain, height }: { x: number, z: number, terrain: TerrainType, height: number }) => {
    // Subtle extrusion: 0.15 units per level
    const depth = Math.max(0.1, height * 0.3);
    const color = TERRAIN_COLORS[terrain];

    return (
        <group position={[x, depth / 2 - 0.1, z]}>
            <mesh castShadow receiveShadow>
                <boxGeometry args={[0.98, depth, 0.98]} />
                <meshStandardMaterial
                    color={color}
                    roughness={0.9}
                    metalness={0.05}
                />
            </mesh>
            {/* Minimal base border */}
            <mesh position={[0, -depth / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.99, 0.99]} />
                <meshStandardMaterial color="#2d2d30" roughness={1} />
            </mesh>
        </group>
    );
};

const Workbench = () => {
    return (
        <group>
            {/* Minimal surface */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]} receiveShadow>
                <planeGeometry args={[100, 100]} />
                <meshStandardMaterial
                    color="#121212"
                    roughness={1}
                    metalness={0}
                />
            </mesh>

            {/* Very faint neutral grid */}
            <gridHelper args={[40, 40, '#ffffff08', '#ffffff08']} position={[0, -0.14, 0]} />
        </group>
    );
};

export const DioramaCanvas: React.FC = () => {
    const {
        activeWorldPlanetId,
        worldsData
    } = useStore();

    const world = activeWorldPlanetId ? worldsData[activeWorldPlanetId] : null;
    const cells = world?.cells || {};
    const gridSize = world?.gridSize || 20;

    const cellList = useMemo(() => {
        return Object.entries(cells).map(([key, cell]) => {
            const [x, z] = key.split(',').map(Number);
            return { x: x - gridSize / 2, z: z - gridSize / 2, ...cell };
        });
    }, [cells, gridSize]);

    return (
        <Canvas shadows gl={{ antialias: true, stencil: true }}>
            <color attach="background" args={['#0a0a0a']} />

            {/* Fixed Diorama Perspective */}
            <PerspectiveCamera makeDefault position={[12, 10, 12]} fov={30} />

            {/* Lighting: Neutral/Soft, focusing on structural clarity */}
            <directionalLight
                position={[15, 25, 10]}
                intensity={1.5}
                castShadow
                shadow-mapSize={[2048, 2048]}
            />

            <ambientLight intensity={0.6} />
            <hemisphereLight intensity={0.3} groundColor="#000000" />

            <Float speed={0.8} rotationIntensity={0.05} floatIntensity={0.15}>
                <group>
                    {cellList.map((cell, idx) => (
                        <GridCell
                            key={`${cell.x}-${cell.z}-${idx}`}
                            x={cell.x}
                            z={cell.z}
                            terrain={cell.terrain}
                            height={cell.height}
                        />
                    ))}

                    {/* Dark floor plate */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.11, 0]} receiveShadow>
                        <planeGeometry args={[gridSize + 0.1, gridSize + 0.1]} />
                        <meshStandardMaterial color="#1a1a1e" roughness={1} />
                    </mesh>
                </group>
            </Float>

            <ContactShadows
                opacity={0.2}
                scale={40}
                blur={3}
                far={10}
            />

            <Workbench />
        </Canvas>
    );
};

