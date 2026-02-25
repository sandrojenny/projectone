import * as THREE from 'three';

let sharedEarthTexture: THREE.Texture | null = null;

/**
 * Loads the Earth tile exactly once and reuses it for all materials.
 */
export function getSharedEarthTexture(): THREE.Texture {
    if (sharedEarthTexture) return sharedEarthTexture;

    const texture = new THREE.TextureLoader().load('/atlas/earth-tile.png');
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    sharedEarthTexture = texture;
    return texture;
}
