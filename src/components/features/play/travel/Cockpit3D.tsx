import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { clsx } from 'clsx';
import { GlassPanel } from '../../../ui/GlassPanel';
import { useStore } from '../../../../store/useStore';
import type { DriveRequest } from './TravelView';

const SECTORS = [
    { id: 'sector-alpha', position: [-2.2, 0.7, -1.2] as [number, number, number] },
    { id: 'sector-beta', position: [0.2, -0.1, -1.4] as [number, number, number] },
    { id: 'sector-gamma', position: [2.0, 0.5, -1.1] as [number, number, number] },
];

const PLANET_ANCHOR = new THREE.Vector3(4.8, -0.2, -8);
const SHIP_START = new THREE.Vector3(0, -0.35, 1.1);

interface RadarContact {
    id: string;
    x: number;
    y: number;
    strength: number;
}

const RADAR_SIZE = 260;
const RADAR_CENTER = RADAR_SIZE / 2;
const RADAR_RINGS = [42, 78, 112];

const toRadar = (pos: [number, number, number], scale = 44): { x: number; y: number } => ({
    x: RADAR_CENTER + pos[0] * scale,
    y: RADAR_CENTER + pos[2] * scale,
});

const RadarDisplay = ({ currentSectorId }: { currentSectorId?: string }) => {
    const [pulse, setPulse] = useState(0);
    const [collapsed, setCollapsed] = useState(false);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setPulse((p) => (p + 1) % 1200);
        }, 40);
        return () => window.clearInterval(timer);
    }, [setPulse]);

    const contacts = useMemo<RadarContact[]>(
        () =>
            SECTORS.map((sector, index) => {
                const base = toRadar(sector.position);
                const wobble = Math.sin((pulse / 1200) * Math.PI * 2 + index) * 2.2;
                return {
                    id: sector.id,
                    x: base.x + wobble,
                    y: base.y - wobble * 0.6,
                    strength: currentSectorId === sector.id ? 1 : 0.68,
                };
            }),
        [currentSectorId, pulse],
    );

    return (
        <div className="absolute right-6 bottom-6 z-50 pointer-events-none">
            <GlassPanel className="p-3 w-[320px] pointer-events-auto" intensity="low">
                <div className={clsx('flex items-center justify-between', collapsed ? '' : 'mb-2')}>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-lime-300/85">Navigator Radar</p>
                    <div className="flex items-center gap-2">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-lime-400/75">Online</p>
                        <button
                            type="button"
                            onClick={() => setCollapsed((prev) => !prev)}
                            className="h-7 rounded-md border border-lime-300/30 bg-black/35 px-3 text-[10px] uppercase tracking-[0.2em] text-lime-200/75 hover:text-lime-100 hover:border-lime-200/50 transition-all"
                        >
                            {collapsed ? 'Expand' : 'Collapse'}
                        </button>
                    </div>
                </div>

                {!collapsed && (
                    <>
                        <div className="relative mx-auto w-[260px] h-[260px] rounded-full border border-lime-400/45 bg-[#001808]/75 overflow-hidden shadow-[0_0_28px_rgba(90,255,120,0.2)]">
                            <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(0,255,85,0.16)_0%,rgba(0,255,85,0.08)_35%,rgba(0,0,0,0)_70%)]" />

                            <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${RADAR_SIZE} ${RADAR_SIZE}`}>
                                {RADAR_RINGS.map((r) => (
                                    <circle
                                        key={r}
                                        cx={RADAR_CENTER}
                                        cy={RADAR_CENTER}
                                        r={r}
                                        fill="none"
                                        stroke="rgba(55,255,95,0.38)"
                                        strokeWidth="1.4"
                                    />
                                ))}
                                <line x1={RADAR_CENTER} y1={8} x2={RADAR_CENTER} y2={RADAR_SIZE - 8} stroke="rgba(55,255,95,0.38)" strokeWidth="1.2" />
                                <line x1={8} y1={RADAR_CENTER} x2={RADAR_SIZE - 8} y2={RADAR_CENTER} stroke="rgba(55,255,95,0.38)" strokeWidth="1.2" />
                                <circle cx={RADAR_CENTER} cy={RADAR_CENTER} r="8" fill="none" stroke="rgba(90,255,120,0.85)" strokeWidth="1.6" />

                                {contacts.map((contact) => (
                                    <g key={contact.id}>
                                        <circle
                                            cx={contact.x}
                                            cy={contact.y}
                                            r={currentSectorId === contact.id ? 4.2 : 3}
                                            fill={currentSectorId === contact.id ? 'rgba(196,255,208,0.95)' : 'rgba(90,255,120,0.9)'}
                                        />
                                        <circle
                                            cx={contact.x}
                                            cy={contact.y}
                                            r={(currentSectorId === contact.id ? 12 : 9) + Math.sin(pulse * 0.01) * 1.6}
                                            fill="none"
                                            stroke={currentSectorId === contact.id ? 'rgba(196,255,208,0.65)' : 'rgba(90,255,120,0.45)'}
                                            strokeWidth="1"
                                            opacity={contact.strength}
                                        />
                                    </g>
                                ))}
                            </svg>

                            <div
                                className="absolute inset-0 origin-center animate-spin"
                                style={{ animationDuration: '3.5s' }}
                            >
                                <div
                                    className="absolute left-1/2 top-1/2 w-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-r from-lime-300/95 via-lime-300/60 to-transparent"
                                    style={{ transformOrigin: '0% 50%' }}
                                />
                                <div
                                    className="absolute left-1/2 top-1/2 w-1/2 h-1/2 -translate-y-full bg-[conic-gradient(from_0deg,rgba(120,255,140,0.33),rgba(120,255,140,0.13),rgba(120,255,140,0.02),transparent)]"
                                    style={{ transformOrigin: '0% 100%', clipPath: 'polygon(0% 100%, 100% 25%, 100% 100%)' }}
                                />
                            </div>
                        </div>

                        <div className="mt-2 h-px bg-lime-300/20" />
                        <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-lime-200/70">
                            <span className="text-lime-200/90">Target:</span>{' '}
                            <span className={clsx(currentSectorId ? 'text-lime-100' : 'text-lime-200/60')}>
                                {currentSectorId ?? 'none'}
                            </span>
                        </div>
                    </>
                )}
            </GlassPanel>
        </div>
    );
};

interface CockpitSceneProps {
    driveRequest: DriveRequest | null;
}

const CockpitScene = ({ driveRequest }: CockpitSceneProps) => {
    const setCurrentSector = useStore((s) => s.setCurrentSector);
    const currentSectorId = useStore((s) => s.currentSectorId);
    const groupRef = useRef<THREE.Group>(null);
    const virtualShipPosRef = useRef(new THREE.Vector3().copy(SHIP_START));
    const animationStartRef = useRef<number | null>(null);
    const animationFromRef = useRef(new THREE.Vector3().copy(SHIP_START));
    const animationToRef = useRef(new THREE.Vector3().copy(SHIP_START));
    const isDrivingRef = useRef(false);

    useEffect(() => {
        if (!driveRequest?.nonce) return;
        const sector = SECTORS.find((entry) => entry.id === driveRequest.placeId) ?? SECTORS[0];
        const sectorTarget = new THREE.Vector3(...sector.position);
        const target = sectorTarget.lerp(PLANET_ANCHOR, 0.62);

        animationFromRef.current.copy(virtualShipPosRef.current);
        animationToRef.current.copy(target);
        animationStartRef.current = null;
        isDrivingRef.current = true;
    }, [driveRequest]);

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (groupRef.current) groupRef.current.rotation.y = Math.sin(t * 0.1) * 0.08;

        if (isDrivingRef.current) {
            if (animationStartRef.current === null) animationStartRef.current = t;
            const elapsed = t - animationStartRef.current;
            const duration = 3.8;
            const progress = Math.min(elapsed / duration, 1);
            const eased = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;

            virtualShipPosRef.current.lerpVectors(animationFromRef.current, animationToRef.current, eased);

            const cameraTarget = virtualShipPosRef.current.clone().add(new THREE.Vector3(0.2, 0.4, 2.3));
            state.camera.position.lerp(cameraTarget, 0.06);
            state.camera.lookAt(
                virtualShipPosRef.current.x,
                virtualShipPosRef.current.y,
                virtualShipPosRef.current.z - 1.6,
            );

            if (progress >= 1) isDrivingRef.current = false;
            return;
        }

        state.camera.position.x = Math.sin(t * 0.2) * 0.08;
        state.camera.position.y = Math.cos(t * 0.16) * 0.05;
        state.camera.position.z = 3.8;
        state.camera.lookAt(0, 0, -1.5);

        virtualShipPosRef.current.lerp(SHIP_START, 0.04);
    });

    return (
        <group ref={groupRef}>
            <Stars radius={80} depth={50} count={3500} factor={3.5} fade speed={0.4} />

            <Sphere args={[1.2, 48, 48]} position={[4.8, -0.2, -8]}>
                <meshStandardMaterial color="#385a8a" roughness={0.8} metalness={0.1} />
            </Sphere>

            {SECTORS.map((sector) => (
                <group key={sector.id} position={sector.position}>
                    <Sphere
                        args={[0.16, 24, 24]}
                        onClick={(e) => {
                            e.stopPropagation();
                            setCurrentSector(sector.id);
                        }}
                    >
                        <meshStandardMaterial
                            color={currentSectorId === sector.id ? '#90d0ff' : '#5f8ab8'}
                            emissive={currentSectorId === sector.id ? '#60a8ff' : '#102033'}
                            emissiveIntensity={currentSectorId === sector.id ? 0.65 : 0.15}
                            roughness={0.4}
                            metalness={0.2}
                        />
                    </Sphere>
                </group>
            ))}

            <ambientLight intensity={0.4} />
            <pointLight position={[1.5, 2.0, 1.8]} intensity={1.2} color="#dce8ff" />
        </group>
    );
};

interface Cockpit3DProps {
    driveRequest: DriveRequest | null;
    entranceNonce: number;
}

export const Cockpit3D = ({ driveRequest, entranceNonce }: Cockpit3DProps) => {
    const currentSectorId = useStore((s) => s.currentSectorId);
    const shipStatus = useStore((s) => s.shipStatus);
    const fuel = Math.max(0, Math.min(100, shipStatus.fuel));
    const [fuelCollapsed, setFuelCollapsed] = useState(false);
    const [isEntering, setIsEntering] = useState(true);

    useEffect(() => {
        setIsEntering(true);
        const first = window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                setIsEntering(false);
            });
        });
        return () => window.cancelAnimationFrame(first);
    }, [entranceNonce]);

    return (
        <div className="fixed inset-0 bg-cosmic-dark">
            <div
                className={clsx(
                    'absolute inset-0 transition-all duration-700 ease-out',
                    isEntering ? 'opacity-0 scale-[1.015] blur-[2px]' : 'opacity-100 scale-100 blur-0',
                )}
            >
                <Canvas camera={{ position: [0, 0, 3.8], fov: 48 }}>
                    <color attach="background" args={['#050712']} />
                    <CockpitScene driveRequest={driveRequest} />
                </Canvas>
            </div>

            <div
                className={clsx(
                    'absolute bottom-6 left-6 z-50 pointer-events-none transition-all duration-700 ease-out',
                    isEntering ? 'opacity-0 translate-y-5' : 'opacity-100 translate-y-0',
                )}
            >
                <GlassPanel className="p-4 min-w-[260px] pointer-events-auto" intensity="low">
                    <div className={clsx('flex items-center justify-between', fuelCollapsed ? '' : 'mb-3')}>
                        <p className="text-white/45 text-[10px] uppercase tracking-[0.3em]">Fuel System</p>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] uppercase tracking-[0.24em] text-cyan-200/90">{fuel}%</span>
                            <button
                                type="button"
                                onClick={() => setFuelCollapsed((prev) => !prev)}
                                className="h-7 rounded-md border border-white/20 bg-black/35 px-3 text-[10px] uppercase tracking-[0.2em] text-white/75 hover:text-white hover:border-cyan-300/45 transition-all"
                            >
                                {fuelCollapsed ? 'Expand' : 'Collapse'}
                            </button>
                        </div>
                    </div>

                    {!fuelCollapsed && (
                        <>
                            <div className="relative h-3 rounded-full bg-white/10 border border-white/15 overflow-hidden">
                                <div
                                    className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-cyan-500/85 via-sky-400/85 to-emerald-300/80 shadow-[0_0_10px_rgba(80,220,255,0.45)]"
                                    style={{ width: `${fuel}%` }}
                                />
                            </div>

                            <div className="mt-3 grid grid-cols-4 gap-1">
                                {[25, 50, 75, 100].map((mark) => (
                                    <div key={mark} className="text-center">
                                        <div
                                            className={clsx(
                                                'h-2 mx-auto w-[2px]',
                                                fuel >= mark ? 'bg-cyan-300/85 shadow-[0_0_6px_rgba(80,220,255,0.5)]' : 'bg-white/25',
                                            )}
                                        />
                                        <div className="mt-1 text-[9px] uppercase tracking-[0.16em] text-white/45">{mark}</div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </GlassPanel>
            </div>

            <div
                className={clsx(
                    'absolute inset-0 transition-all duration-700 ease-out delay-150',
                    isEntering ? 'opacity-0 translate-x-6 scale-95' : 'opacity-100 translate-x-0 scale-100',
                )}
            >
                <RadarDisplay currentSectorId={currentSectorId} />
            </div>

            <div
                className={clsx(
                    'absolute inset-0 z-40 pointer-events-none bg-black transition-opacity duration-700 ease-out',
                    isEntering ? 'opacity-40' : 'opacity-0',
                )}
            />
        </div>
    );
};
