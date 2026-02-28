/**
 * Phase 4: High-Res Map Export
 *
 * Exports the current map view as PNG.
 * Finds the canvas in the provided container and triggers download.
 */
export function exportMapAsPng(containerRef: { current: HTMLElement | null } | null): void {
    const container = containerRef?.current;
    if (!container) return;

    const canvas = container.querySelector('canvas');
    if (!canvas) return;

    try {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `project-one-map-${Date.now()}.png`;
        link.href = dataUrl;
        link.click();
    } catch {
        // Fallback: canvas might be tainted (CORS)
        console.warn('[exportMap] Could not export canvas');
    }
}
