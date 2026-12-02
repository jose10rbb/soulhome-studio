import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createMicrocementTextures } from './proceduralTextures.js';
import { getProfileFinish } from './showerMetrics.js';

function ShowerFixtures({ L, D, profileFinish }) {
  const finish = useMemo(() => getProfileFinish(profileFinish), [profileFinish]);

  const hoseGeometry = useMemo(() => {
    const x0 = -L / 2 + 0.026;
    const zOutlet = -D * 0.035;
    const zWand = -D * 0.02;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, 1.07, zOutlet),
      new THREE.Vector3(x0 + 0.026, 0.85, zOutlet + 0.022),
      new THREE.Vector3(x0 + 0.034, 0.63, (zOutlet + zWand) * 0.5 + 0.038),
      new THREE.Vector3(x0 + 0.028, 0.84, zWand + 0.036),
      new THREE.Vector3(x0 + 0.016, 1.03, zWand + 0.015),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.0055, 10, false);
  }, [L, D]);

  useEffect(() => {
    return () => {
      hoseGeometry.dispose();
    };
  }, [hoseGeometry]);

  const matProps = {
    color: finish.hex,
    metalness: finish.metalness,
    roughness: finish.roughness,
    envMapIntensity: 1.25,
  };

  const wallX = -L / 2;
  const rainZ = -D * 0.1;
  const mixerZ = -D * 0.21;
  const wandZ = -D * 0.02;

  return (
    <group name="shower-fixtures">
      {/* Overhead Rain Showerhead */}
      <group position={[wallX, 1.92, rainZ]}>
        {/* Wall escutcheon */}
        <mesh position={[0.004, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.008, 28]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Horizontal arm */}
        <mesh position={[0.17, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.34, 20]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Elbow bend */}
        <mesh position={[0.34, -0.028, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.056, 20]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Slim round rain disc */}
        <mesh position={[0.34, -0.058, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.125, 0.125, 0.01, 40]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Subtle dark nozzle plate underneath */}
        <mesh position={[0.34, -0.0635, 0]}>
          <cylinderGeometry args={[0.114, 0.114, 0.002, 36]} />
          <meshStandardMaterial color="#232323" roughness={0.65} metalness={0.2} />
        </mesh>
      </group>

      {/* Recessed Thermostatic Mixer */}
      <group position={[wallX, 1.12, mixerZ]}>
        <mesh position={[0.004, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.052, 0.052, 0.008, 32]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        <mesh position={[0.022, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.036, 24]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Slim control lever */}
        <mesh position={[0.038, -0.026, 0]} castShadow>
          <boxGeometry args={[0.01, 0.044, 0.012]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
      </group>

      {/* Handheld Shower (Teleducha) + Hose */}
      <group>
        {/* Outlet & holder */}
        <mesh position={[wallX + 0.005, 1.12, wandZ]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.01, 24]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        <mesh position={[wallX + 0.022, 1.12, wandZ]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.034, 18]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Slim cylindrical wand */}
        <mesh position={[wallX + 0.038, 1.13, wandZ + 0.014]} rotation={[0.06, 0, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.01, 0.21, 20]} />
          <meshStandardMaterial {...matProps} />
        </mesh>
        {/* Flexible hanging hose */}
        <mesh geometry={hoseGeometry} castShadow>
          <meshStandardMaterial {...matProps} />
        </mesh>
      </group>
    </group>
  );
}

