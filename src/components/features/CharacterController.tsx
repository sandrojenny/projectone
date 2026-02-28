import React, { useEffect } from 'react';
import { useCharacterController, getPlayerScreenPosition } from '../../hooks/useCharacterController';

export interface CharacterControllerProps {
    activeWorldPlanetId: string | null;
    cells: Record<string, { terrain?: string }>;
    gridCols: number;
    gridRows: number;
    tileWidth: number;
    tileHeight: number;
    worldPan: { x: number; y: number };
    onGridClick?: (col: number, row: number) => void;
    screenToGrid: (clientX: number, clientY: number) => { col: number; row: number };
}

export const CharacterController: React.FC<CharacterControllerProps> = ({
    activeWorldPlanetId,
    cells,
    gridCols,
    gridRows,
    tileWidth,
    tileHeight,
    worldPan,
    onGridClick,
    screenToGrid,
}) => {
    const { position, navigateTo } = useCharacterController(
        activeWorldPlanetId,
        cells,
        gridCols,
        gridRows,
        tileWidth,
        tileHeight,
    );

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            const { col, row } = position;
            let targetCol = col;
            let targetRow = row;
            if (e.key === 'w' || e.key === 'W') targetRow--;
            else if (e.key === 's' || e.key === 'S') targetRow++;
            else if (e.key === 'a' || e.key === 'A') targetCol--;
            else if (e.key === 'd' || e.key === 'D') targetCol++;
            else return;
            e.preventDefault();
            if (targetCol >= 0 && targetCol < gridCols && targetRow >= 0 && targetRow < gridRows) {
                navigateTo(targetCol, targetRow);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [position, gridCols, gridRows, navigateTo]);

    const screenPos = getPlayerScreenPosition(position.col, position.row, tileWidth, tileHeight);

    const handleCanvasClick = (e: React.MouseEvent) => {
        if (e.button !== 0) return;
        const { col, row } = screenToGrid(e.clientX, e.clientY);
        if (col >= 0 && col < gridCols && row >= 0 && row < gridRows) {
            navigateTo(col, row);
            onGridClick?.(col, row);
        }
    };

    return (
        <>
            <div
                className="absolute pointer-events-none z-10"
                style={{
                    left: '50%',
                    top: '50%',
                    transform: `translate(${worldPan.x + screenPos.x}px, ${worldPan.y + screenPos.y}px)`,
                    width: tileWidth * 0.5,
                    height: tileHeight * 0.8,
                }}
            >
                <div
                    className="w-full h-full rounded-full bg-amber-400/90 border-2 border-amber-600 shadow-lg"
                    style={{
                        transform: 'translate(-50%, -50%)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    }}
                />
            </div>
            <div
                className="absolute inset-0 z-[5]"
                onClick={handleCanvasClick}
                style={{ cursor: 'pointer' }}
            />
        </>
    );
};
