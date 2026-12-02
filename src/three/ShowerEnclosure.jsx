import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  applyCurvedArcMetricUVs,
  applyMetricBoxUVs,
  createBrushedMetalTextures,
  createFrostedGlassTextures,
} from './proceduralTextures.js';
import {
  ENCLOSURE_H,
  GLASS_DOOR_T,
  GLASS_FIXED_T,
  PROFILE_W,
  TRAY_H,
  getGlassSpec,
  getProfileFinish,
} from './showerMetrics.js';

function MetricBox({
  args,
  tileSize = 0.55,
  material,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  castShadow = false,
  receiveShadow = false,
}) {
  const [w, h, d] = args;
  const geometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(w, h, d);
    return applyMetricBoxUVs(geo, tileSize);
  }, [w, h, d, tileSize]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}

function PullHandle({ position, rotation = [0, 0, 0], profileMaterial }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Outer handle bar */}
      <MetricBox
        args={[0.015, 0.22, 0.008]}
        tileSize={0.45}
        material={profileMaterial}
        position={[0, 0, 0.028]}
        castShadow
      />
      {/* Inner handle bar */}
      <MetricBox
        args={[0.015, 0.22, 0.008]}
        tileSize={0.45}
        material={profileMaterial}
        position={[0, 0, -0.028]}
        castShadow
      />
      {/* Top & bottom standoffs */}
      <MetricBox
        args={[0.012, 0.012, 0.056]}
        tileSize={0.45}
        material={profileMaterial}
        position={[0, 0.085, 0]}
        castShadow
      />
      <MetricBox
        args={[0.012, 0.012, 0.056]}
        tileSize={0.45}
        material={profileMaterial}
        position={[0, -0.085, 0]}
        castShadow
      />
    </group>
  );
}

function createCurvedArcGeometry(innerRadius, thickness, height, aStart, aEnd, segs = 28) {
  const outerR = innerRadius + thickness;
  const shape = new THREE.Shape();
  shape.moveTo(innerRadius * Math.cos(aStart), -innerRadius * Math.sin(aStart));
  for (let i = 1; i <= segs; i += 1) {
    const a = aStart + ((aEnd - aStart) * i) / segs;
    shape.lineTo(innerRadius * Math.cos(a), -innerRadius * Math.sin(a));
  }
  for (let i = segs; i >= 0; i -= 1) {
    const a = aStart + ((aEnd - aStart) * i) / segs;
    shape.lineTo(outerR * Math.cos(a), -outerR * Math.sin(a));
  }
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segs,
  });
}

