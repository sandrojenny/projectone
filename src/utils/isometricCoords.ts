export interface IsoPoint {
    x: number;
    y: number;
}

export interface IsoDiamond {
    top: IsoPoint;
    right: IsoPoint;
    bottom: IsoPoint;
    left: IsoPoint;
}

export interface IsoElevatedTile {
    topFace: IsoDiamond;
    leftFace: [IsoPoint, IsoPoint, IsoPoint, IsoPoint];
    rightFace: [IsoPoint, IsoPoint, IsoPoint, IsoPoint];
}

/**
 * Strategic API for Creators: Convert grid coordinates to isometric screen position.
 * Diamond projection: (col, row) → (x, y) for 2D canvas rendering.
 */
export function gridToIso(
    col: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
): IsoPoint {
    return {
        x: (col - row) * (tileWidth / 2),
        y: (col + row) * (tileHeight / 2),
    };
}

/**
 * Strategic API for Creators: Convert isometric screen coordinates back to grid indices.
 * Inverse of gridToIso for hit-testing and brush placement.
 */
export function isoToGrid(
    screenX: number,
    screenY: number,
    tileWidth: number,
    tileHeight: number,
): { col: number; row: number } {
    const halfW = tileWidth / 2;
    const halfH = tileHeight / 2;
    const col = (screenX / halfW + screenY / halfH) / 2;
    const row = (screenY / halfH - screenX / halfW) / 2;
    return { col: Math.floor(col), row: Math.floor(row) };
}

/**
 * Strategic API for Creators: Return diamond geometry for a tile.
 * Use with traceDiamond(ctx, getIsoDiamondPath(...)) to draw the tile outline.
 * Satisfies the traceDiamond geometry requirement (Diamond-Projektion).
 */
export function getIsoDiamondPath(
    col: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
    elevation: number = 0,
): IsoDiamond {
    const center = gridToIso(col, row, tileWidth, tileHeight);
    const halfW = tileWidth / 2;
    const halfH = tileHeight / 2;
    return {
        top:    { x: center.x,         y: center.y - halfH - elevation },
        right:  { x: center.x + halfW, y: center.y - elevation },
        bottom: { x: center.x,         y: center.y + halfH - elevation },
        left:   { x: center.x - halfW, y: center.y - elevation },
    };
}

/**
 * Strategic API for Creators: Return elevated tile geometry (top face + side quads).
 * Use traceDiamond(ctx, topFace) for the top, traceQuad(ctx, leftFace/rightFace) for sides.
 * Satisfies the traceQuad geometry requirement for elevation rendering.
 */
export function getIsoElevatedTile(
    col: number,
    row: number,
    tileWidth: number,
    tileHeight: number,
    elevation: number,
): IsoElevatedTile {
    const top = getIsoDiamondPath(col, row, tileWidth, tileHeight, elevation);
    const base = getIsoDiamondPath(col, row, tileWidth, tileHeight, 0);

    return {
        topFace: top,
        leftFace: [
            top.left,
            top.bottom,
            base.bottom,
            base.left,
        ],
        rightFace: [
            top.bottom,
            top.right,
            base.right,
            base.bottom,
        ],
    };
}

/**
 * Strategic API for Creators: Draw a diamond path on the canvas.
 * Call ctx.beginPath() before; use with getIsoDiamondPath() for geometry.
 */
export function traceDiamond(
    ctx: CanvasRenderingContext2D,
    diamond: IsoDiamond,
) {
    ctx.moveTo(diamond.top.x, diamond.top.y);
    ctx.lineTo(diamond.right.x, diamond.right.y);
    ctx.lineTo(diamond.bottom.x, diamond.bottom.y);
    ctx.lineTo(diamond.left.x, diamond.left.y);
    ctx.closePath();
}

/**
 * Strategic API for Creators: Draw a quad (4-point polygon) path on the canvas.
 * Call ctx.beginPath() before; use with getIsoElevatedTile() leftFace/rightFace for geometry.
 */
export function traceQuad(
    ctx: CanvasRenderingContext2D,
    points: [IsoPoint, IsoPoint, IsoPoint, IsoPoint],
) {
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.lineTo(points[2].x, points[2].y);
    ctx.lineTo(points[3].x, points[3].y);
    ctx.closePath();
}
