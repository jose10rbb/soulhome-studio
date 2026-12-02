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
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{ position: [2.1, 1.56, 2.85], fov: 38, near: 0.05, far: 40 }}
    >
      <color attach="background" args={['#D6CBB9']} />
      <fog attach="fog" args={['#D6CBB9', 9.5, 17]} />

      {/* Warm architectural indirect fill + directional sunlight */}
      <hemisphereLight args={['#fff5e6', '#b8ab98', 0.42]} />

      <directionalLight
        position={[3.2, 4.1, 2.8]}
        intensity={1.75}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.015}
        shadow-camera-left={-2.6}
        shadow-camera-right={2.6}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-1.8}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
      />

      <directionalLight position={[-2.6, 2.2, 2.0]} intensity={0.42} color="#e8eef5" />

      {/* Procedural HDR-free studio & architectural reflections */}
      <Environment resolution={256} frames={1}>
        {/* Warm right-front window softbox */}
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff3e0"
          scale={[4, 3.2, 1]}
          position={[4.5, 2.1, 2.4]}
          target={[0, 1, 0]}
        />
        {/* Overhead skylight diffuser */}
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#fffaf0"
          scale={[4.5, 3.5, 1]}
          position={[0, 4.8, 0.5]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Left warm cove bounce */}
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#ffe3ba"
          scale={[3.2, 1.4, 1]}
          position={[-4.2, 2.2, -0.5]}
          target={[0, 1.1, 0]}
        />
        {/* Crisp front-left specular strip for glass edges and chrome/gold */}
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#ffffff"
          scale={[0.7, 3.6, 1]}
          position={[-2.2, 1.6, 4.5]}
          target={[0, 1.0, 0]}
        />
        {/* Warm sand floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.85}
          color="#dfd2be"
          scale={[5, 5, 1]}
          position={[0, -3.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Soft ground contact shadows */}
      <ContactShadows
        position={[0, 0.0015, 0.15]}
        opacity={0.32}
        scale={5.5}
        blur={2.1}
        far={2.4}
        resolution={512}
        color="#3a3026"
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
