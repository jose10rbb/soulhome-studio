import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createStoneTrayTextures } from './proceduralTextures.js';
import { getTrayColor, TRAY_H } from './showerMetrics.js';

export default function ShowerTray({ L, D, isSemicircular, trayColor }) {
  const colorSpec = useMemo(() => getTrayColor(trayColor), [trayColor]);

  const stoneTextures = useMemo(
    () =>
      createStoneTrayTextures({
        baseHex: colorSpec.hex,
        repeat: [1.8, 1.8],
        seed: 204917,
      }),
    [colorSpec.hex]
  );

  useEffect(() => {
    return () => {
      stoneTextures.dispose();
    };
  }, [stoneTextures]);

  const rimGeo = useMemo(() => {
    const rimW = 0.036;
    if (isSemicircular) {
      const S = L;
      const shape = new THREE.Shape();
      shape.moveTo(-S / 2, S / 2);
      shape.lineTo(S / 2, S / 2);
      shape.absarc(-S / 2, S / 2, S, 0, -Math.PI / 2, true);
      shape.closePath();

      const innerR = Math.max(0.2, S - rimW * 2);
      const cx = -S / 2 + rimW;
      const cy = S / 2 - rimW;
      const hole = new THREE.Path();
      hole.moveTo(cx, cy);
      hole.lineTo(cx, cy - innerR);
      hole.absarc(cx, cy, innerR, -Math.PI / 2, 0, false);
      hole.closePath();
      shape.holes.push(hole);

      return new THREE.ExtrudeGeometry(shape, {
        depth: 0.006,
        bevelEnabled: true,
        bevelSize: 0.0012,
        bevelThickness: 0.0012,
        bevelSegments: 2,
        curveSegments: 42,
      });
    }

    const shape = new THREE.Shape();
    shape.moveTo(-L / 2, -D / 2);
    shape.lineTo(L / 2, -D / 2);
    shape.lineTo(L / 2, D / 2);
    shape.lineTo(-L / 2, D / 2);
    shape.closePath();

    const hole = new THREE.Path();
    const ix = L / 2 - rimW;
    const iy = D / 2 - rimW;
    hole.moveTo(-ix, -iy);
    hole.lineTo(-ix, iy);
    hole.lineTo(ix, iy);
    hole.lineTo(ix, -iy);
    hole.closePath();
    shape.holes.push(hole);

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelSize: 0.0012,
      bevelThickness: 0.0012,
      bevelSegments: 2,
    });
  }, [L, D, isSemicircular]);

  const semiBaseGeo = useMemo(() => {
    if (!isSemicircular) return null;
    const S = L;
    const shape = new THREE.Shape();
    shape.moveTo(-S / 2, S / 2);
    shape.lineTo(S / 2, S / 2);
    shape.absarc(-S / 2, S / 2, S, 0, -Math.PI / 2, true);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: TRAY_H - 0.005,
      bevelEnabled: false,
      curveSegments: 42,
    });
  }, [L, isSemicircular]);

  useEffect(() => {
    return () => {
      rimGeo.dispose();
      if (semiBaseGeo) semiBaseGeo.dispose();
    };
  }, [rimGeo, semiBaseGeo]);

  const stoneMatProps = {
    map: stoneTextures.map,
    bumpMap: stoneTextures.bumpMap,
    bumpScale: 0.0022,
    roughnessMap: stoneTextures.roughnessMap,
    roughness: 1,
    metalness: 0.02,
    envMapIntensity: 0.5,
  };

  const drainX = -L / 2 + 0.11;
  const drainLength = isSemicircular ? Math.max(0.28, L * 0.56) : Math.max(0.28, D - 0.18);
  const drainZ = isSemicircular ? -L * 0.12 : 0;

  return (
    <group name="shower-tray">
      {/* Main stone tray slab sitting flush on floor (y = 0, no legs) */}
      {isSemicircular && semiBaseGeo ? (
        <mesh
          geometry={semiBaseGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...stoneMatProps} />
        </mesh>
      ) : (
        <mesh position={[0, (TRAY_H - 0.005) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[L, TRAY_H - 0.005, D]} />
          <meshStandardMaterial {...stoneMatProps} />
        </mesh>
      )}

      {/* Subtle perimeter tray rim bringing outer height to exact 0.03 m */}
      <mesh
        geometry={rimGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, TRAY_H - 0.006, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...stoneMatProps} />
      </mesh>

      {/* Hidden linear drain (dark recess + matching stone cover plate) */}
      <group position={[drainX, TRAY_H - 0.005, drainZ]}>
        {/* Dark drainage slit channel */}
        <mesh position={[0, 0.0008, 0]} receiveShadow>
          <boxGeometry args={[0.068, 0.0016, drainLength]} />
          <meshStandardMaterial color="#181818" roughness={0.85} metalness={0.1} />
        </mesh>
        {/* Matching stone drain cover plate leaving a clean 7 mm perimeter slit */}
        <mesh position={[0, 0.002, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.054, 0.0022, drainLength - 0.014]} />
          <meshStandardMaterial {...stoneMatProps} />
        </mesh>
      </group>
    </group>
  );
}
