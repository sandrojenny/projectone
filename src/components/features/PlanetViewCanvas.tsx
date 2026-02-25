import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useStore } from '../../store/useStore';
import type { SurfaceType } from '../../store/useStore';
import { SURFACE_THEMES } from '../../utils/worldTheme';
import { useRegionEngine } from '../../utils/regionEngine';
import { drawRegions } from '../../utils/drawRegions';
import { preloadAllAssets } from '../../utils/atlasAssets';
import { buildHeightmap } from '../../utils/heightmapBuilder';
import { buildNormalMap } from '../../utils/normalMapBuilder';
import { buildRoughnessMap } from '../../utils/roughnessMapBuilder';
import { buildEarthMaskImage } from '../../utils/earthMaskBuilder';
import { getSharedEarthTexture } from '../../utils/earthTexture';
import { createAtmosphereMaterial } from '../../shaders/atmosphereFresnel';
import { injectEarthBlend } from '../../shaders/earthBlendInjection';

const TEXTURE_WIDTH = 2048;
const TEXTURE_HEIGHT = 1024;

function createColorTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
}

function createDataTexture(canvas: HTMLCanvasElement, colorSpace: string): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = colorSpace as THREE.ColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
}

function RotatingPlanet({
    texture,
    normalMap,
    roughnessMap,
    earthMaskMap,
    earthTexture,
    textureScale,
    atmosphereColor,
    atmospherePresence,
}: {
    texture: THREE.CanvasTexture | null;
    normalMap: THREE.CanvasTexture | null;
    roughnessMap: THREE.CanvasTexture | null;
    earthMaskMap: THREE.CanvasTexture | null;
    earthTexture: THREE.Texture | null;
    textureScale: number;
    atmosphereColor: string;
    atmospherePresence: string;
}) {
    const meshRef = useRef<THREE.Mesh>(null);
    const atmoInnerRef = useRef<THREE.Mesh>(null);
    const atmoOuterRef = useRef<THREE.Mesh>(null);

    useFrame((_, delta) => {
        if (meshRef.current) meshRef.current.rotation.y += delta * 0.08;
        if (atmoInnerRef.current) atmoInnerRef.current.rotation.y += delta * 0.03;
        if (atmoOuterRef.current) atmoOuterRef.current.rotation.y += delta * 0.02;
    });

    const hasAtmo = atmospherePresence !== 'none';
    const surfaceMatRef = useRef<THREE.MeshStandardMaterial>(null);

    const lightDir = useMemo(() => new THREE.Vector3(5, 2, 5).normalize(), []);

    const { innerAtmo, outerAtmo } = useMemo(() => {
        if (!hasAtmo) return { innerAtmo: null, outerAtmo: null };
        const baseIntensity =
            atmospherePresence === 'thin' ? 0.4 :
            atmospherePresence === 'moderate' ? 0.6 :
            atmospherePresence === 'dense' ? 0.9 : 0.3;
        return {
            innerAtmo: createAtmosphereMaterial(atmosphereColor, baseIntensity, 4.0, lightDir),
            outerAtmo: createAtmosphereMaterial(atmosphereColor, baseIntensity * 0.5, 2.0, lightDir),
        };
    }, [hasAtmo, atmosphereColor, atmospherePresence, lightDir]);

    useEffect(() => {
        if (innerAtmo) innerAtmo.uniforms.uColor.value.set(atmosphereColor);
        if (outerAtmo) outerAtmo.uniforms.uColor.value.set(atmosphereColor);
    }, [atmosphereColor, innerAtmo, outerAtmo]);

    useEffect(() => {
        return () => {
            innerAtmo?.dispose();
            outerAtmo?.dispose();
        };
    }, [innerAtmo, outerAtmo]);

    useEffect(() => {
        if (!surfaceMatRef.current || !earthTexture || !earthMaskMap) return;
        injectEarthBlend(surfaceMatRef.current, earthTexture, earthMaskMap, textureScale);
    }, [earthTexture, earthMaskMap, textureScale, texture, normalMap, roughnessMap]);

    return (
        <group>
            <Sphere ref={meshRef} args={[2, 128, 64]}>
                {texture ? (
                    <meshStandardMaterial
                        ref={surfaceMatRef}
                        map={texture}
                        normalMap={normalMap ?? undefined}
                        normalScale={normalMap ? new THREE.Vector2(1.2, 1.2) : undefined}
                        roughnessMap={roughnessMap ?? undefined}
                        roughness={1.0}
                        metalness={0.05}
                    />
                ) : (
                    <meshStandardMaterial color="#444" roughness={0.8} />
                )}
            </Sphere>

            {hasAtmo && innerAtmo && (
                <Sphere ref={atmoInnerRef} args={[2.06, 64, 32]}>
                    <primitive object={innerAtmo} attach="material" />
                </Sphere>
            )}
            {hasAtmo && outerAtmo && (
                <Sphere ref={atmoOuterRef} args={[2.18, 64, 32]}>
                    <primitive object={outerAtmo} attach="material" />
                </Sphere>
            )}
        </group>
    );
}

