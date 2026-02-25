import * as THREE from 'three';

export const atmosphereVertexShader = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldNormal;

void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    vWorldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    gl_Position = projectionMatrix * mvPosition;
}
`;

export const atmosphereFragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uPower;
uniform vec3 uLightDir;

varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldNormal;

void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), uPower);
    float cosAngle = dot(vWorldNormal, uLightDir);
    float scatter = 0.55 + 0.45 * cosAngle;
    gl_FragColor = vec4(uColor, fresnel * uIntensity * scatter);
}
`;

export function createAtmosphereMaterial(
    color: string,
    intensity: number = 0.6,
    power: number = 3.0,
    lightDir: THREE.Vector3 = new THREE.Vector3(0.6, 0.3, 0.5).normalize(),
): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        vertexShader: atmosphereVertexShader,
        fragmentShader: atmosphereFragmentShader,
        uniforms: {
            uColor: { value: new THREE.Color(color) },
            uIntensity: { value: intensity },
            uPower: { value: power },
            uLightDir: { value: lightDir },
        },
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
    });
}
