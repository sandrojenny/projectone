import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useStore } from '../store/useStore';
import { findPath } from '../utils/pathfinding';
import { gridToIso } from '../utils/isometricCoords';

const MOVE_DURATION = 0.22;

export function useCharacterController(
    activeWorldPlanetId: string | null,
    cells: Record<string, { terrain?: string }>,
    gridCols: number,
    gridRows: number,
    _tileWidth: number,
    _tileHeight: number,
) {
    const { playerState, setPlayerPosition } = useStore();
    const pathQueueRef = useRef<Array<{ col: number; row: number }>>([]);
    const isMovingRef = useRef(false);
    const tweenRef = useRef<gsap.core.Tween | null>(null);

    const position = playerState.position;

    const moveAlongPath = useCallback(() => {
        if (pathQueueRef.current.length === 0) {
            isMovingRef.current = false;
            return;
        }
        isMovingRef.current = true;
        const next = pathQueueRef.current.shift()!;
        setPlayerPosition(activeWorldPlanetId ?? '', next);

        if (pathQueueRef.current.length > 0) {
            tweenRef.current = gsap.delayedCall(MOVE_DURATION, moveAlongPath);
        } else {
            isMovingRef.current = false;
        }
    }, [activeWorldPlanetId, setPlayerPosition]);

    const navigateTo = useCallback((goalCol: number, goalRow: number) => {
        if (!activeWorldPlanetId) return;
        const path = findPath(cells, position, { col: goalCol, row: goalRow }, gridCols, gridRows);
        if (path.length <= 1) return;
        pathQueueRef.current = path.slice(1);
        if (!isMovingRef.current) moveAlongPath();
    }, [activeWorldPlanetId, cells, position, gridCols, gridRows, moveAlongPath]);

    useEffect(() => () => {
        tweenRef.current?.kill();
    }, []);

    return { position, navigateTo };
}

export function getPlayerScreenPosition(
    col: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
): { x: number; y: number } {
    const iso = gridToIso(col, row, tileWidth, tileHeight);
    return { x: iso.x, y: iso.y - tileHeight * 0.25 };
}