export default function BathroomRoom({
  L,
  D,
  hasRightWall,
  profileFinish,
  viewMode,
  showEnclosure,
}) {
  const wallH = 2.65;
  const wallThick = 0.18;
  const backWallThick = 0.14;

  const wallTextures = useMemo(
    () => createMicrocementTextures({ baseHex: '#DFD5C6', repeat: [2.4, 2.1], seed: 104729 }),
    []
  );
  const floorTextures = useMemo(
    () => createMicrocementTextures({ baseHex: '#D6CBB9', repeat: [4.2, 4.2], seed: 88193 }),
    []
  );

  useEffect(() => {
    return () => {
      wallTextures.dispose();
      floorTextures.dispose();
    };
  }, [wallTextures, floorTextures]);

  const backLeft = -L / 2 - wallThick;
  const backRight = hasRightWall ? L / 2 + wallThick : L / 2 + 2.35;
  const backWidth = backRight - backLeft;

  const { backWallGeo, nicheCx, nicheW, nicheSillY, nicheTotalH } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(backLeft, 0);
    shape.lineTo(backRight, 0);
    shape.lineTo(backRight, wallH);
    shape.lineTo(backLeft, wallH);
    shape.closePath();

    const nw = Math.min(0.46, Math.max(0.32, L * 0.34));
    const nr = nw * 0.5;
    const sillY = 0.92;
    const sideH = 0.44;
    const archCy = sillY + sideH;
    const maxCx = L / 2 - nr - 0.12;
    const cx = Math.min(L * 0.14, maxCx);

    const hole = new THREE.Path();
    hole.moveTo(cx - nr, sillY);
    hole.lineTo(cx - nr, archCy);
    hole.absarc(cx, archCy, nr, Math.PI, 0, true);
    hole.lineTo(cx + nr, sillY);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: backWallThick,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
      curveSegments: 32,
    });

    return {
      backWallGeo: geo,
      nicheCx: cx,
      nicheW: nw,
      nicheSillY: sillY,
      nicheTotalH: sideH + nr,
    };
  }, [backLeft, backRight, L, wallH, backWallThick]);

  useEffect(() => {
    return () => {
      backWallGeo.dispose();
    };
  }, [backWallGeo]);

  const wallMatProps = {
    map: wallTextures.map,
    bumpMap: wallTextures.bumpMap,
    bumpScale: 0.0045,
    roughnessMap: wallTextures.roughnessMap,
    roughness: 1,
    metalness: 0.02,
    envMapIntensity: 0.55,
  };

  const floorMatProps = {
    map: floorTextures.map,
    bumpMap: floorTextures.bumpMap,
    bumpScale: 0.004,
    roughnessMap: floorTextures.roughnessMap,
    roughness: 1,
    metalness: 0.02,
    envMapIntensity: 0.45,
  };

  const sideWallDepth = D + backWallThick + 0.12;
  const sideWallCenterZ = (-D / 2 - backWallThick + D / 2 + 0.12) * 0.5;

  return (
    <group name="architectural-bathroom">
      {/* Continuous microcement bathroom floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.35]} receiveShadow>
        <planeGeometry args={[9.5, 9.5]} />
        <meshStandardMaterial {...floorMatProps} />
      </mesh>

      {/* Back wall with recessed arched niche (hornacina) */}
      <mesh
        geometry={backWallGeo}
        position={[0, 0, -D / 2 - backWallThick - 0.004]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...wallMatProps} />
      </mesh>

      {/* Solid backing slab behind the arched niche cavity */}
      <mesh
        position={[nicheCx, nicheSillY + nicheTotalH * 0.5, -D / 2 - backWallThick - 0.032]}
        receiveShadow
      >
        <boxGeometry args={[nicheW + 0.24, nicheTotalH + 0.24, 0.055]} />
        <meshStandardMaterial {...wallMatProps} />
      </mesh>

      {/* Left shower partition wall */}
      <mesh
        position={[-L / 2 - wallThick / 2, wallH / 2, sideWallCenterZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[wallThick, wallH, sideWallDepth]} />
        <meshStandardMaterial {...wallMatProps} />
      </mesh>

      {/* Architectural background wall extending left + warm indirect ceiling LED cove */}
      <group>
        <mesh
          position={[-L / 2 - 1.45, wallH / 2, -D / 2 - 0.72]}
          receiveShadow
          castShadow
        >
          <boxGeometry args={[2.9, wallH, 0.14]} />
          <meshStandardMaterial {...wallMatProps} />
        </mesh>

        {/* Warm indirect LED cove strip along top-left wall edge */}
        <mesh position={[-L / 2 - 1.35, 2.46, -D / 2 - 0.64]}>
          <boxGeometry args={[2.6, 0.022, 0.028]} />
          <meshStandardMaterial
            color="#fff2dc"
            emissive="#ffe3ba"
            emissiveIntensity={2.4}
            roughness={0.2}
          />
        </mesh>

        {/* Subtle warm light cast from left cove */}
        <pointLight
          position={[-L / 2 - 0.95, 2.34, -D / 2 - 0.42]}
          color="#ffe0b8"
          intensity={1.25}
          distance={3.8}
          decay={2}
        />
      </group>

      {/* Dynamic right wall closing 3-wall alcove in frontal1 / frontal2 */}
      {hasRightWall && (
        <mesh
          position={[L / 2 + wallThick / 2, wallH / 2, sideWallCenterZ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[wallThick, wallH, sideWallDepth]} />
          <meshStandardMaterial {...wallMatProps} />
        </mesh>
      )}

      {/* Ceiling slab (hidden in top-down plan view so view is completely clear) */}
      {viewMode !== 'plan' && (
        <mesh
          position={[
            hasRightWall ? 0 : backLeft + backWidth / 2 - 1.1,
            wallH + 0.05,
            -0.1,
          ]}
          receiveShadow
        >
          <boxGeometry args={[hasRightWall ? L + wallThick * 2 + 3.2 : 6.4, 0.1, 4.4]} />
          <meshStandardMaterial {...wallMatProps} />
        </mesh>
      )}

      {/* Minimalist built-in shower fixtures on left wall */}
      {showEnclosure !== false && (
        <ShowerFixtures L={L} D={D} profileFinish={profileFinish} />
      )}
    </group>
  );
}
