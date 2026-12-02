import React, { useMemo, useState } from 'react';
import ShowerScene from './components/ShowerScene.jsx';
import catalogRules from './data/catalog_rules.json';
import i18n from './data/i18n.json';
import { computeTechnicalMetrics } from './three/showerMetrics.js';

const PROFILE_LABELS = {
  negro: 'Negro mate',
  cromo: 'Cromo',
  dorado: 'Oro cepillado',
  gris: 'Gris cepillado',
};

const GLASS_OPTIONS = [
  { id: 'incoloro', key: 'glClear' },
  { id: 'mate', key: 'glMatte' },
  { id: 'fume', key: 'glFume' },
];

export default function App() {
  const t = i18n.es;

  const [element, setElement] = useState('ambos');
  const [layout, setLayout] = useState('frontal1');
  const [angularMode, setAngularMode] = useState('esquina');
  const [trayShape, setTrayShape] = useState('rectangular');
  const [lengthCm, setLengthCm] = useState(120);
  const [depthCm, setDepthCm] = useState(80);
  const [profileFinish, setProfileFinish] = useState('negro');
  const [glassType, setGlassType] = useState('incoloro');
  const [trayColor, setTrayColor] = useState('blanco');
  const [doorOpen, setDoorOpen] = useState(false);
  const [viewMode, setViewMode] = useState('persp');
  const [showObstacle, setShowObstacle] = useState(false);
  const [obstacleDistCm, setObstacleDistCm] = useState(60);
  const [hasCollision, setHasCollision] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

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

  const canAnimateDoor =
    metrics.hasEnclosure && layout !== 'fijo';

  const handleLayoutChange = (nextLayout) => {
    setLayout(nextLayout);
    if (nextLayout !== 'angular' && element !== 'plato') {
      setTrayShape('rectangular');
    }
    if (nextLayout === 'frontal2' && lengthCm < 139) {
      setLengthCm(150);
    }
  };

  return (
    <div className="sh-app">
      <div className="sh-canvas-wrap">
        <ShowerScene
          element={element}
          layout={layout}
          angularMode={angularMode}
          trayShape={trayShape}
          lengthCm={lengthCm}
          depthCm={depthCm}
          profileFinish={profileFinish}
          glassType={glassType}
          trayColor={trayColor}
          doorOpen={doorOpen}
          viewMode={viewMode}
          showObstacle={showObstacle}
          obstacleDistCm={obstacleDistCm}
          onCollisionChange={setHasCollision}
        />
      </div>

      {/* Top-left header & collision/clearance readout */}
      <div className="sh-hud-top">
        <div className="sh-brand-card">
          <div className="sh-kicker">{t.kicker}</div>
          <div className="sh-title-row">
            <h1 className="sh-title">{t.title}</h1>
            <span className="sh-spec-meta">
              {metrics.effLengthCm} × {metrics.effDepthCm} cm
            </span>
          </div>
          <div className="sh-spec-meta" style={{ marginTop: 3 }}>
            {metrics.mechanicLabel}
          </div>
        </div>

        <div
          className={`sh-status-pill ${
            hasCollision ? 'sh-status-pill--warn' : 'sh-status-pill--ok'
          }`}
        >
          <span className="sh-status-dot" />
          <span>
            {hasCollision
              ? t.collisionWarn
              : `${t.clearanceOk} · Paso libre: ${metrics.clearEntryCm} cm`}
          </span>
        </div>
      </div>

      {/* Top-right action toggles */}
      <div className="sh-hud-actions">
        <button
          type="button"
          className={`sh-action-btn${doorOpen && canAnimateDoor ? ' sh-action-btn--active' : ''}`}
          disabled={!canAnimateDoor}
          onClick={() => setDoorOpen((v) => !v)}
        >
          {doorOpen ? t.btnDoorClose : t.btnDoorOpen}
        </button>

        <button
          type="button"
          className={`sh-action-btn${viewMode === 'plan' ? ' sh-action-btn--active' : ''}`}
          onClick={() => setViewMode((m) => (m === 'plan' ? 'persp' : 'plan'))}
        >
          {viewMode === 'plan' ? t.btnPerspView : t.btnPlanView}
        </button>

        <button
          type="button"
          className={`sh-action-btn${showObstacle ? ' sh-action-btn--active' : ''}`}
          onClick={() => setShowObstacle((v) => !v)}
        >
          {t.btnObstacle}
        </button>

        <button
          type="button"
          className="sh-action-btn"
          onClick={() => setControlsVisible((v) => !v)}
        >
          {controlsVisible ? 'Ocultar panel' : 'Mostrar panel'}
        </button>
      </div>

      {/* Temporary minimal test bar */}
      {controlsVisible && (
        <div className="sh-testbar">
          {/* 01 / Elemento & 02 / Distribucion */}
          <div className="sh-group">
            <span className="sh-label">{t.s1}</span>
            <div className="sh-pills">
              {[
                { id: 'ambos', label: t.needB },
                { id: 'mampara', label: t.needM },
                { id: 'plato', label: t.needP },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`sh-pill${element === item.id ? ' sh-pill--active' : ''}`}
                  onClick={() => setElement(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <span className="sh-label" style={{ marginTop: 4 }}>
              {t.s2}
            </span>
            <div className="sh-pills">
              {[
                { id: 'fijo', label: t.shFijo },
                { id: 'frontal1', label: t.shF1 },
                { id: 'frontal2', label: t.shF2 },
                { id: 'angular', label: t.shAng },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`sh-pill${layout === item.id ? ' sh-pill--active' : ''}`}
                  onClick={() => handleLayoutChange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {(layout === 'angular' || element === 'plato') && (
              <div className="sh-pills" style={{ marginTop: 2 }}>
                <button
                  type="button"
                  className={`sh-pill${
                    trayShape === 'rectangular' ? ' sh-pill--active' : ''
                  }`}
                  onClick={() => setTrayShape('rectangular')}
                >
                  {t.trRect}
                </button>
                <button
                  type="button"
                  className={`sh-pill${
                    trayShape === 'semicircular' ? ' sh-pill--active' : ''
                  }`}
                  onClick={() => setTrayShape('semicircular')}
                >
                  {t.trSemi}
                </button>
              </div>
            )}

            {layout === 'angular' && !metrics.isSemicircular && (
              <div className="sh-pills" style={{ marginTop: 2 }}>
                <button
                  type="button"
                  className={`sh-pill${
                    angularMode === 'esquina' ? ' sh-pill--active' : ''
                  }`}
                  onClick={() => setAngularMode('esquina')}
                >
                  {t.angCorner}
                </button>
                <button
                  type="button"
                  className={`sh-pill${
                    angularMode === 'lateral_fijo' ? ' sh-pill--active' : ''
                  }`}
                  onClick={() => setAngularMode('lateral_fijo')}
                >
                  {t.angSide}
                </button>
              </div>
            )}
          </div>

          {/* 03 / Medidas reales (cm) + Obstaculo */}
          <div className="sh-group">
            <span className="sh-label">{t.s3}</span>

            {metrics.isSemicircular ? (
              <div className="sh-range-row">
                <span className="sh-label">
                  Radio / Medida curva
                  <span className="sh-label-val">
                    {metrics.effLengthCm} × {metrics.effDepthCm} cm
                  </span>
                </span>
                <div className="sh-pills">
                  {catalogRules.openingMechanics.semicircular.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`sh-pill${
                        metrics.effLengthCm === sz ? ' sh-pill--active' : ''
                      }`}
                      onClick={() => setLengthCm(sz)}
                    >
                      {sz} × {sz} cm
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="sh-range-row">
                  <span className="sh-label">
                    {layout === 'frontal1' || layout === 'frontal2'
                      ? t.lblWidth
                      : t.lblLength}
                    <span className="sh-label-val">{lengthCm} cm</span>
                  </span>
                  <input
                    className="sh-range"
                    type="range"
                    min={56}
                    max={200}
                    step={1}
                    value={lengthCm}
                    onChange={(e) => setLengthCm(Number(e.target.value))}
                  />
                </div>

                <div className="sh-range-row">
                  <span className="sh-label">
                    {t.lblDepth}
                    <span className="sh-label-val">{depthCm} cm</span>
                  </span>
                  <input
                    className="sh-range"
                    type="range"
                    min={65}
                    max={100}
                    step={1}
                    value={depthCm}
                    onChange={(e) => setDepthCm(Number(e.target.value))}
                  />
                </div>
              </>
            )}

            {showObstacle && (
              <div className="sh-range-row" style={{ marginTop: 2 }}>
                <span className="sh-label">
                  {t.obsDist}
                  <span className="sh-label-val">{obstacleDistCm} cm</span>
                </span>
                <input
                  className="sh-range"
                  type="range"
                  min={35}
                  max={100}
                  step={1}
                  value={obstacleDistCm}
                  onChange={(e) => setObstacleDistCm(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          {/* 04 / Perfileria y Cristal */}
          <div className="sh-group">
            <span className="sh-label">{t.lblProf}</span>
            <div className="sh-pills">
              {catalogRules.profileFinishes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`sh-pill${profileFinish === p.id ? ' sh-pill--active' : ''}`}
                  onClick={() => setProfileFinish(p.id)}
                >
                  {PROFILE_LABELS[p.id] || p.id}
                </button>
              ))}
            </div>

            <span className="sh-label" style={{ marginTop: 4 }}>
              {t.lblGlass}
            </span>
            <div className="sh-pills">
              {GLASS_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`sh-pill${glassType === g.id ? ' sh-pill--active' : ''}`}
                  onClick={() => setGlassType(g.id)}
                >
                  {t[g.key]}
                </button>
              ))}
            </div>
          </div>

          {/* Color del plato (12 colores piedra lisa) */}
          <div className="sh-group">
            <span className="sh-label">
              {t.lblTrayCol}
              <span className="sh-label-val">
                {catalogRules.trayColors.find((c) => c.slug === trayColor)?.label || trayColor}
              </span>
            </span>
            <div className="sh-swatches">
              {catalogRules.trayColors.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  className={`sh-swatch${trayColor === c.slug ? ' sh-swatch--active' : ''}`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => setTrayColor(c.slug)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
