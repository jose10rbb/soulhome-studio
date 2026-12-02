import React, { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import BathroomRoom from '../three/BathroomRoom.jsx';
import ShowerTray from '../three/ShowerTray.jsx';
import ShowerEnclosure from '../three/ShowerEnclosure.jsx';
import ObstacleToilet from '../three/ObstacleToilet.jsx';
import CameraRig from '../three/CameraRig.jsx';
import PlanDimensions from '../three/PlanDimensions.jsx';
import { computeTechnicalMetrics } from '../three/showerMetrics.js';

export default function ShowerScene({
  element = 'ambos',
  layout = 'frontal1',
  angularMode = 'esquina',
  trayShape = 'rectangular',
  lengthCm = 120,
  depthCm = 80,
  profileFinish = 'negro',
  glassType = 'incoloro',
  trayColor = 'blanco',
  doorOpen = false,
  viewMode = 'persp',
  showObstacle = false,
  obstacleDistCm = 70,
  onCollisionChange,
}) {
  const metrics = useMemo(
    () =>
      computeTechnicalMetrics({
        element,
        layout,
        angularMode,
        trayShape,
        lengthCm,
        depthCm,
        doorOpen,
        showObstacle,
        obstacleDistCm,
      }),
    [
      element,
      layout,
      angularMode,
      trayShape,
      lengthCm,
      depthCm,
      doorOpen,
      showObstacle,
      obstacleDistCm,
    ]
  );

  useEffect(() => {
    if (typeof onCollisionChange === 'function') {
      onCollisionChange(metrics.hasCollision);
    }
  }, [metrics.hasCollision, onCollisionChange]);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02,
      }}
      camera={{ position: [2.1, 1.56, 2.85], fov: 38, near: 0.05, far: 40 }}
    >
      <color attach="background" args={['#d3c6b4']} />
      <fog attach="fog" args={['#d3c6b4', 9.5, 17.5]} />

      {/* Warm architectural indirect fill + editorial afternoon sunlight */}
      <hemisphereLight args={['#fff6ea', '#9a8b77', 0.46]} />

      <directionalLight
        position={[3.4, 3.6, 2.9]}
        intensity={2.05}
        color="#ffecd2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.018}
        shadow-radius={3.5}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
      />

      <directionalLight position={[-2.9, 2.3, 2.2]} intensity={0.32} color="#dce6f2" />

      {/* Lightweight procedural 360° architectural HDRI for crisp glass & fixture reflections */}
      <Environment resolution={256} frames={1} environmentIntensity={0.85}>
        {/* Warm plaster room surround so chrome/glass never reflect pitch-black voids */}
        <mesh scale={18}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color="#d8cbb8" side={THREE.BackSide} />
        </mesh>

        {/* Sunlit architectural window split into 2 vertical panes (subtle mullion reflection) */}
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#fff4e2"
          scale={[1.4, 3.2, 1]}
          position={[4.6, 2.0, 1.45]}
          target={[0, 1.0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#fff4e2"
          scale={[1.4, 3.2, 1]}
          position={[4.6, 2.0, 2.95]}
          target={[0, 1.0, 0]}
        />

        {/* Overhead warm skylight diffuser */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fff9ef"
          scale={[4.5, 3.5, 1]}
          position={[0, 4.8, 0.4]}
          rotation={[Math.PI / 2, 0, 0]}
        />

        {/* Left warm indirect cove bounce */}
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#ffdfb3"
          scale={[3.4, 1.2, 1]}
          position={[-4.2, 2.2, -0.5]}
          target={[0, 1.1, 0]}
        />

        {/* Crisp front-left specular strip for glass edges & fixtures */}
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffffff"
          scale={[0.45, 3.6, 1]}
          position={[-2.2, 1.65, 4.6]}
          target={[0, 1.0, 0]}
        />

        {/* Warm travertine floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#ab9b85"
          scale={[6, 6, 1]}
          position={[0, -3.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Soft ground contact shadows */}
      <ContactShadows
        position={[0, 0.002, 0.15]}
        opacity={0.38}
        scale={5.2}
        blur={2.4}
        far={1.65}
        resolution={256}
        color="#33291f"
      />

      {/* Architectural bathroom walls, floor, arched niche & matching fixtures */}
      <BathroomRoom
        L={metrics.L}
        D={metrics.D}
        hasRightWall={metrics.hasRightWall}
        profileFinish={profileFinish}
        viewMode={viewMode}
        showEnclosure={metrics.hasEnclosure}
      />

      {/* Flush 3 cm smooth stone shower tray with hidden linear drain */}
      {metrics.showTray && (
        <ShowerTray
          L={metrics.L}
          D={metrics.D}
          isSemicircular={metrics.isSemicircular}
          trayColor={trayColor}
        />
      )}

      {/* Animated parametric glass enclosure */}
      {metrics.hasEnclosure && (
        <ShowerEnclosure
          L={metrics.L}
          D={metrics.D}
          layout={layout}
          angularMode={angularMode}
          isSemicircular={metrics.isSemicircular}
          isHinged={metrics.isHinged}
          fijoPanelWidthM={metrics.fijoPanelWidthM}
          showTray={metrics.showTray}
          profileFinish={profileFinish}
          glassType={glassType}
          doorOpen={doorOpen}
        />
      )}

      {/* Obstacle simulator & hinged door collision sweep arc */}
      <ObstacleToilet
        L={metrics.L}
        D={metrics.D}
        isHinged={metrics.isHinged}
        doorOpen={doorOpen}
        showObstacle={showObstacle}
        obstacleDistCm={obstacleDistCm}
        hasCollision={metrics.hasCollision}
        profileFinish={profileFinish}
      />

      {/* Top-down architectural dimensions in plan view */}
      <PlanDimensions
        viewMode={viewMode}
        L={metrics.L}
        D={metrics.D}
        effLengthCm={metrics.effLengthCm}
        effDepthCm={metrics.effDepthCm}
        layout={layout}
        angularMode={angularMode}
        isSemicircular={metrics.isSemicircular}
        isHinged={metrics.isHinged}
        fijoPanelWidthM={metrics.fijoPanelWidthM}
        clearEntryCm={metrics.clearEntryCm}
        hasEnclosure={metrics.hasEnclosure}
        showObstacle={showObstacle}
        obstacleDistCm={obstacleDistCm}
        hasCollision={metrics.hasCollision}
      />

      {/* Smart CameraRig with damped OrbitControls & Plan View transition */}
      <CameraRig
        viewMode={viewMode}
        L={metrics.L}
        D={metrics.D}
        hasRightWall={metrics.hasRightWall}
        showObstacle={showObstacle}
        obstacleDistCm={obstacleDistCm}
      />
    </Canvas>
  );
}
