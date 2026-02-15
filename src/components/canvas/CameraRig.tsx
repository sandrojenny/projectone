import { useFrame } from '@react-three/fiber';
import { useStore } from '../../store/useStore';
import * as THREE from 'three';

export const CameraRig = () => {
    // We read directly from state in loop to avoid re-renders

    useFrame((state) => {
        const { scrollProgress, mode: currentMode } = useStore.getState();

        // Base position
        let targetZ = 6;
        let targetY = 0;

        if (currentMode === 'MANIFEST') {
            // "Zoom in" drastically when scrolling down
            // Start at 6, zoom into 3 at max scroll
            targetZ = 6 - (scrollProgress * 3);
            // Slight parallax up/down
            targetY = scrollProgress * 2;
        }

        // Smooth lerp to target
        state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
        state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.05);

        // Add subtle "breathing" or mouse look
        state.camera.lookAt(0, 0, 0);
    });

    return null;
};
