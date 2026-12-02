import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ENCLOSURE_H,
  GLASS_DOOR_T,
  GLASS_FIXED_T,
  PROFILE_W,
  TRAY_H,
  getGlassSpec,
  getProfileFinish,
} from './showerMetrics.js';

function PullHandle({ position, rotation = [0, 0, 0], matProps }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Outer handle bar */}
      <mesh position={[0, 0, 0.028]} castShadow>
        <boxGeometry args={[0.015, 0.22, 0.008]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      {/* Inner handle bar */}
      <mesh position={[0, 0, -0.028]} castShadow>
        <boxGeometry args={[0.015, 0.22, 0.008]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      {/* Top & bottom standoffs */}
      <mesh position={[0, 0.085, 0]} castShadow>
        <boxGeometry args={[0.012, 0.012, 0.056]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[0, -0.085, 0]} castShadow>
        <boxGeometry args={[0.012, 0.012, 0.056]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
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
  matProps,
  glassProps,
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
      topRail: createCurvedArcGeometry(R - 0.016, 0.032, 0.03, 0, Math.PI / 2, 42),
      botRail: createCurvedArcGeometry(R - 0.014, 0.028, 0.014, 0, Math.PI / 2, 42),
      fixedBack: createCurvedArcGeometry(R - 0.008, GLASS_FIXED_T, H - 0.028, a0, a1 + 0.012, 16),
      fixedLeft: createCurvedArcGeometry(R - 0.008, GLASS_FIXED_T, H - 0.028, a3 - 0.012, a4, 16),
      doorBack: createCurvedArcGeometry(R + 0.004, GLASS_DOOR_T, H - 0.032, a1 - 0.012, a2 - 0.003, 18),
      doorLeft: createCurvedArcGeometry(R + 0.004, GLASS_DOOR_T, H - 0.032, a2 + 0.003, a3 + 0.012, 18),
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
      <mesh position={[R, H / 2, PROFILE_W / 2]} castShadow>
        <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[PROFILE_W / 2, H / 2, R]} castShadow>
        <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
        <meshStandardMaterial {...matProps} />
      </mesh>

      {/* Curved top & bottom rails */}
      <mesh geometry={geos.topRail} rotation={[-Math.PI / 2, 0, 0]} position={[0, H - 0.03, 0]} castShadow>
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh geometry={geos.botRail} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} castShadow>
        <meshStandardMaterial {...matProps} />
      </mesh>

      {/* 2 Curved Fixed Panels */}
      <mesh geometry={geos.fixedBack} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <meshPhysicalMaterial {...glassProps} />
      </mesh>
      <mesh geometry={geos.fixedLeft} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <meshPhysicalMaterial {...glassProps} />
      </mesh>

      {/* 2 Curved Sliding Doors */}
      <group ref={door1Ref}>
        <mesh geometry={geos.doorBack} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
          <meshPhysicalMaterial {...glassProps} />
        </mesh>
        <PullHandle
          position={[handleR * Math.cos(ha1), 1.02, handleR * Math.sin(ha1)]}
          rotation={[0, Math.PI / 2 - ha1, 0]}
          matProps={matProps}
        />
      </group>

      <group ref={door2Ref}>
        <mesh geometry={geos.doorLeft} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
          <meshPhysicalMaterial {...glassProps} />
        </mesh>
        <PullHandle
          position={[handleR * Math.cos(ha2), 1.02, handleR * Math.sin(ha2)]}
          rotation={[0, Math.PI / 2 - ha2, 0]}
          matProps={matProps}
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

  const matProps = useMemo(
    () => ({
      color: finish.hex,
      metalness: finish.metalness,
      roughness: finish.roughness,
      envMapIntensity: 1.35,
    }),
    [finish]
  );

  const glassProps = useMemo(() => {
    const isMatte = glass.id === 'mate';
    const isFume = glass.id === 'fume';
    return {
      color: glass.color,
      transmission: isMatte ? 0.52 : isFume ? 0.6 : 0.92,
      roughness: isMatte ? 0.68 : isFume ? 0.08 : 0.04,
      metalness: 0,
      ior: 1.5,
      thickness: 0.02,
      reflectivity: 0.55,
      clearcoat: isMatte ? 0.08 : 0.28,
      clearcoatRoughness: isMatte ? 0.45 : 0.08,
      envMapIntensity: 1.45,
      attenuationColor: isFume ? '#22262a' : isMatte ? '#e2e6e8' : '#d9ecea',
      attenuationDistance: isFume ? 0.55 : isMatte ? 0.45 : 1.8,
      transparent: false,
    };
  }, [glass]);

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
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Bottom U-channel */}
          <mesh position={[-L / 2 + fijoPanelWidthM / 2, 0.008, zF]} castShadow>
            <boxGeometry args={[fijoPanelWidthM, 0.016, 0.018]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Fixed glass panel */}
          {(() => {
            const glassW = Math.max(0.25, fijoPanelWidthM - PROFILE_W * 0.6);
            const gx = -L / 2 + PROFILE_W * 0.6 + glassW / 2;
            const barX = Math.max(-L / 2 + 0.16, -L / 2 + fijoPanelWidthM - 0.14);
            const barLen = Math.max(0.25, D - 0.015);
            return (
              <>
                <mesh position={[gx, H / 2 + 0.004, zF]} castShadow>
                  <boxGeometry args={[glassW, H - 0.016, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                {/* Top stabilizer bar to back wall */}
                <group position={[barX, H - 0.032, (zF - D / 2) / 2]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.014, 0.014, barLen]} />
                    <meshStandardMaterial {...matProps} />
                  </mesh>
                  {/* Back wall flange */}
                  <mesh position={[0, 0, -barLen / 2 + 0.004]} castShadow>
                    <boxGeometry args={[0.032, 0.032, 0.008]} />
                    <meshStandardMaterial {...matProps} />
                  </mesh>
                  {/* Glass clamp */}
                  <mesh position={[0, 0, barLen / 2]} castShadow>
                    <boxGeometry args={[0.026, 0.026, 0.022]} />
                    <meshStandardMaterial {...matProps} />
                  </mesh>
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
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[L / 2 - PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Minimal bottom water-seal strip */}
          <mesh position={[0, 0.005, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 2, 0.01, 0.018]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Hinged door pivot */}
          {(() => {
            const doorW = Math.max(0.35, L - PROFILE_W * 2 - 0.006);
            return (
              <group ref={hingedRef} position={[-L / 2 + PROFILE_W, 0, zF]}>
                <mesh position={[doorW / 2 + 0.003, H / 2 + 0.004, 0]} castShadow>
                  <boxGeometry args={[doorW, H - 0.024, GLASS_DOOR_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                {/* Top & bottom pivot hinges */}
                <mesh position={[0.012, 0.34, 0]} castShadow>
                  <boxGeometry args={[0.026, 0.068, 0.022]} />
                  <meshStandardMaterial {...matProps} />
                </mesh>
                <mesh position={[0.012, H - 0.34, 0]} castShadow>
                  <boxGeometry args={[0.026, 0.068, 0.022]} />
                  <meshStandardMaterial {...matProps} />
                </mesh>
                <PullHandle position={[doorW - 0.06, 1.02, 0]} matProps={matProps} />
              </group>
            );
          })()}
        </group>
      )}

      {/* 2B. FRONTAL 1 SLIDING (Benares / Mumbai, >= 96 cm) */}
      {layout === 'frontal1' && !isHinged && (
        <group>
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[L / 2 - PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Top & bottom rails */}
          <mesh position={[0, H - 0.015, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 2, 0.03, 0.034]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, 0.007, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 2, 0.014, 0.03]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

          {(() => {
            const fixedW = L * 0.5 - 0.012;
            const doorW = L * 0.5 + 0.016;
            const fixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const doorBaseX = L / 2 - PROFILE_W * 0.75 - doorW / 2;
            return (
              <>
                <mesh position={[fixedX, H / 2, zF - 0.009]} castShadow>
                  <boxGeometry args={[fixedW, H - 0.036, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                <group ref={slideSingleRef}>
                  <mesh position={[doorBaseX, H / 2, zF + 0.008]} castShadow>
                    <boxGeometry args={[doorW, H - 0.038, GLASS_DOOR_T]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[doorBaseX + doorW / 2 - 0.068, 1.02, zF + 0.008]}
                    matProps={matProps}
                  />
                  {/* Bottom roller glides */}
                  <mesh position={[doorBaseX - doorW / 2 + 0.08, 0.018, zF + 0.008]} castShadow>
                    <boxGeometry args={[0.022, 0.016, 0.014]} />
                    <meshStandardMaterial {...matProps} />
                  </mesh>
                  <mesh position={[doorBaseX + doorW / 2 - 0.08, 0.018, zF + 0.008]} castShadow>
                    <boxGeometry args={[0.022, 0.016, 0.014]} />
                    <meshStandardMaterial {...matProps} />
                  </mesh>
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* 3. FRONTAL 2 (Surat / Kanpur: 2 outer fixed + 2 central sliding) */}
      {layout === 'frontal2' && (
        <group>
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[L / 2 - PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, H - 0.015, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 2, 0.03, 0.034]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, 0.007, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 2, 0.014, 0.03]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

          {(() => {
            const fixedW = L * 0.25 - 0.01;
            const doorW = L * 0.25 + 0.016;
            const leftFixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const rightFixedX = L / 2 - PROFILE_W * 0.75 - fixedW / 2;
            const leftDoorX = -doorW / 2 + 0.002;
            const rightDoorX = doorW / 2 - 0.002;
            return (
              <>
                <mesh position={[leftFixedX, H / 2, zF - 0.009]} castShadow>
                  <boxGeometry args={[fixedW, H - 0.036, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                <mesh position={[rightFixedX, H / 2, zF - 0.009]} castShadow>
                  <boxGeometry args={[fixedW, H - 0.036, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>

                <group ref={slideF2LeftRef}>
                  <mesh position={[leftDoorX, H / 2, zF + 0.008]} castShadow>
                    <boxGeometry args={[doorW, H - 0.038, GLASS_DOOR_T]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[leftDoorX + doorW / 2 - 0.055, 1.02, zF + 0.008]}
                    matProps={matProps}
                  />
                </group>

                <group ref={slideF2RightRef}>
                  <mesh position={[rightDoorX, H / 2, zF + 0.008]} castShadow>
                    <boxGeometry args={[doorW, H - 0.038, GLASS_DOOR_T]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[rightDoorX - doorW / 2 + 0.055, 1.02, zF + 0.008]}
                    matProps={matProps}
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
          matProps={matProps}
          glassProps={glassProps}
        />
      )}

      {/* 4B. ANGULAR ESQUINA (Agra / Indore: 2 fixed + 2 corner sliding) */}
      {layout === 'angular' && !isSemicircular && angularMode === 'esquina' && (
        <group>
          {/* Wall profiles */}
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, H / 2, -D / 2 + PROFILE_W / 2]} castShadow>
            <boxGeometry args={[PROFILE_W + 0.008, H, PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

          {/* Front & Right L-rails */}
          <mesh position={[0, H - 0.015, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 0.5, 0.03, 0.034]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, H - 0.015, 0]} castShadow>
            <boxGeometry args={[0.034, 0.03, D - PROFILE_W * 0.5]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, 0.007, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 0.5, 0.014, 0.03]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, 0.007, 0]} castShadow>
            <boxGeometry args={[0.03, 0.014, D - PROFILE_W * 0.5]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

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
                <mesh position={[frontFixedX, H / 2, zF - 0.009]} castShadow>
                  <boxGeometry args={[frontFixedW, H - 0.036, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                <group ref={angFrontDoorRef}>
                  <mesh position={[frontDoorBaseX, H / 2, zF + 0.008]} castShadow>
                    <boxGeometry args={[frontDoorW, H - 0.038, GLASS_DOOR_T]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[xR - 0.068, 1.02, zF + 0.008]}
                    matProps={matProps}
                  />
                </group>

                {/* Right Side Fixed & Sliding Door */}
                <mesh position={[xR - 0.009, H / 2, sideFixedZ]} castShadow>
                  <boxGeometry args={[GLASS_FIXED_T, H - 0.036, sideFixedW]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                <group ref={angSideDoorRef}>
                  <mesh position={[xR + 0.008, H / 2, sideDoorBaseZ]} castShadow>
                    <boxGeometry args={[GLASS_DOOR_T, H - 0.038, sideDoorW]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[xR + 0.008, 1.02, zF - 0.068]}
                    rotation={[0, Math.PI / 2, 0]}
                    matProps={matProps}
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
          <mesh position={[-L / 2 + PROFILE_W / 2, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W + 0.008]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, H / 2, -D / 2 + PROFILE_W / 2]} castShadow>
            <boxGeometry args={[PROFILE_W, H, PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, H / 2, zF]} castShadow>
            <boxGeometry args={[PROFILE_W + 0.006, H, PROFILE_W + 0.006]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

          {/* Front top/bottom rails & right bottom channel */}
          <mesh position={[0, H - 0.015, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 0.5, 0.03, 0.034]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, 0.007, zF]} castShadow>
            <boxGeometry args={[L - PROFILE_W * 0.5, 0.014, 0.03]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[xR, 0.008, 0]} castShadow>
            <boxGeometry args={[0.018, 0.016, D - PROFILE_W]} />
            <meshStandardMaterial {...matProps} />
          </mesh>

          {/* Right full-depth fixed panel */}
          <mesh position={[xR, H / 2, -0.005]} castShadow>
            <boxGeometry args={[GLASS_FIXED_T, H - 0.024, D - PROFILE_W * 1.4]} />
            <meshPhysicalMaterial {...glassProps} />
          </mesh>

          {(() => {
            const fixedW = L * 0.5 - 0.012;
            const doorW = L * 0.5 + 0.014;
            const fixedX = -L / 2 + PROFILE_W * 0.75 + fixedW / 2;
            const doorBaseX = xR - PROFILE_W * 0.45 - doorW / 2;
            return (
              <>
                <mesh position={[fixedX, H / 2, zF - 0.009]} castShadow>
                  <boxGeometry args={[fixedW, H - 0.036, GLASS_FIXED_T]} />
                  <meshPhysicalMaterial {...glassProps} />
                </mesh>
                <group ref={angLatDoorRef}>
                  <mesh position={[doorBaseX, H / 2, zF + 0.008]} castShadow>
                    <boxGeometry args={[doorW, H - 0.038, GLASS_DOOR_T]} />
                    <meshPhysicalMaterial {...glassProps} />
                  </mesh>
                  <PullHandle
                    position={[doorBaseX + doorW / 2 - 0.068, 1.02, zF + 0.008]}
                    matProps={matProps}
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
