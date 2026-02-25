import * as THREE from 'three';

export function injectEarthBlend(
    material: THREE.MeshStandardMaterial,
    earthTexture: THREE.Texture | null,
    earthMaskTexture: THREE.Texture | null,
    textureScale: number,
) {
    material.customProgramCacheKey = () =>
        `earthBlend_${!!earthTexture}_${!!earthMaskTexture}_${textureScale.toFixed(3)}`;

    material.onBeforeCompile = (shader) => {
        shader.uniforms.uEarthTexture = { value: earthTexture };
        shader.uniforms.uEarthMask = { value: earthMaskTexture };
        shader.uniforms.uTextureScale = { value: textureScale };

        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
uniform sampler2D uEarthTexture;
uniform sampler2D uEarthMask;
uniform float uTextureScale;
`,
        );

        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
vec2 earthUv = fract(vMapUv * uTextureScale);
float earthMask = texture2D(uEarthMask, vMapUv).r;
vec3 earthSample = texture2D(uEarthTexture, earthUv).rgb;
diffuseColor.rgb = mix(diffuseColor.rgb, earthSample, earthMask);
`,
        );
    };

    material.needsUpdate = true;
}
