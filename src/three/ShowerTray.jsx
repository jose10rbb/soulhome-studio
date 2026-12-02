import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { applyMetricBoxUVs, createStoneTrayTextures } from './proceduralTextures.js';
import { getTrayColor } from './showerMetrics.js';

function createTrayFootprintShape(L, D, isSemicircular) {
  const shape = new THREE.Shape();
  if (isSemicircular) {
    const S = L;
    shape.moveTo(-S / 2, S / 2);
    shape.lineTo(S / 2, S / 2);
    shape.absarc(-S / 2, S / 2, S, 0, -Math.PI / 2, true);
    shape.closePath();
    return shape;
  }

  shape.moveTo(-L / 2, -D / 2);
  shape.lineTo(L / 2, -D / 2);
  shape.lineTo(L / 2, D / 2);
  shape.lineTo(-L / 2, D / 2);
  shape.closePath();
  return shape;
}

function getHexLuminance(hex) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255;
}

export default function ShowerTray({ L, D, isSemicircular, trayColor }) {
  const colorSpec = useMemo(() => getTrayColor(trayColor), [trayColor]);

  const stoneTextures = useMemo(
    () =>
      createStoneTrayTextures({
        baseHex: colorSpec.hex,
        repeat: [1, 1],
        seed: 204917,
      }),
    [colorSpec.hex]
  );

  useEffect(() => {
    return () => {
      stoneTextures.dispose();
    };
  }, [stoneTextures]);

  const stoneMaterial = useMemo(() => {
    const luma = getHexLuminance(colorSpec.hex);
    const envMapIntensity = luma < 0.28 ? 0.3 : luma < 0.55 ? 0.38 : 0.44;
    return new THREE.MeshStandardMaterial({
      map: stoneTextures.map,
      normalMap: stoneTextures.normalMap,
      normalScale: new THREE.Vector2(0.045, 0.045),
      roughnessMap: stoneTextures.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity,
    });
  }, [stoneTextures, colorSpec.hex]);

  const drainChannelMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#181a1d',
        roughness: 0.48,
        metalness: 0.45,
        envMapIntensity: 0.7,
      }),
    []
  );

  useEffect(() => {
    return () => {
      stoneMaterial.dispose();
    };
  }, [stoneMaterial]);

  useEffect(() => {
    return () => {
      drainChannelMaterial.dispose();
    };
  }, [drainChannelMaterial]);

  const drainX = -L / 2 + 0.11;
  const drainW = 0.068;
  const drainLength = isSemicircular
    ? Math.max(0.28, L * 0.56)
    : Math.max(0.28, D - 0.18);
  const drainZ = isSemicircular ? -L * 0.12 : 0;
  const drainShapeY = -drainZ;

  const subBaseGeo = useMemo(() => {
    const shape = createTrayFootprintShape(L, D, isSemicircular);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.017,
      bevelEnabled: false,
      curveSegments: 42,
    });
    return applyMetricBoxUVs(geo, 0.75);
  }, [L, D, isSemicircular]);

  const deckGeo = useMemo(() => {
    const shape = createTrayFootprintShape(L, D, isSemicircular);
    const hole = new THREE.Path();
    const hx0 = drainX - drainW / 2;
    const hx1 = drainX + drainW / 2;
    const hy0 = drainShapeY - drainLength / 2;
    const hy1 = drainShapeY + drainLength / 2;

    hole.moveTo(hx0, hy0);
    hole.lineTo(hx0, hy1);
    hole.lineTo(hx1, hy1);
    hole.lineTo(hx1, hy0);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 42,
    });
    return applyMetricBoxUVs(geo, 0.75);
  }, [L, D, isSemicircular, drainX, drainW, drainShapeY, drainLength]);

  const rimGeo = useMemo(() => {
    const rimW = 0.036;
    if (isSemicircular) {
      const S = L;
      const shape = createTrayFootprintShape(L, D, true);

      const innerR = Math.max(0.2, S - rimW * 2);
      const cx = -S / 2 + rimW;
      const cy = S / 2 - rimW;
      const hole = new THREE.Path();
      hole.moveTo(cx, cy);
      hole.lineTo(cx, cy - innerR);
      hole.absarc(cx, cy, innerR, -Math.PI / 2, 0, false);
      hole.closePath();
      shape.holes.push(hole);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.005,
        bevelEnabled: true,
        bevelSize: 0.0012,
        bevelThickness: 0.001,
        bevelSegments: 2,
        curveSegments: 42,
      });
      return applyMetricBoxUVs(geo, 0.75);
    }

    const shape = createTrayFootprintShape(L, D, false);
    const hole = new THREE.Path();
    const ix = L / 2 - rimW;
    const iy = D / 2 - rimW;
    hole.moveTo(-ix, -iy);
    hole.lineTo(-ix, iy);
    hole.lineTo(ix, iy);
    hole.lineTo(ix, -iy);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.005,
      bevelEnabled: true,
      bevelSize: 0.0012,
      bevelThickness: 0.001,
      bevelSegments: 2,
    });
    return applyMetricBoxUVs(geo, 0.75);
  }, [L, D, isSemicircular]);

  const drainCoverGeo = useMemo(() => {
    const cw = (drainW - 0.012) * 0.5;
    const cl = (drainLength - 0.012) * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-cw, -cl);
    shape.lineTo(cw, -cl);
    shape.lineTo(cw, cl);
    shape.lineTo(-cw, cl);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.0038,
      bevelEnabled: true,
      bevelSize: 0.0008,
      bevelThickness: 0.0008,
      bevelSegments: 2,
    });
    return applyMetricBoxUVs(geo, 0.75, [drainX, drainShapeY, 0]);
  }, [drainW, drainLength, drainX, drainShapeY]);

  useEffect(() => {
    return () => {
      subBaseGeo.dispose();
      deckGeo.dispose();
      rimGeo.dispose();
      drainCoverGeo.dispose();
    };
  }, [subBaseGeo, deckGeo, rimGeo, drainCoverGeo]);

  return (
    <group name="shower-tray">
      {/* Flush lower slab sitting directly on bathroom floor (y = 0, no legs) */}
      <mesh
        geometry={subBaseGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        castShadow
        receiveShadow
        material={stoneMaterial}
      />

      {/* Upper stone deck with true recessed cutout for integrated hidden linear drain */}
      <mesh
        geometry={deckGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.017, 0]}
        castShadow
        receiveShadow
        material={stoneMaterial}
      />

      {/* Subtle perimeter tray rim bringing outer height to exact 0.03 m */}
      <mesh
        geometry={rimGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.024, 0]}
        castShadow
        receiveShadow
        material={stoneMaterial}
      />

      {/* Integrated flush hidden linear drain (brushed dark channel + flush stone cover) */}
      <group name="hidden-linear-drain">
        {/* Recessed drainage trough floor */}
        <mesh
          position={[drainX, 0.0178, drainZ]}
          receiveShadow
          material={drainChannelMaterial}
        >
          <boxGeometry args={[drainW + 0.002, 0.0015, drainLength + 0.002]} />
        </mesh>

        {/* Recessed dark stainless perimeter channel walls (inset 0.5 mm to avoid Z-fighting) */}
        <mesh
          position={[drainX - drainW / 2 + 0.0012, 0.0212, drainZ]}
          receiveShadow
          material={drainChannelMaterial}
        >
          <boxGeometry args={[0.0014, 0.0068, drainLength - 0.001]} />
        </mesh>
        <mesh
          position={[drainX + drainW / 2 - 0.0012, 0.0212, drainZ]}
          receiveShadow
          material={drainChannelMaterial}
        >
          <boxGeometry args={[0.0014, 0.0068, drainLength - 0.001]} />
        </mesh>
        <mesh
          position={[drainX, 0.0212, drainZ - drainLength / 2 + 0.0012]}
          receiveShadow
          material={drainChannelMaterial}
        >
          <boxGeometry args={[drainW - 0.001, 0.0068, 0.0014]} />
        </mesh>
        <mesh
          position={[drainX, 0.0212, drainZ + drainLength / 2 - 0.0012]}
          receiveShadow
          material={drainChannelMaterial}
        >
          <boxGeometry args={[drainW - 0.001, 0.0068, 0.0014]} />
        </mesh>

        {/* Flush integrated stone cover plate leaving a clean 6 mm perimeter drainage slit */}
        <mesh
          geometry={drainCoverGeo}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[drainX, 0.02, drainZ]}
          castShadow
          receiveShadow
          material={stoneMaterial}
        />
      </group>
    </group>
  );
}