function SemicircularEnclosure({
  S,
  H,
  doorOpen,
  profileMaterial,
  glassMaterial,
}) {
  const animRef = useRef(doorOpen ? 1 : 0);
  const door1Ref = useRef();
  const door2Ref = useRef();

  const R = S - 0.018;
  const cx = -S / 2;
  const cz = -S / 2;

  const geos = useMemo(() => {
    const a0 = 0.015;
    const a1 = Math.PI / 8;
    const a2 = Math.PI / 4;
    const a3 = (3 * Math.PI) / 8;
    const a4 = Math.PI / 2 - 0.015;

    return {
      topRail: applyMetricBoxUVs(
        createCurvedArcGeometry(R - 0.016, 0.032, 0.03, 0, Math.PI / 2, 42),
        0.45
      ),
      botRail: applyMetricBoxUVs(
        createCurvedArcGeometry(R - 0.014, 0.028, 0.014, 0, Math.PI / 2, 42),
        0.45
      ),
      fixedBack: applyCurvedArcMetricUVs(
        createCurvedArcGeometry(R - 0.008, GLASS_FIXED_T, H - 0.028, a0, a1 + 0.012, 16),
        R,
        0.55
      ),
      fixedLeft: applyCurvedArcMetricUVs(
        createCurvedArcGeometry(R - 0.008, GLASS_FIXED_T, H - 0.028, a3 - 0.012, a4, 16),
        R,
        0.55
      ),
      doorBack: applyCurvedArcMetricUVs(
        createCurvedArcGeometry(R + 0.004, GLASS_DOOR_T, H - 0.032, a1 - 0.012, a2 - 0.003, 18),
        R + 0.007,
        0.55
      ),
      doorLeft: applyCurvedArcMetricUVs(
        createCurvedArcGeometry(R + 0.004, GLASS_DOOR_T, H - 0.032, a2 + 0.003, a3 + 0.012, 18),
        R + 0.007,
        0.55
      ),
    };
  }, [R, H]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  useFrame((_, delta) => {
    const target = doorOpen ? 1 : 0;
    animRef.current = THREE.MathUtils.damp(animRef.current, target, 5.5, delta);
    const swing = animRef.current * (Math.PI / 8 - 0.035);
    if (door1Ref.current) door1Ref.current.rotation.y = swing;
    if (door2Ref.current) door2Ref.current.rotation.y = -swing;
  });

  const handleR = R + 0.007;
  const ha1 = Math.PI / 4 - 0.055;
  const ha2 = Math.PI / 4 + 0.055;

  return (
    <group position={[cx, 0, cz]}>
      {/* Wall profiles at back wall (a=0) and left wall (a=PI/2) */}
      <MetricBox
        args={[PROFILE_W, H, PROFILE_W]}
        tileSize={0.45}
        material={profileMaterial}
        position={[R, H / 2, PROFILE_W / 2]}
        castShadow
      />
      <MetricBox
        args={[PROFILE_W, H, PROFILE_W]}
        tileSize={0.45}
        material={profileMaterial}
        position={[PROFILE_W / 2, H / 2, R]}
        castShadow
      />

      {/* Curved top & bottom rails */}
      <mesh
        geometry={geos.topRail}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, H - 0.03, 0]}
        castShadow
        material={profileMaterial}
      />
      <mesh
        geometry={geos.botRail}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        castShadow
        material={profileMaterial}
      />

      {/* 2 Curved Fixed Panels */}
      <mesh
        geometry={geos.fixedBack}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.014, 0]}
        material={glassMaterial}
      />
      <mesh
        geometry={geos.fixedLeft}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.014, 0]}
        material={glassMaterial}
      />

      {/* 2 Curved Sliding Doors */}
      <group ref={door1Ref}>
        <mesh
          geometry={geos.doorBack}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.016, 0]}
          material={glassMaterial}
        />
        <PullHandle
          position={[handleR * Math.cos(ha1), 1.02, handleR * Math.sin(ha1)]}
          rotation={[0, Math.PI / 2 - ha1, 0]}
          profileMaterial={profileMaterial}
        />
      </group>

      <group ref={door2Ref}>
        <mesh
          geometry={geos.doorLeft}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.016, 0]}
          material={glassMaterial}
        />
        <PullHandle
          position={[handleR * Math.cos(ha2), 1.02, handleR * Math.sin(ha2)]}
          rotation={[0, Math.PI / 2 - ha2, 0]}
          profileMaterial={profileMaterial}
        />
      </group>
    </group>
  );
}

