import React, { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { PROFILE_W, getProfileFinish } from './showerMetrics.js';

export default function ObstacleToilet({
  L,
  D,
  isHinged,
  doorOpen,
  showObstacle,
  obstacleDistCm,
  hasCollision,
  profileFinish,
}) {
  const finish = useMemo(() => getProfileFinish(profileFinish), [profileFinish]);

  const hingeX = -L / 2 + PROFILE_W;
  const hingeZ = D / 2 - 0.015;
  const swingRadius = Math.max(0.45, L - PROFILE_W * 2 - 0.006);

  const sweepGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(swingRadius, 0);
    shape.absarc(0, 0, swingRadius, 0, -Math.PI / 2, true);
    shape.closePath();
    return new THREE.ShapeGeometry(shape, 36);
  }, [swingRadius]);

  const arcLinePoints = useMemo(() => {
    const pts = [[hingeX, 0.006, hingeZ]];
    const segs = 32;
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * (Math.PI / 2);
      pts.push([
        hingeX + swingRadius * Math.cos(a),
        0.006,
        hingeZ + swingRadius * Math.sin(a),
      ]);
    }
    pts.push([hingeX, 0.006, hingeZ]);
    return pts;
  }, [hingeX, hingeZ, swingRadius]);

  const bowlGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const hw = 0.175;
    shape.moveTo(-hw, -0.24);
    shape.lineTo(hw, -0.24);
    shape.lineTo(hw, 0.06);
    shape.absarc(0, 0.06, hw, 0, Math.PI, false);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.23,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.022,
      bevelSegments: 4,
      curveSegments: 28,
    });
  }, []);

  const lidGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const hw = 0.168;
    shape.moveTo(-hw, -0.22);
    shape.lineTo(hw, -0.22);
    shape.lineTo(hw, 0.06);
    shape.absarc(0, 0.06, hw, 0, Math.PI, false);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 2,
      curveSegments: 28,
    });
  }, []);

  useEffect(() => {
    return () => {
      sweepGeo.dispose();
      bowlGeo.dispose();
      lidGeo.dispose();
    };
  }, [sweepGeo, bowlGeo, lidGeo]);

  const distM = Number(obstacleDistCm) / 100;
  // Bowl front edge (with 0.018 bevel) sits exactly at z = D/2 + distM
  const toiletCenterZ = D / 2 + distM + 0.253;
  const plinthZ = D / 2 + distM + 0.505 + 0.09;

  return (
    <group name="obstacle-simulator">
      {/* Door swing clearance arc on floor when layout has hinged door */}
      {isHinged && (doorOpen || showObstacle) && (
        <group>
          <mesh
            geometry={sweepGeo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[hingeX, 0.004, hingeZ]}
          >
            <meshBasicMaterial
              color={hasCollision ? '#dc2626' : '#7b6f60'}
              transparent
              opacity={hasCollision ? 0.32 : 0.14}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={arcLinePoints}
            color={hasCollision ? '#dc2626' : '#7b6f60'}
            lineWidth={hasCollision ? 2.4 : 1.4}
            dashed={!hasCollision}
            dashSize={0.04}
            gapSize={0.03}
          />
        </group>
      )}

      {/* Wall-hung minimalist toilet obstacle */}
      {showObstacle && (
        <group name="wall-hung-toilet">
          {/* Architectural low concealed-cistern wall plinth */}
          <mesh position={[0, 0.56, plinthZ]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 1.12, 0.18]} />
            <meshStandardMaterial
              color="#D1C3AE"
              roughness={0.9}
              metalness={0.0}
              envMapIntensity={0.35}
            />
          </mesh>

          {/* Dual-flush minimalist actuator plate matching profile finish */}
          <group position={[0, 0.92, plinthZ - 0.092]}>
            <mesh castShadow>
              <boxGeometry args={[0.17, 0.11, 0.006]} />
              <meshStandardMaterial
                color={finish.hex}
                metalness={finish.metalness}
                roughness={finish.roughness}
                envMapIntensity={
                  finish.id === 'negro' ? 0.95 : finish.id === 'cromo' ? 1.45 : 1.25
                }
              />
            </mesh>
            <mesh position={[-0.03, 0, -0.004]}>
              <boxGeometry args={[0.045, 0.055, 0.004]} />
              <meshStandardMaterial color="#303030" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0.03, 0, -0.004]}>
              <boxGeometry args={[0.03, 0.055, 0.004]} />
              <meshStandardMaterial color="#303030" roughness={0.5} metalness={0.4} />
            </mesh>
          </group>

          {/* Suspended ceramic toilet pan (14 cm off floor) */}
          <mesh
            geometry={bowlGeo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.14, toiletCenterZ]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#f5f3ef"
              roughness={0.14}
              metalness={0.04}
              envMapIntensity={0.85}
            />
          </mesh>

          {/* Slim soft-close seat & lid */}
          <mesh
            geometry={lidGeo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.395, toiletCenterZ + 0.005]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#faf9f6"
              roughness={0.18}
              metalness={0.02}
              envMapIntensity={0.75}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