export const PlanetViewCanvas: React.FC = () => {
    const {
        activeWorldPlanetId,
        worldsData,
        cosmosList,
        worldZoom,
    } = useStore();

    const world = activeWorldPlanetId ? worldsData[activeWorldPlanetId] : null;
    const gridSize = world?.gridSize || 20;
    const cells = world?.cells || {};

    const planet = useMemo(() => {
        if (!activeWorldPlanetId) return null;
        for (const cosmos of cosmosList) {
            const body = cosmos.celestialBodies?.find(b => b.id === activeWorldPlanetId);
            if (body) return body;
        }
        return null;
    }, [activeWorldPlanetId, cosmosList]);

    const surfaceType: SurfaceType = planet?.visualSettings?.surface?.type ?? 'rocky';
    const theme = SURFACE_THEMES[surfaceType];
    const atmosphereColor = planet?.visualSettings?.atmosphere?.color ?? '#ffffff';
    const atmospherePresence = planet?.visualSettings?.atmosphere?.presence ?? 'none';

    const engine = useRegionEngine();
    const [assetsLoaded, setAssetsLoaded] = useState(false);

    const textureRef = useRef<THREE.CanvasTexture | null>(null);
    const normalRef = useRef<THREE.CanvasTexture | null>(null);
    const roughnessRef = useRef<THREE.CanvasTexture | null>(null);
    const earthMaskRef = useRef<THREE.CanvasTexture | null>(null);
    const earthTexture = useMemo(() => getSharedEarthTexture(), []);
    const textureScale = useMemo(() => Math.max(1.8, 3.2 / Math.max(worldZoom, 0.4)), [worldZoom]);
    const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
    const [normalMap, setNormalMap] = useState<THREE.CanvasTexture | null>(null);
    const [roughnessMap, setRoughnessMap] = useState<THREE.CanvasTexture | null>(null);
    const [earthMaskMap, setEarthMaskMap] = useState<THREE.CanvasTexture | null>(null);

    useEffect(() => {
        preloadAllAssets().then(() => setAssetsLoaded(true));
    }, []);

    useEffect(() => {
        if (!assetsLoaded || Object.keys(cells).length === 0) return;

        const gridCols = gridSize * 2;
        const gridRows = gridSize;

        engine.recalculate(cells, gridCols);
        const regions = engine.getAllRegions();

        const tileSize = Math.floor(TEXTURE_HEIGHT / gridRows);
        const mapW = gridCols * tileSize;
        const mapH = gridRows * tileSize;

        const colorCanvas = document.createElement('canvas');
        colorCanvas.width = TEXTURE_WIDTH;
        colorCanvas.height = TEXTURE_HEIGHT;
        const colorCtx = colorCanvas.getContext('2d')!;
        colorCtx.fillStyle = theme.bg;
        colorCtx.fillRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT);

        const mapCanvas = document.createElement('canvas');
        mapCanvas.width = mapW;
        mapCanvas.height = mapH;
        const mapCtx = mapCanvas.getContext('2d')!;
        drawRegions(mapCtx, regions, cells, tileSize, theme, 1);

        const dx = Math.floor((TEXTURE_WIDTH - mapW) / 2);
        const dy = Math.floor((TEXTURE_HEIGHT - mapH) / 2);
        colorCtx.drawImage(mapCanvas, dx, dy);

        textureRef.current?.dispose();
        const tex = createColorTexture(colorCanvas);
        textureRef.current = tex;
        setTexture(tex);

        // Normal map
        const heightmap = buildHeightmap(cells, regions, gridCols, gridRows, TEXTURE_WIDTH, TEXTURE_HEIGHT);
        const normalImageData = buildNormalMap(heightmap, TEXTURE_WIDTH, TEXTURE_HEIGHT, 6.0);

        const normalCanvas = document.createElement('canvas');
        normalCanvas.width = TEXTURE_WIDTH;
        normalCanvas.height = TEXTURE_HEIGHT;
        const normalCtx = normalCanvas.getContext('2d')!;
        normalCtx.putImageData(normalImageData, 0, 0);

        normalRef.current?.dispose();
        const nmap = createDataTexture(normalCanvas, THREE.LinearSRGBColorSpace);
        normalRef.current = nmap;
        setNormalMap(nmap);

        // Roughness map
        const roughnessImageData = buildRoughnessMap(cells, gridCols, gridRows, TEXTURE_WIDTH, TEXTURE_HEIGHT);

        const roughnessCanvas = document.createElement('canvas');
        roughnessCanvas.width = TEXTURE_WIDTH;
        roughnessCanvas.height = TEXTURE_HEIGHT;
        const roughnessCtx = roughnessCanvas.getContext('2d')!;
        roughnessCtx.putImageData(roughnessImageData, 0, 0);

        roughnessRef.current?.dispose();
        const rmap = createDataTexture(roughnessCanvas, THREE.LinearSRGBColorSpace);
        roughnessRef.current = rmap;
        setRoughnessMap(rmap);

        // Earth mask map for shader-driven texture sampling.
        const earthMaskImage = buildEarthMaskImage(cells, gridCols, gridRows, TEXTURE_WIDTH, TEXTURE_HEIGHT);
        const earthMaskCanvas = document.createElement('canvas');
        earthMaskCanvas.width = TEXTURE_WIDTH;
        earthMaskCanvas.height = TEXTURE_HEIGHT;
        const earthMaskCtx = earthMaskCanvas.getContext('2d')!;
        earthMaskCtx.putImageData(earthMaskImage, 0, 0);
        earthMaskRef.current?.dispose();
        const earthMaskTex = createDataTexture(earthMaskCanvas, THREE.LinearSRGBColorSpace);
        earthMaskRef.current = earthMaskTex;
        setEarthMaskMap(earthMaskTex);
    }, [cells, gridSize, theme, assetsLoaded, engine]);

    useEffect(() => {
        return () => {
            textureRef.current?.dispose();
            normalRef.current?.dispose();
            roughnessRef.current?.dispose();
            earthMaskRef.current?.dispose();
        };
    }, []);

    return (
        <div className="w-full h-full relative" style={{ backgroundColor: '#080810' }}>
            <Canvas
                camera={{ position: [0, 0, 5], fov: 45 }}
                gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }}
            >
                <color attach="background" args={['#080810']} />

                <ambientLight intensity={0.15} />
                <directionalLight position={[5, 2, 5]} intensity={2.2} color="#fff8f0" />
                <directionalLight position={[-3, -1, -2]} intensity={0.08} color="#8090c0" />

                <Stars radius={80} depth={40} count={2000} factor={3} saturation={0.1} fade speed={0.3} />

                <RotatingPlanet
                    texture={texture}
                    normalMap={normalMap}
                    roughnessMap={roughnessMap}
                    earthMaskMap={earthMaskMap}
                    earthTexture={earthTexture}
                    textureScale={textureScale}
                    atmosphereColor={atmosphereColor}
                    atmospherePresence={atmospherePresence}
                />

                <OrbitControls
                    enablePan={false}
                    minDistance={3}
                    maxDistance={10}
                    autoRotate
                    autoRotateSpeed={0.3}
                    enableDamping
                    dampingFactor={0.05}
                />

                <EffectComposer>
                    <Bloom luminanceThreshold={0.6} luminanceSmoothing={0.9} height={300} intensity={1.0} />
                    <Vignette offset={0.3} darkness={0.6} />
                    <Noise opacity={0.03} />
                </EffectComposer>
            </Canvas>

            <div className="absolute bottom-10 left-10 flex flex-col gap-2">
                <span
                    className="carto-label text-[9px] font-bold uppercase tracking-[0.3em] drop-shadow-sm"
                    style={{ color: 'rgba(255,255,255,0.4)' }}
                >
                    Orbital Survey &middot; {planet?.name ?? 'Unknown'}
                </span>
            </div>

            <div
                className="absolute bottom-10 right-10 flex gap-8 carto-label text-[8px] font-bold uppercase tracking-widest"
                style={{ color: 'rgba(255,255,255,0.25)' }}
            >
                <span>[Drag] Rotate</span>
                <span>[Scroll] Zoom</span>
            </div>
        </div>
    );
};