export default function ShowerEnclosure({
  L,
  D,
  layout,
  angularMode,
  isSemicircular,
  isHinged,
  fijoPanelWidthM,
  showTray,
  profileFinish,
  glassType,
  doorOpen,
}) {
  const finish = useMemo(() => getProfileFinish(profileFinish), [profileFinish]);
  const glass = useMemo(() => getGlassSpec(glassType), [glassType]);

  const isBrushed = finish.id === 'dorado' || finish.id === 'gris';
  const isMatte = glass.id === 'mate';
  const isFume = glass.id === 'fume';

  const brushedTextures = useMemo(
    () =>
      isBrushed
        ? createBrushedMetalTextures({
            baseRoughness: finish.roughness,
            repeat: [1, 1],
            seed: 441289,
          })
        : null,
    [isBrushed, finish.roughness]
  );

  const frostedTextures = useMemo(
    () => (isMatte ? createFrostedGlassTextures({ repeat: [1, 1], seed: 319057 }) : null),
    [isMatte]
  );

  useEffect(() => {
    return () => {
      if (brushedTextures) brushedTextures.dispose();
    };
  }, [brushedTextures]);

  useEffect(() => {
    return () => {
      if (frostedTextures) frostedTextures.dispose();
    };
  }, [frostedTextures]);

  const profileMaterial = useMemo(() => {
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

  const glassMaterial = useMemo(() => {
    if (isMatte) {
      return new THREE.MeshPhysicalMaterial({
        color: '#eef2f3',
        transmission: 0.76,
        roughness: 1.0,
        roughnessMap: frostedTextures?.roughnessMap || null,
        normalMap: frostedTextures?.normalMap || null,
        normalScale: new THREE.Vector2(0.03, 0.03),
        metalness: 0,
        ior: 1.52,
        thickness: 0.012,
        clearcoat: 0.06,
        clearcoatRoughness: 0.14,
        attenuationColor: new THREE.Color('#e4eae8'),
        attenuationDistance: 0.38,
        envMapIntensity: 0.8,
        transparent: false,
      });
    }

    if (isFume) {
      return new THREE.MeshPhysicalMaterial({
        color: '#9aa0a6',
        transmission: 0.72,
        roughness: 0.025,
        metalness: 0,
        ior: 1.52,
        thickness: 0.008,
        clearcoat: 0,
        specularIntensity: 0.95,
        specularColor: new THREE.Color('#ffffff'),
        attenuationColor: new THREE.Color('#1f2328'),
        attenuationDistance: 0.035,
        envMapIntensity: 1.35,
        transparent: false,
      });
    }

    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transmission: 0.96,
      roughness: 0.015,
      metalness: 0,
      ior: 1.52,
      thickness: 0.008,
      clearcoat: 0,
      specularIntensity: 0.9,
      specularColor: new THREE.Color('#ffffff'),
      attenuationColor: new THREE.Color('#d4ebe6'),
      attenuationDistance: 0.75,
      envMapIntensity: 1.15,
      transparent: false,
    });
  }, [isMatte, isFume, frostedTextures]);

  useEffect(() => {
    return () => {
      profileMaterial.dispose();
    };
  }, [profileMaterial]);

  useEffect(() => {
    return () => {
      glassMaterial.dispose();
    };
  }, [glassMaterial]);

  const animRef = useRef(doorOpen ? 1 : 0);
  const hingedRef = useRef();
  const slideSingleRef = useRef();
  const slideF2LeftRef = useRef();
  const slideF2RightRef = useRef();
  const angFrontDoorRef = useRef();
  const angSideDoorRef = useRef();
  const angLatDoorRef = useRef();

  useFrame((_, delta) => {
    const target = doorOpen ? 1 : 0;
    animRef.current = THREE.MathUtils.damp(animRef.current, target, 5.8, delta);
    const t = animRef.current;

    if (hingedRef.current) {
      hingedRef.current.rotation.y = -t * (Math.PI / 2);
    }
    if (slideSingleRef.current) {
      const slideDist = Math.max(0.2, L * 0.5 - 0.08);
      slideSingleRef.current.position.x = -t * slideDist;
    }
    if (slideF2LeftRef.current) {
      const slideDist = Math.max(0.14, L * 0.25 - 0.06);
      slideF2LeftRef.current.position.x = -t * slideDist;
    }
    if (slideF2RightRef.current) {
      const slideDist = Math.max(0.14, L * 0.25 - 0.06);
      slideF2RightRef.current.position.x = t * slideDist;
    }
    if (angFrontDoorRef.current) {
      const slideFront = Math.max(0.18, L * 0.5 - 0.08);
      angFrontDoorRef.current.position.x = -t * slideFront;
    }
    if (angSideDoorRef.current) {
      const slideSide = Math.max(0.18, D * 0.5 - 0.08);
      angSideDoorRef.current.position.z = -t * slideSide;
    }
    if (angLatDoorRef.current) {
      const slideLat = Math.max(0.18, L * 0.5 - 0.08);
      angLatDoorRef.current.position.x = -t * slideLat;
    }
  });

  const baseY = showTray ? TRAY_H : 0;
  const H = ENCLOSURE_H;
  const zF = D / 2 - 0.015;
  const xR = L / 2 - 0.015;

  return (
    <group name="shower-enclosure" position={[0, baseY, 0]}>
      {/* 1. FIJO (Walk-in fixed panel + stabilizer bar) */}
      {layout === 'fijo' && (
        <group>
          {/* Left wall profile */}
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          {/* Bottom U-channel */}
          <MetricBox
            args={[fijoPanelWidthM, 0.016, 0.018]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + fijoPanelWidthM / 2, 0.008, zF]}
            castShadow
          />
          {/* Fixed glass panel */}
          {(() => {
            const glassW = Math.max(0.25, fijoPanelWidthM - PROFILE_W * 0.6);
            const gx = -L / 2 + PROFILE_W * 0.6 + glassW / 2;
            const barX = Math.max(-L / 2 + 0.16, -L / 2 + fijoPanelWidthM - 0.14);
            const barLen = Math.max(0.25, D - 0.015);
            return (
              <>
                <MetricBox
                  args={[glassW, H - 0.016, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[gx, H / 2 + 0.004, zF]}
                />
                {/* Top stabilizer bar to back wall */}
                <group position={[barX, H - 0.032, (zF - D / 2) / 2]}>
                  <MetricBox
                    args={[0.014, 0.014, barLen]}
                    tileSize={0.45}
                    material={profileMaterial}
                    castShadow
                  />
                  {/* Back wall flange */}
                  <MetricBox
                    args={[0.032, 0.032, 0.008]}
                    tileSize={0.45}
                    material={profileMaterial}
                    position={[0, 0, -barLen / 2 + 0.004]}
                    castShadow
                  />
                  {/* Glass clamp */}
                  <MetricBox
                    args={[0.026, 0.026, 0.022]}
                    tileSize={0.45}
                    material={profileMaterial}
                    position={[0, 0, barLen / 2]}
                    castShadow
                  />
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* 2A. FRONTAL 1 HINGED (Panaji, < 96 cm) */}
      {layout === 'frontal1' && isHinged && (
        <group>
          {/* Left & Right wall profiles */}
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[L / 2 - PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          {/* Minimal bottom water-seal strip */}
          <MetricBox
            args={[L - PROFILE_W * 2, 0.01, 0.018]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, 0.005, zF]}
            castShadow
          />
          {/* Hinged door pivot */}
          {(() => {
            const doorW = Math.max(0.35, L - PROFILE_W * 2 - 0.006);
            return (
              <group ref={hingedRef} position={[-L / 2 + PROFILE_W, 0, zF]}>
                <MetricBox
                  args={[doorW, H - 0.024, GLASS_DOOR_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[doorW / 2 + 0.003, H / 2 + 0.004, 0]}
                />
                {/* Top & bottom pivot hinges */}
                <MetricBox
                  args={[0.026, 0.068, 0.022]}
                  tileSize={0.45}
                  material={profileMaterial}
                  position={[0.012, 0.34, 0]}
                  castShadow
                />
                <MetricBox
                  args={[0.026, 0.068, 0.022]}
                  tileSize={0.45}
                  material={profileMaterial}
                  position={[0.012, H - 0.34, 0]}
                  castShadow
                />
                <PullHandle position={[doorW - 0.06, 1.02, 0]} profileMaterial={profileMaterial} />
              </group>
            );
          })()}
        </group>
      )}

      {/* 2B. FRONTAL 1 SLIDING (Benares / Mumbai, >= 96 cm) */}
      {layout === 'frontal1' && !isHinged && (
        <group>
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[L / 2 - PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          {/* Top & bottom rails */}
          <MetricBox
            args={[L - PROFILE_W * 2, 0.03, 0.034]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, H - 0.015, zF]}
            castShadow
          />
          <MetricBox
            args={[L - PROFILE_W * 2, 0.014, 0.03]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, 0.007, zF]}
            castShadow
          />

          {(() => {
            const fixedW = L * 0.5 - 0.012;
            const doorW = L * 0.5 + 0.016;
            const fixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const doorBaseX = L / 2 - PROFILE_W * 0.75 - doorW / 2;
            return (
              <>
                <MetricBox
                  args={[fixedW, H - 0.036, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[fixedX, H / 2, zF - 0.009]}
                />
                <group ref={slideSingleRef}>
                  <MetricBox
                    args={[doorW, H - 0.038, GLASS_DOOR_T]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[doorBaseX, H / 2, zF + 0.008]}
                  />
                  <PullHandle
                    position={[doorBaseX + doorW / 2 - 0.068, 1.02, zF + 0.008]}
                    profileMaterial={profileMaterial}
                  />
                  {/* Bottom roller glides */}
                  <MetricBox
                    args={[0.022, 0.016, 0.014]}
                    tileSize={0.45}
                    material={profileMaterial}
                    position={[doorBaseX - doorW / 2 + 0.08, 0.018, zF + 0.008]}
                    castShadow
                  />
                  <MetricBox
                    args={[0.022, 0.016, 0.014]}
                    tileSize={0.45}
                    material={profileMaterial}
                    position={[doorBaseX + doorW / 2 - 0.08, 0.018, zF + 0.008]}
                    castShadow
                  />
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* 3. FRONTAL 2 (Surat / Kanpur: 2 outer fixed + 2 central sliding) */}
      {layout === 'frontal2' && (
        <group>
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[L / 2 - PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[L - PROFILE_W * 2, 0.03, 0.034]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, H - 0.015, zF]}
            castShadow
          />
          <MetricBox
            args={[L - PROFILE_W * 2, 0.014, 0.03]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, 0.007, zF]}
            castShadow
          />

          {(() => {
            const fixedW = L * 0.25 - 0.01;
            const doorW = L * 0.25 + 0.016;
            const leftFixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const rightFixedX = L / 2 - PROFILE_W * 0.75 - fixedW / 2;
            const leftDoorX = -doorW / 2 + 0.002;
            const rightDoorX = doorW / 2 - 0.002;
            return (
              <>
                <MetricBox
                  args={[fixedW, H - 0.036, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[leftFixedX, H / 2, zF - 0.009]}
                />
                <MetricBox
                  args={[fixedW, H - 0.036, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[rightFixedX, H / 2, zF - 0.009]}
                />

                <group ref={slideF2LeftRef}>
                  <MetricBox
                    args={[doorW, H - 0.038, GLASS_DOOR_T]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[leftDoorX, H / 2, zF + 0.008]}
                  />
                  <PullHandle
                    position={[leftDoorX + doorW / 2 - 0.055, 1.02, zF + 0.008]}
                    profileMaterial={profileMaterial}
                  />
                </group>

                <group ref={slideF2RightRef}>
                  <MetricBox
                    args={[doorW, H - 0.038, GLASS_DOOR_T]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[rightDoorX, H / 2, zF + 0.008]}
                  />
                  <PullHandle
                    position={[rightDoorX - doorW / 2 + 0.055, 1.02, zF + 0.008]}
                    profileMaterial={profileMaterial}
                  />
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* 4A. ANGULAR SEMICIRCULAR (Sintra) */}
      {layout === 'angular' && isSemicircular && (
        <SemicircularEnclosure
          S={L}
          H={H}
          doorOpen={doorOpen}
          profileMaterial={profileMaterial}
          glassMaterial={glassMaterial}
        />
      )}

      {/* 4B. ANGULAR ESQUINA (Agra / Indore: 2 fixed + 2 corner sliding) */}
      {layout === 'angular' && !isSemicircular && angularMode === 'esquina' && (
        <group>
          {/* Wall profiles */}
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W + 0.008, H, PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, H / 2, -D / 2 + PROFILE_W / 2]}
            castShadow
          />

          {/* Front & Right L-rails */}
          <MetricBox
            args={[L - PROFILE_W * 0.5, 0.03, 0.034]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, H - 0.015, zF]}
            castShadow
          />
          <MetricBox
            args={[0.034, 0.03, D - PROFILE_W * 0.5]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, H - 0.015, 0]}
            castShadow
          />
          <MetricBox
            args={[L - PROFILE_W * 0.5, 0.014, 0.03]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, 0.007, zF]}
            castShadow
          />
          <MetricBox
            args={[0.03, 0.014, D - PROFILE_W * 0.5]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, 0.007, 0]}
            castShadow
          />

          {(() => {
            const frontFixedW = L * 0.5 - 0.01;
            const frontDoorW = L * 0.5 + 0.008;
            const sideFixedW = D * 0.5 - 0.01;
            const sideDoorW = D * 0.5 + 0.008;

            const frontFixedX = -L / 2 + PROFILE_W * 0.7 + frontFixedW / 2;
            const frontDoorBaseX = xR - frontDoorW / 2 - 0.004;
            const sideFixedZ = -D / 2 + PROFILE_W * 0.7 + sideFixedW / 2;
            const sideDoorBaseZ = zF - sideDoorW / 2 - 0.004;

            return (
              <>
                {/* Front Fixed & Sliding Door */}
                <MetricBox
                  args={[frontFixedW, H - 0.036, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[frontFixedX, H / 2, zF - 0.009]}
                />
                <group ref={angFrontDoorRef}>
                  <MetricBox
                    args={[frontDoorW, H - 0.038, GLASS_DOOR_T]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[frontDoorBaseX, H / 2, zF + 0.008]}
                  />
                  <PullHandle
                    position={[xR - 0.068, 1.02, zF + 0.008]}
                    profileMaterial={profileMaterial}
                  />
                </group>

                {/* Right Side Fixed & Sliding Door */}
                <MetricBox
                  args={[GLASS_FIXED_T, H - 0.036, sideFixedW]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[xR - 0.009, H / 2, sideFixedZ]}
                />
                <group ref={angSideDoorRef}>
                  <MetricBox
                    args={[GLASS_DOOR_T, H - 0.038, sideDoorW]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[xR + 0.008, H / 2, sideDoorBaseZ]}
                  />
                  <PullHandle
                    position={[xR + 0.008, 1.02, zF - 0.068]}
                    rotation={[0, Math.PI / 2, 0]}
                    profileMaterial={profileMaterial}
                  />
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* 4C. ANGULAR LATERAL FIJO (Benares / Mumbai Angular) */}
      {layout === 'angular' && !isSemicircular && angularMode === 'lateral_fijo' && (
        <group>
          {/* Left-front wall profile, back-right wall profile, and corner post */}
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W + 0.008]}
            tileSize={0.45}
            material={profileMaterial}
            position={[-L / 2 + PROFILE_W / 2, H / 2, zF]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W, H, PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, H / 2, -D / 2 + PROFILE_W / 2]}
            castShadow
          />
          <MetricBox
            args={[PROFILE_W + 0.006, H, PROFILE_W + 0.006]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, H / 2, zF]}
            castShadow
          />

          {/* Front top/bottom rails & right bottom channel */}
          <MetricBox
            args={[L - PROFILE_W * 0.5, 0.03, 0.034]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, H - 0.015, zF]}
            castShadow
          />
          <MetricBox
            args={[L - PROFILE_W * 0.5, 0.014, 0.03]}
            tileSize={0.45}
            material={profileMaterial}
            position={[0, 0.007, zF]}
            castShadow
          />
          <MetricBox
            args={[0.018, 0.016, D - PROFILE_W]}
            tileSize={0.45}
            material={profileMaterial}
            position={[xR, 0.008, 0]}
            castShadow
          />

          {/* Right full-depth fixed panel */}
          <MetricBox
            args={[GLASS_FIXED_T, H - 0.024, D - PROFILE_W * 1.4]}
            tileSize={0.55}
            material={glassMaterial}
            position={[xR, H / 2, -0.005]}
          />

          {(() => {
            const fixedW = L * 0.5 - 0.012;
            const doorW = L * 0.5 + 0.014;
            const fixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const doorBaseX = xR - PROFILE_W * 0.45 - doorW / 2;
            return (
              <>
                <MetricBox
                  args={[fixedW, H - 0.036, GLASS_FIXED_T]}
                  tileSize={0.55}
                  material={glassMaterial}
                  position={[fixedX, H / 2, zF - 0.009]}
                />
                <group ref={angLatDoorRef}>
                  <MetricBox
                    args={[doorW, H - 0.038, GLASS_DOOR_T]}
                    tileSize={0.55}
                    material={glassMaterial}
                    position={[doorBaseX, H / 2, zF + 0.008]}
                  />
                  <PullHandle
                    position={[doorBaseX + doorW / 2 - 0.068, 1.02, zF + 0.008]}
                    profileMaterial={profileMaterial}
                  />
                </group>
              </>
            );
          })()}
        </group>
      )}
    </group>
  );
}
