import catalogRules from '../data/catalog_rules.json';

export const ENCLOSURE_H = catalogRules.dimensions.enclosureHeightCm / 100; // 2.00 m
export const TRAY_H = catalogRules.dimensions.trayThicknessCm / 100; // 0.03 m
export const GLASS_FIXED_T = 0.008;
export const GLASS_DOOR_T = 0.006;
export const PROFILE_W = 0.025;

export const PROFILE_FINISHES = catalogRules.profileFinishes;
export const GLASS_TYPES = catalogRules.glassTypes;
export const TRAY_COLORS = catalogRules.trayColors;
export const OPENING_MECHANICS = catalogRules.openingMechanics;

export function getProfileFinish(id) {
  return (
    PROFILE_FINISHES.find((item) => item.id === id) ||
    PROFILE_FINISHES.find((item) => item.id === 'negro') ||
    PROFILE_FINISHES[0]
  );
}

export function getGlassSpec(id) {
  const normalized = id === 'any' || !id ? 'incoloro' : id;
  return (
    GLASS_TYPES.find((item) => item.id === normalized) ||
    GLASS_TYPES.find((item) => item.id === 'incoloro') ||
    GLASS_TYPES[0]
  );
}

export function getTrayColor(slug) {
  return (
    TRAY_COLORS.find((item) => item.slug === slug) ||
    TRAY_COLORS.find((item) => item.slug === 'blanco') ||
    TRAY_COLORS[0]
  );
}

/**
 * Computes real-scale (meters) dimensions, opening mechanics,
 * clear entry width, wall configuration and obstacle collision state.
 */
export function computeTechnicalMetrics({
  element = 'ambos',
  layout = 'frontal1',
  angularMode = 'esquina',
  trayShape = 'rectangular',
  lengthCm = 120,
  depthCm = 80,
  doorOpen = false,
  showObstacle = false,
  obstacleDistCm = 70,
  fijoWalkIn = true,
}) {
  const isSemicircular =
    trayShape === 'semicircular' && (layout === 'angular' || element === 'plato');

  let effLengthCm = Number(lengthCm) || 120;
  let effDepthCm = Number(depthCm) || 80;

  if (isSemicircular) {
    effLengthCm = effLengthCm <= 85 ? 80 : 90;
    effDepthCm = effLengthCm;
  }

  const L = effLengthCm / 100;
  const D = effDepthCm / 100;
  const hasEnclosure = element !== 'plato';
  const showTray = element !== 'mampara';

  const isHinged = hasEnclosure && layout === 'frontal1' && effLengthCm < 96;
  const hasRightWall = layout === 'frontal1' || layout === 'frontal2';

  let fijoPanelWidthM = L;
  if (layout === 'fijo') {
    if (fijoWalkIn) {
      fijoPanelWidthM =
        L >= 1.15
          ? Math.min(Math.max(L - 0.5, 0.65), 1.4)
          : Math.max(L - 0.45, 0.45);
    } else {
      fijoPanelWidthM = Math.max(L - 0.02, 0.45);
    }
  }

  let clearEntryCm = Math.round(L * 100);
  let mechanicLabel = 'Plato de ducha · Piedra lisa';

  if (hasEnclosure) {
    if (layout === 'fijo') {
      clearEntryCm = Math.max(0, Math.round((L - fijoPanelWidthM) * 100));
      mechanicLabel = 'Pune / Niza · Panel fijo + barra estabilizadora';
    } else if (layout === 'frontal1') {
      if (isHinged) {
        clearEntryCm = Math.max(30, Math.round((L - 0.06) * 100));
        mechanicLabel = 'Panaji · Puerta abatible 90° exterior';
      } else {
        clearEntryCm = Math.max(30, Math.round((L * 0.5 - 0.08) * 100));
        mechanicLabel = 'Benarés / Mumbai · 1 fija + 1 corredera';
      }
    } else if (layout === 'frontal2') {
      clearEntryCm = Math.max(30, Math.round((L * 0.5 - 0.12) * 100));
      mechanicLabel = 'Surat / Kanpur · 2 fijas + 2 correderas';
    } else if (layout === 'angular') {
      if (isSemicircular) {
        clearEntryCm = Math.round(L * 0.56 * 100);
        mechanicLabel = 'Sintra · Semicircular 2 fijas + 2 correderas curvas';
      } else if (angularMode === 'esquina') {
        clearEntryCm = Math.round(
          Math.hypot(Math.max(0.2, L * 0.5 - 0.08), Math.max(0.2, D * 0.5 - 0.08)) * 100
        );
        mechanicLabel = 'Agra / Indore · Angular esquina (2 fijas + 2 correderas)';
      } else {
        clearEntryCm = Math.max(30, Math.round((L * 0.5 - 0.08) * 100));
        mechanicLabel = 'Benarés / Mumbai Angular · Corredera + lateral fijo';
      }
    }
  } else if (isSemicircular) {
    mechanicLabel = `Plato Semicircular ${effLengthCm}×${effDepthCm} cm · Piedra lisa`;
  }

  const hasCollision = Boolean(
    showObstacle && isHinged && doorOpen && Number(obstacleDistCm) < 65
  );

  return {
    isSemicircular,
    effLengthCm,
    effDepthCm,
    L,
    D,
    hasEnclosure,
    showTray,
    isHinged,
    hasRightWall,
    fijoPanelWidthM,
    clearEntryCm,
    hasCollision,
    mechanicLabel,
  };
}
