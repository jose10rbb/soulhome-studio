import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

export default function CameraRig({
  viewMode,
  L,
  D,
  hasRightWall,
  showObstacle,
  obstacleDistCm,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();

  const isTransitioning = useRef(true);
  const prevViewMode = useRef(viewMode);
  const desiredPos = useRef(new THREE.Vector3(2.1, 1.58, 2.75));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.95, 0));
  const desiredFov = useRef(38);

  useEffect(() => {
    const isPlan = viewMode === 'plan';
    const modeChanged = prevViewMode.current !== viewMode;
    prevViewMode.current = viewMode;

    if (isPlan) {
      const obsExtra = showObstacle ? obstacleDistCm / 100 + 0.72 : 0;
      const spanZ = D + obsExtra + 1.05;
      const spanX = L + 1.1;
      const halfSpan = Math.max(spanZ * 0.56, spanX * 0.48);
      const fovRad = (24 * Math.PI) / 180;
      const height = Math.max(4.4, halfSpan / Math.tan(fovRad * 0.5) + 1.0);
      const centerZ = showObstacle ? (obsExtra * 0.5) : 0.04;

      desiredPos.current.set(0, height, centerZ + 0.03);
      desiredTarget.current.set(0, 0, centerZ);
      desiredFov.current = 24;
      isTransitioning.current = true;
    } else if (modeChanged || isTransitioning.current) {
      desiredPos.current.set(L * 0.65 + 1.15, 1.56, D * 0.5 + 2.25);
      desiredTarget.current.set(0, 0.94, 0);
      desiredFov.current = 38;
      isTransitioning.current = true;
    }
  }, [viewMode, L, D, showObstacle, obstacleDistCm]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioning.current) {
      const speed = viewMode === 'plan' ? 6.5 : 5.5;
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        desiredPos.current.x,
        speed,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        desiredPos.current.y,
        speed,
        delta
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        desiredPos.current.z,
        speed,
        delta
      );

      controls.target.x = THREE.MathUtils.damp(
        controls.target.x,
        desiredTarget.current.x,
        speed,
        delta
      );
      controls.target.y = THREE.MathUtils.damp(
        controls.target.y,
        desiredTarget.current.y,
        speed,
        delta
      );
      controls.target.z = THREE.MathUtils.damp(
        controls.target.z,
        desiredTarget.current.z,
        speed,
        delta
      );

      if (Math.abs(camera.fov - desiredFov.current) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov.current, speed, delta);
        camera.updateProjectionMatrix();
      }

      controls.update();

      const distPos = camera.position.distanceTo(desiredPos.current);
      const distTarget = controls.target.distanceTo(desiredTarget.current);
      if (distPos < 0.015 && distTarget < 0.015) {
        isTransitioning.current = false;
      }
    }
  });

  const isPlan = viewMode === 'plan';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      enableRotate={!isPlan}
      enablePan
      minDistance={isPlan ? 2.5 : 1.45}
      maxDistance={isPlan ? 12 : 6.2}
      minPolarAngle={isPlan ? 0.004 : 0.1}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minAzimuthAngle={isPlan ? -Infinity : -Math.PI * 0.34}
      maxAzimuthAngle={
        isPlan ? Infinity : hasRightWall ? Math.PI * 0.34 : Math.PI * 0.56
      }
      onStart={() => {
        if (!isPlan) {
          isTransitioning.current = false;
        }
      }}
    />
  );
}
