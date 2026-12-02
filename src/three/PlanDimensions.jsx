import React from 'react';
import { Html, Line } from '@react-three/drei';

function DimensionLine({
  start,
  end,
  tickDir,
  label,
  color = '#1f1c18',
  labelVariant = 'default',
  tickSize = 0.055,
}) {
  const mid = [
    (start[0] + end[0]) * 0.5,
    (start[1] + end[1]) * 0.5,
    (start[2] + end[2]) * 0.5,
  ];

  const tickStartA = [
    start[0] - tickDir[0] * tickSize,
    start[1] - tickDir[1] * tickSize,
    start[2] - tickDir[2] * tickSize,
  ];
  const tickStartB = [
    start[0] + tickDir[0] * tickSize,
    start[1] + tickDir[1] * tickSize,
    start[2] + tickDir[2] * tickSize,
  ];
  const tickEndA = [
    end[0] - tickDir[0] * tickSize,
    end[1] - tickDir[1] * tickSize,
    end[2] - tickDir[2] * tickSize,
  ];
  const tickEndB = [
    end[0] + tickDir[0] * tickSize,
    end[1] + tickDir[1] * tickSize,
    end[2] + tickDir[2] * tickSize,
  ];

  const variantClass =
    labelVariant === 'warn'
      ? ' sh-dim-label--warn'
      : labelVariant === 'entry'
        ? ' sh-dim-label--entry'
        : '';

  return (
    <group renderOrder={20}>
      <Line
        points={[start, end]}
        color={color}
        lineWidth={1.8}
        depthTest={false}
        transparent
      />
      <Line
        points={[tickStartA, tickStartB]}
        color={color}
        lineWidth={1.8}
        depthTest={false}
        transparent
      />
      <Line
        points={[tickEndA, tickEndB]}
        color={color}
        lineWidth={1.8}
        depthTest={false}
        transparent
      />
      <Html position={mid} center zIndexRange={[15, 0]}>
        <div className={`sh-dim-label${variantClass}`}>{label}</div>
      </Html>
    </group>
  );
}

export default function PlanDimensions({
  viewMode,
  L,
  D,
  effLengthCm,
  effDepthCm,
  layout,
  angularMode,
  isSemicircular,
  isHinged,
  fijoPanelWidthM,
  clearEntryCm,
  hasEnclosure,
  showObstacle,
  obstacleDistCm,
  hasCollision,
}) {
  if (viewMode !== 'plan') return null;

  const yDim = 0.05;
  const backDimZ = -D / 2 - 0.24;
  const sideDimX = L / 2 + 0.26;
  const entryZ = D / 2 + 0.14;

  // Compute clear entry line endpoints based on layout
  let entryStart = [-L / 2 + 0.03, yDim, entryZ];
  let entryEnd = [L / 2 - 0.03, yDim, entryZ];
  let entryTick = [0, 0, 1];

  if (hasEnclosure) {
    if (layout === 'fijo') {
      entryStart = [-L / 2 + fijoPanelWidthM, yDim, entryZ];
      entryEnd = [L / 2, yDim, entryZ];
    } else if (layout === 'frontal1') {
      if (isHinged) {
        entryStart = [-L / 2 + 0.03, yDim, entryZ];
        entryEnd = [L / 2 - 0.03, yDim, entryZ];
      } else {
        entryStart = [0, yDim, entryZ];
        entryEnd = [L / 2 - 0.03, yDim, entryZ];
      }
    } else if (layout === 'frontal2') {
      entryStart = [-L * 0.25 + 0.04, yDim, entryZ];
      entryEnd = [L * 0.25 - 0.04, yDim, entryZ];
    } else if (layout === 'angular') {
      if (isSemicircular) {
        const S = L;
        const R = S - 0.02;
        const a1 = Math.PI / 8;
        const a2 = (3 * Math.PI) / 8;
        entryStart = [-S / 2 + R * Math.cos(a1), yDim, -S / 2 + R * Math.sin(a1)];
        entryEnd = [-S / 2 + R * Math.cos(a2), yDim, -S / 2 + R * Math.sin(a2)];
        entryTick = [0.707, 0, 0.707];
      } else if (angularMode === 'esquina') {
        entryStart = [0.02, yDim, D / 2 + 0.04];
        entryEnd = [L / 2 + 0.04, yDim, 0.02];
        entryTick = [0.707, 0, 0.707];
      } else {
        entryStart = [0, yDim, entryZ];
        entryEnd = [L / 2 - 0.03, yDim, entryZ];
      }
    }
  }

  const distM = Number(obstacleDistCm) / 100;
  const obsLineX = -0.29;

  return (
    <group name="plan-dimensions">
      {/* Overall Length (Largo) */}
      <DimensionLine
        start={[-L / 2, yDim, backDimZ]}
        end={[L / 2, yDim, backDimZ]}
        tickDir={[0, 0, 1]}
        label={`Largo: ${effLengthCm} cm`}
      />

      {/* Overall Depth / Width (Ancho / Fondo) */}
      <DimensionLine
        start={[sideDimX, yDim, -D / 2]}
        end={[sideDimX, yDim, D / 2]}
        tickDir={[1, 0, 0]}
        label={`Fondo: ${effDepthCm} cm`}
      />

      {/* Clear Entry Opening (Paso libre) */}
      {hasEnclosure && clearEntryCm > 0 && (
        <DimensionLine
          start={entryStart}
          end={entryEnd}
          tickDir={entryTick}
          label={`Paso libre: ${clearEntryCm} cm`}
          color="#215734"
          labelVariant="entry"
        />
      )}

      {/* Obstacle distance clearance line */}
      {showObstacle && (
        <DimensionLine
          start={[obsLineX, 0.42, D / 2]}
          end={[obsLineX, 0.42, D / 2 + distM]}
          tickDir={[1, 0, 0]}
          label={
            hasCollision
              ? `Obstáculo: ${obstacleDistCm} cm (¡Colisión!)`
              : `Obstáculo: ${obstacleDistCm} cm`
          }
          color={hasCollision ? '#dc2626' : '#1f1c18'}
          labelVariant={hasCollision ? 'warn' : 'default'}
        />
      )}
    </group>
  );
}
