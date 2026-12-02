import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  applyMetricBoxUVs,
  createBrushedMetalTextures,
  createMicrocementTextures,
} from './proceduralTextures.js';
import { getProfileFinish } from './showerMetrics.js';

function ShowerFixtures({ L, D, profileFinish }) {
  const finish = useMemo(() => getProfileFinish(profileFinish), [profileFinish]);
  const isBrushed = finish.id === 'dorado' || finish.id === 'gris';

  const brushedTextures = useMemo(
    () =>
      isBrushed
        ? createBrushedMetalTextures({
            baseRoughness: finish.roughness,
            repeat: [2, 2],
            seed: 441289,
          })
        : null,
    [isBrushed, finish.roughness]
  );

  useEffect(() => {
    return () => {
      if (brushedTextures) brushedTextures.dispose();
    };
  }, [brushedTextures]);

  const fixtureMaterial = useMemo(() => {
    const envIntensity =
      finish.id === 'negro' ? 0.95 : finish.id === 'cromo' ? 1.45 : 1.25;
    const mat = new THREE.MeshStandardMaterial({
      color: finish.hex,
      metalness: finish.metalness,
      roughness: isBrushed ? 1.0 : finish.roughness,
      envMapIntensity: envIntensity,
    });
    if (brushedTextures) {
      mat.normalMap = brushedTextures.normalMap;
      mat.normalScale = new THREE.Vector2(0.06, 0.06);
      mat.roughnessMap = brushedTextures.roughnessMap;
    }
    return mat;
  }, [finish, isBrushed, brushedTextures]);

  useEffect(() => {
    return () => {
      fixtureMaterial.dispose();
    };
  }, [fixtureMaterial]);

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

  const wallX = -L / 2;
  const rainZ = -D * 0.1;
  const mixerZ = -D * 0.21;
  const wandZ = -D * 0.02;

  return (
    <group name="shower-fixtures">
      {/* Overhead Rain Showerhead */}
      <group position={[wallX, 1.92, rainZ]}>
        {/* Wall escutcheon */}
        <mesh
          position={[0.004, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.028, 0.028, 0.008, 28]} />
        </mesh>
        {/* Horizontal arm */}
        <mesh
          position={[0.17, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.01, 0.01, 0.34, 20]} />
        </mesh>
        {/* Elbow bend */}
        <mesh position={[0.34, -0.028, 0]} castShadow material={fixtureMaterial}>
          <cylinderGeometry args={[0.01, 0.01, 0.056, 20]} />
        </mesh>
        {/* Slim round rain disc */}
        <mesh
          position={[0.34, -0.058, 0]}
          castShadow
          receiveShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.125, 0.125, 0.01, 40]} />
        </mesh>
        {/* Subtle dark nozzle plate underneath */}
        <mesh position={[0.34, -0.0635, 0]}>
          <cylinderGeometry args={[0.114, 0.114, 0.002, 36]} />
          <meshStandardMaterial color="#232323" roughness={0.65} metalness={0.2} />
        </mesh>
      </group>

      {/* Recessed Thermostatic Mixer */}
      <group position={[wallX, 1.12, mixerZ]}>
        <mesh
          position={[0.004, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.052, 0.052, 0.008, 32]} />
        </mesh>
        <mesh
          position={[0.022, 0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.022, 0.022, 0.036, 24]} />
        </mesh>
        {/* Slim control lever */}
        <mesh position={[0.038, -0.026, 0]} castShadow material={fixtureMaterial}>
          <boxGeometry args={[0.01, 0.044, 0.012]} />
        </mesh>
      </group>

      {/* Handheld Shower (Teleducha) + Hose */}
      <group>
        {/* Outlet & holder */}
        <mesh
          position={[wallX + 0.005, 1.12, wandZ]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.02, 0.02, 0.01, 24]} />
        </mesh>
        <mesh
          position={[wallX + 0.022, 1.12, wandZ]}
          rotation={[0, 0, -Math.PI / 2]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.011, 0.011, 0.034, 18]} />
        </mesh>
        {/* Slim cylindrical wand */}
        <mesh
          position={[wallX + 0.038, 1.13, wandZ + 0.014]}
          rotation={[0.06, 0, 0]}
          castShadow
          material={fixtureMaterial}
        >
          <cylinderGeometry args={[0.011, 0.01, 0.21, 20]} />
        </mesh>
        {/* Flexible hanging hose */}
        <mesh geometry={hoseGeometry} castShadow material={fixtureMaterial} />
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
    () => createMicrocementTextures({ baseHex: '#D1C3AE', repeat: [1, 1], seed: 104729 }),
    []
  );
  const floorTextures = useMemo(
    () =>
      createMicrocementTextures({
        baseHex: '#C7B8A2',
        repeat: [9.5 / 1.75, 9.5 / 1.75],
        seed: 88193,
      }),
    []
  );

  useEffect(() => {
    return () => {
      wallTextures.dispose();
      floorTextures.dispose();
    };
  }, [wallTextures, floorTextures]);

  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: wallTextures.map,
        normalMap: wallTextures.normalMap,
        normalScale: new THREE.Vector2(0.14, 0.14),
        roughnessMap: wallTextures.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.35,
      }),
    [wallTextures]
  );

  const floorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: floorTextures.map,
        normalMap: floorTextures.normalMap,
        normalScale: new THREE.Vector2(0.11, 0.11),
        roughnessMap: floorTextures.roughnessMap,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.32,
      }),
    [floorTextures]
  );

  useEffect(() => {
    return () => {
      wallMaterial.dispose();
      floorMaterial.dispose();
    };
  }, [wallMaterial, floorMaterial]);

  const backLeft = -L / 2 - wallThick;
  const backRight = hasRightWall ? L / 2 + wallThick : L / 2 + 2.35;
  const backWidth = backRight - backLeft;

  const sideWallDepth = D + backWallThick + 0.12;
  const sideWallCenterZ = (-D / 2 - backWallThick + D / 2 + 0.12) * 0.5;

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
    applyMetricBoxUVs(geo, 1.75);

    return {
      backWallGeo: geo,
      nicheCx: cx,
      nicheW: nw,
      nicheSillY: sillY,
      nicheTotalH: sideH + nr,
    };
  }, [backLeft, backRight, L, wallH, backWallThick]);

  const nicheBackGeo = useMemo(
    () =>
      applyMetricBoxUVs(
        new THREE.BoxGeometry(nicheW + 0.24, nicheTotalH + 0.24, 0.055),
        1.75
      ),
    [nicheW, nicheTotalH]
  );

  const sideWallGeo = useMemo(
    () => applyMetricBoxUVs(new THREE.BoxGeometry(wallThick, wallH, sideWallDepth), 1.75),
    [wallThick, wallH, sideWallDepth]
  );

  const leftBgWallGeo = useMemo(
    () => applyMetricBoxUVs(new THREE.BoxGeometry(2.9, wallH, 0.14), 1.75),
    [wallH]
  );

  const ceilingGeo = useMemo(
    () =>
      applyMetricBoxUVs(
        new THREE.BoxGeometry(hasRightWall ? L + wallThick * 2 + 3.2 : 6.4, 0.1, 4.4),
        1.75
      ),
    [hasRightWall, L, wallThick]
  );

  useEffect(() => {
    return () => {
      backWallGeo.dispose();
      nicheBackGeo.dispose();
      sideWallGeo.dispose();
      leftBgWallGeo.dispose();
      ceilingGeo.dispose();
    };
  }, [backWallGeo, nicheBackGeo, sideWallGeo, leftBgWallGeo, ceilingGeo]);

  return (
    <group name="architectural-bathroom">
      {/* Continuous microcement bathroom floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0.35]}
        receiveShadow
        material={floorMaterial}
      >
        <planeGeometry args={[9.5, 9.5]} />
      </mesh>

      {/* Back wall with recessed arched niche (hornacina) */}
      <mesh
        geometry={backWallGeo}
        position={[0, 0, -D / 2 - backWallThick - 0.004]}
        castShadow
        receiveShadow
        material={wallMaterial}
      />

      {/* Solid backing slab behind the arched niche cavity */}
      <mesh
        geometry={nicheBackGeo}
        position={[nicheCx, nicheSillY + nicheTotalH * 0.5, -D / 2 - backWallThick - 0.032]}
        receiveShadow
        material={wallMaterial}
      />

      {/* Left shower partition wall */}
      <mesh
        geometry={sideWallGeo}
        position={[-L / 2 - wallThick / 2, wallH / 2, sideWallCenterZ]}
        castShadow
        receiveShadow
        material={wallMaterial}
      />

      {/* Architectural background wall extending left + warm indirect ceiling LED cove */}
      <group>
        <mesh
          geometry={leftBgWallGeo}
          position={[-L / 2 - 1.45, wallH / 2, -D / 2 - 0.72]}
          receiveShadow
          castShadow
          material={wallMaterial}
        />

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
          color="#ffdcad"
          intensity={1.45}
          distance={4.2}
          decay={2}
        />
      </group>

      {/* Dynamic right wall closing 3-wall alcove in frontal1 / frontal2 */}
      {hasRightWall && (
        <mesh
          geometry={sideWallGeo}
          position={[L / 2 + wallThick / 2, wallH / 2, sideWallCenterZ]}
          castShadow
          receiveShadow
          material={wallMaterial}
        />
      )}

      {/* Ceiling slab (hidden in top-down plan view so view is completely clear) */}
      {viewMode !== 'plan' && (
        <mesh
          geometry={ceilingGeo}
          position={[
            hasRightWall ? 0 : backLeft + backWidth / 2 - 1.1,
            wallH + 0.05,
            -0.1,
          ]}
          receiveShadow
          material={wallMaterial}
        />
      )}

      {/* Minimalist built-in shower fixtures on left wall */}
      {showEnclosure !== false && (
        <ShowerFixtures L={L} D={D} profileFinish={profileFinish} />
      )}
    </group>
  );
}
