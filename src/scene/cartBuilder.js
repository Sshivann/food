import * as THREE from 'three';
import {
  createBrushedSteelTextures,
  createCartPanelTextures,
  createAwningTextures,
  createLanternTexture,
  createMenuBoardTexture,
  createNeonSignTexture,
  createSoftGlowTexture
} from './textures.js';

/**
 * Sculpts a pleated Tibetan/Indian street-style momo dumpling geometry
 * with pinched top swirl and radial pleat ridges.
 */
function createPleatedMomoGeometry(radius = 0.044) {
  const geo = new THREE.SphereGeometry(radius, 18, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const normY = y / radius;

    if (normY < -0.25) {
      y *= 0.65;
    } else {
      const upperFactor = Math.max(0, (normY + 0.25) / 1.25);
      const pleat = Math.sin(angle * 10 + upperFactor * 1.1) * 0.14 * upperFactor * (1 - upperFactor * 0.4);
      const scale = 1 + pleat - upperFactor * 0.28;
      x *= scale;
      z *= scale;
      if (normY > 0.72) {
        y += radius * 0.18 * ((normY - 0.72) / 0.28);
      }
    }
    if (r < 0.001 && normY > 0.9) {
      y += radius * 0.12;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates tangled curved chowmein noodle strands using TubeGeometry.
 */
function createChowmeinCluster(radius = 0.18, strandCount = 12, noodleMat, veggieColors) {
  const cluster = new THREE.Group();

  for (let s = 0; s < strandCount; s++) {
    const pts = [];
    const baseAngle = (s / strandCount) * Math.PI * 2;
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      const a = baseAngle + t * 2.2 + Math.sin(s * 1.7 + k) * 0.45;
      const rad = radius * (0.25 + 0.7 * Math.sin(t * Math.PI + s * 0.3));
      const y = 0.02 + Math.sin(t * Math.PI) * 0.055 + ((s + k) % 3) * 0.006;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0068, 4, false), noodleMat);
    cluster.add(tube);
  }

  const vegMats = veggieColors.map((col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
  const stripGeo = new THREE.BoxGeometry(0.036, 0.008, 0.01);
  for (let v = 0; v < 16; v++) {
    const a = (v / 16) * Math.PI * 2 + v * 0.3;
    const r = radius * (0.2 + ((v * 37) % 65) / 100);
    const strip = new THREE.Mesh(stripGeo, vegMats[v % vegMats.length]);
    strip.position.set(Math.cos(a) * r, 0.065 + (v % 3) * 0.008, Math.sin(a) * r);
    strip.rotation.set((v % 5) * 0.15, a * 1.3, (v % 3) * 0.2);
    cluster.add(strip);
  }

  return cluster;
}

/**
 * Helper to create a cheap additive glow halo sprite (zero post-processing cost).
 */
function createGlowSprite(tex, colorHex, scaleX, scaleY, opacity = 0.45) {
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

/**
 * Tag every descendant mesh with a station key for fast raycast interaction.
 */
function tagInteractive(obj, stationId) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData.stationId = stationId;
    }
  });
}

/**
 * Builds the 3D Dream Fast Food street cart optimized for locked 60fps + rich click interactivity.
 */
export function buildStreetFoodCart() {
  const root = new THREE.Group();
  const glowTex = createSoftGlowTexture();

  // Lightweight PBR Materials
  const steelTex = createBrushedSteelTextures();
  steelTex.map.repeat.set(2, 1);
  steelTex.roughnessMap.repeat.set(2, 1);
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    map: steelTex.map,
    roughnessMap: steelTex.roughnessMap,
    bumpMap: steelTex.bumpMap,
    bumpScale: 0.003,
    roughness: 0.35,
    metalness: 0.85
  });

  const panelTex = createCartPanelTextures();
  panelTex.map.repeat.set(2, 1);
  panelTex.bumpMap.repeat.set(2, 1);
  const cartBodyMat = new THREE.MeshStandardMaterial({
    map: panelTex.map,
    bumpMap: panelTex.bumpMap,
    bumpScale: 0.006,
    roughness: 0.42,
    metalness: 0.35
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeeb436,
    roughness: 0.28,
    metalness: 0.85
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.45,
    metalness: 0.8
  });

  const copperGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc97b32,
    roughness: 0.26,
    metalness: 0.86
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x121419,
    roughness: 0.88,
    metalness: 0.04
  });

  // Fast single-pass transparent glass (avoids expensive double-render transmission pass)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.25,
    envMapIntensity: 1.5,
    depthWrite: false
  });

  // ------------------------------------------------------------------
  // 1. STEEL CHASSIS, WHEELS, AXLE & LPG GAS CYLINDER
  // ------------------------------------------------------------------
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.48), darkSteelMat);
  chassis.position.set(0, 0.45, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  const spokeGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.5, 6);
  const tireGeo = new THREE.TorusGeometry(0.31, 0.058, 12, 28);
  const rimGeo = new THREE.TorusGeometry(0.25, 0.024, 8, 24);
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.13, 14);

  [
    [-1.68, 0.35, -0.15],
    [1.68, 0.35, -0.15]
  ].forEach(([wx, wy, wz]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);

    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(rimGeo, goldTrimMat);
    rim.rotation.y = Math.PI / 2;
    wheelGroup.add(rim);

    const hub = new THREE.Mesh(hubGeo, copperGoldMat);
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(hub);

    for (let s = 0; s < 10; s++) {
      const spoke = new THREE.Mesh(spokeGeo, brushedSteelMat);
      spoke.rotation.x = (s * Math.PI) / 5;
      wheelGroup.add(spoke);
    }

    root.add(wheelGroup);
  });

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 3.48, 10), darkSteelMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.35, -0.15);
  root.add(axle);

  [-1.3, 1.3].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 10), darkSteelMat);
    leg.position.set(lx, 0.22, 0.54);
    leg.castShadow = true;
    root.add(leg);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.04, 12), rubberMat);
    foot.position.set(lx, 0.02, 0.54);
    root.add(foot);
  });

  [-0.54, 0.54].forEach((hz) => {
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), brushedSteelMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(-1.78, 0.94, hz);
    root.add(handleBar);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.18, 10), rubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(-1.95, 0.94, hz);
    root.add(grip);
  });

  // Authentic Red LPG Gas Cylinder + orange gas hose
  const lpgGroup = new THREE.Group();
  lpgGroup.position.set(-1.76, 0, 0.34);

  const lpgRedMat = new THREE.MeshStandardMaterial({
    color: 0xc22119,
    roughness: 0.36,
    metalness: 0.35
  });
  const lpgBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 16), lpgRedMat);
  lpgBody.position.y = 0.28;
  lpgBody.castShadow = true;
  lpgGroup.add(lpgBody);

  const lpgDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    lpgRedMat
  );
  lpgDome.position.y = 0.51;
  lpgGroup.add(lpgDome);

  const lpgBaseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.06, 14), darkSteelMat);
  lpgBaseRing.position.y = 0.03;
  lpgGroup.add(lpgBaseRing);

  const lpgCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.11, 14, 1, true), lpgRedMat);
  lpgCollar.position.y = 0.67;
  lpgGroup.add(lpgCollar);

  const regulator = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 10), copperGoldMat);
  regulator.position.y = 0.67;
  lpgGroup.add(regulator);
  root.add(lpgGroup);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.76, 0.69, 0.34),
    new THREE.Vector3(-1.68, 0.98, 0.26),
    new THREE.Vector3(-1.42, 1.38, 0.14),
    new THREE.Vector3(-1.12, 1.44, 0.12)
  ]);
  const gasHose = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 14, 0.014, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xe66a1c, roughness: 0.75 })
  );
  root.add(gasHose);

  // ------------------------------------------------------------------
  // 2. PAINTED SHEET-METAL BODY, BRUSHED COUNTER & BACKSPLASH
  // ------------------------------------------------------------------
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.84, 1.34), cartBodyMat);
  body.position.set(0, 0.92, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  [
    [-1.54, -0.68],
    [1.54, -0.68],
    [-1.54, 0.68],
    [1.54, 0.68]
  ].forEach(([cx, cz]) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.88, 0.06), goldTrimMat);
    trim.position.set(cx, 0.92, cz);
    root.add(trim);
  });

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.06, 1.44), brushedSteelMat);
  counterTop.position.set(0, 1.36, 0);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  root.add(counterTop);

  const servingLedge = new THREE.Mesh(
    new THREE.BoxGeometry(3.04, 0.055, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.35, metalness: 0.32 })
  );
  servingLedge.position.set(0, 1.24, 0.83);
  servingLedge.castShadow = true;
  servingLedge.receiveShadow = true;
  root.add(servingLedge);

  [-1.14, 0, 1.14].forEach((bx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.24), goldTrimMat);
    bracket.position.set(bx, 1.14, 0.77);
    bracket.rotation.x = 0.35;
    root.add(bracket);
  });

  const backSplash = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.34, 0.055), brushedSteelMat);
  backSplash.position.set(0, 1.54, -0.65);
  root.add(backSplash);

  const utensilRail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.5, 6), brushedSteelMat);
  utensilRail.rotation.z = Math.PI / 2;
  utensilRail.position.set(0, 1.65, -0.59);
  root.add(utensilRail);

  [-0.55, -0.15, 0.85].forEach((ux, idx) => {
    const uGroup = new THREE.Group();
    uGroup.position.set(ux, 1.65, -0.58);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 6), brushedSteelMat);
    stem.position.y = -0.11;
    uGroup.add(stem);

    if (idx === 0) {
      const scoop = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 12), brushedSteelMat);
      scoop.rotation.x = Math.PI / 2;
      scoop.position.y = -0.23;
      uGroup.add(scoop);
    } else if (idx === 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.008), brushedSteelMat);
      blade.position.y = -0.23;
      uGroup.add(blade);
    } else {
      const bowlTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        brushedSteelMat
      );
      bowlTip.position.y = -0.22;
      uGroup.add(bowlTip);
    }
    root.add(uGroup);
  });

  // ------------------------------------------------------------------
  // 3. CANOPY POSTS, WOVEN AWNING, OVERHEAD LAMPS & NEON SIGN
  // ------------------------------------------------------------------
  const postGeo = new THREE.CylinderGeometry(0.038, 0.038, 1.48, 10);
  [
    [-1.48, 2.08, -0.62],
    [1.48, 2.08, -0.62],
    [-1.48, 2.08, 0.62],
    [1.48, 2.08, 0.62]
  ].forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(postGeo, darkSteelMat);
    post.position.set(px, py, pz);
    post.castShadow = true;
    root.add(post);
  });

  const awningTex = createAwningTextures();
  awningTex.map.repeat.set(2.2, 1);
  awningTex.bumpMap.repeat.set(2.2, 1);
  const awningMat = new THREE.MeshStandardMaterial({
    map: awningTex.map,
    bumpMap: awningTex.bumpMap,
    bumpScale: 0.01,
    roughness: 0.85,
    side: THREE.DoubleSide
  });

  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 2.84, 0.14);

  const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.055, 2.18), awningMat);
  roofSlope.rotation.x = 0.18;
  roofSlope.castShadow = true;
  roofSlope.receiveShadow = true;
  awningGroup.add(roofSlope);

  const valanceFlaps = [];
  const flapCount = 12;
  const flapW = 3.46 / flapCount;
  const flapGeo = new THREE.BoxGeometry(flapW - 0.015, 0.18, 0.016);
  const flapOrangeMat = new THREE.MeshStandardMaterial({ color: 0xeb982d, roughness: 0.86, side: THREE.DoubleSide });
  const flapCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff3db, roughness: 0.86, side: THREE.DoubleSide });

  for (let i = 0; i < flapCount; i++) {
    const flapPivot = new THREE.Group();
    flapPivot.position.set(-1.73 + flapW * (i + 0.5), -0.19, 1.07);
    const flap = new THREE.Mesh(flapGeo, i % 2 === 0 ? flapOrangeMat : flapCreamMat);
    flap.position.y = -0.09;
    flapPivot.add(flap);
    awningGroup.add(flapPivot);
    valanceFlaps.push({ pivot: flapPivot, phase: i * 0.55 });
  }
  root.add(awningGroup);

  // Two industrial enamel hanging dome lights (1 shared warm deck light for speed)
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c22,
    roughness: 0.35,
    metalness: 0.65,
    side: THREE.DoubleSide
  });
  const domeBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });

  [-0.75, 0.72].forEach((lx) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, 2.66, 0.15);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 6), rubberMat);
    cord.position.y = 0.1;
    lampGroup.add(cord);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 14, 1, true), shadeMat);
    lampGroup.add(shade);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), domeBulbMat);
    bulb.position.y = -0.03;
    lampGroup.add(bulb);

    const halo = createGlowSprite(glowTex, 0xffc663, 0.42, 0.42, 0.5);
    halo.position.y = -0.04;
    lampGroup.add(halo);

    root.add(lampGroup);
  });

  // Single centralized warm overhead worktop PointLight (replaces 4 redundant lights)
  const deckLight = new THREE.PointLight(0xffcb78, 2.1, 5.2, 1.5);
  deckLight.position.set(0.1, 2.45, 0.25);
  root.add(deckLight);

  // Backlit Dream Fast Food Signboard with fast additive glow halo
  const neonTex = createNeonSignTexture();
  const signGroup = new THREE.Group();
  signGroup.position.set(0, 3.26, 0.34);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.58, 0.09), darkSteelMat);
  signBack.castShadow = true;
  signGroup.add(signBack);

  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.62, 0.06), goldTrimMat);
  signFrame.position.z = -0.01;
  signGroup.add(signFrame);

  const signFaceMat = new THREE.MeshStandardMaterial({
    map: neonTex,
    emissiveMap: neonTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.45,
    roughness: 0.22
  });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 0.52), signFaceMat);
  signFace.position.z = 0.048;
  signGroup.add(signFace);

  const signGlow = createGlowSprite(glowTex, 0xf6b65b, 2.9, 1.15, 0.34);
  signGlow.position.z = 0.08;
  signGroup.add(signGlow);

  [-0.8, 0.8].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), goldTrimMat);
    strut.position.set(sx, -0.38, -0.04);
    signGroup.add(strut);
  });
  root.add(signGroup);

  // Festoon string bulbs along eaves
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf80 });
  const bulbGeo = new THREE.SphereGeometry(0.028, 8, 8);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const bx = THREE.MathUtils.lerp(-1.5, 1.5, t);
    const sag = Math.sin(t * Math.PI) * 0.1;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, 2.57 - sag, 1.1);
    root.add(bulb);

    const bulbGlow = createGlowSprite(glowTex, 0xffc642, 0.24, 0.24, 0.48);
    bulbGlow.position.copy(bulb.position);
    root.add(bulbGlow);
  }

  // Hanging festive lanterns (clickable to swing!)
  const lanternConfigs = [
    { x: -1.44, y: 2.54, z: 1.07, symbol: '✦', color: '#f5a623', scale: 1.0, phase: 0.0 },
    { x: 1.44, y: 2.54, z: 1.07, symbol: '✦', color: '#ffb830', scale: 1.0, phase: 2.4 }
  ];
  const lanterns = [];

  lanternConfigs.forEach((cfg) => {
    const pivot = new THREE.Group();
    pivot.position.set(cfg.x, cfg.y, cfg.z);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), darkSteelMat);
    cord.position.y = -0.1;
    pivot.add(cord);

    const lTex = createLanternTexture(cfg.symbol, cfg.color);
    const lMat = new THREE.MeshStandardMaterial({
      map: lTex,
      emissiveMap: lTex,
      emissive: new THREE.Color('#ffaa2b'),
      emissiveIntensity: 1.55,
      roughness: 0.5
    });

    const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(0.145 * cfg.scale, 16, 14), lMat);
    lanternBody.scale.set(0.85, 1.32, 0.85);
    lanternBody.position.y = -0.34;
    pivot.add(lanternBody);

    const capGeo = new THREE.CylinderGeometry(0.08 * cfg.scale, 0.08 * cfg.scale, 0.035, 10);
    const topCap = new THREE.Mesh(capGeo, darkSteelMat);
    topCap.position.y = -0.16;
    pivot.add(topCap);

    const botCap = new THREE.Mesh(capGeo, darkSteelMat);
    botCap.position.y = -0.52;
    pivot.add(botCap);

    const lanternGlow = createGlowSprite(glowTex, 0xffaa33, 0.72, 0.85, 0.42);
    lanternGlow.position.y = -0.34;
    pivot.add(lanternGlow);

    tagInteractive(pivot, 'lanterns');
    root.add(pivot);
    lanterns.push({ pivot, material: lMat, phase: cfg.phase, burstSwing: 0 });
  });

  // ------------------------------------------------------------------
  // 4. STATION 1 (LEFT): HIGH-FLAME WOK & DANCING GAS JETS
  // ------------------------------------------------------------------
  const wokStation = new THREE.Group();
  wokStation.position.set(-0.94, 1.39, 0.12);

  const stoveBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.56), brushedSteelMat);
  stoveBase.position.y = 0.07;
  stoveBase.castShadow = true;
  wokStation.add(stoveBase);

  const grateRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 8, 20), darkSteelMat);
  grateRing.rotation.x = Math.PI / 2;
  grateRing.position.y = 0.155;
  wokStation.add(grateRing);

  const flameJets = [];
  const blueFlameMat = new THREE.MeshBasicMaterial({
    color: 0x2e9dff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending
  });
  const tipFlameMat = new THREE.MeshBasicMaterial({
    color: 0xff8c24,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending
  });
  const innerJetGeo = new THREE.ConeGeometry(0.018, 0.07, 6);
  const outerTipGeo = new THREE.ConeGeometry(0.012, 0.06, 6);

  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * Math.PI * 2;
    const jetPivot = new THREE.Group();
    jetPivot.position.set(Math.cos(a) * 0.14, 0.15, Math.sin(a) * 0.14);

    const innerJet = new THREE.Mesh(innerJetGeo, blueFlameMat);
    innerJet.position.y = 0.035;
    jetPivot.add(innerJet);

    const outerTip = new THREE.Mesh(outerTipGeo, tipFlameMat);
    outerTip.position.y = 0.06;
    jetPivot.add(outerTip);

    wokStation.add(jetPivot);
    flameJets.push({ pivot: jetPivot, phase: j * 0.75 });
  }

  const wokLight = new THREE.PointLight(0xff8c2b, 1.85, 3.0, 1.8);
  wokLight.position.set(0, 0.36, 0.05);
  wokStation.add(wokLight);

  const wokPivot = new THREE.Group();
  wokPivot.position.y = 0.19;

  const wokBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 22, 12, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.28,
      metalness: 0.88,
      side: THREE.DoubleSide
    })
  );
  wokBowl.position.y = 0.16;
  wokPivot.add(wokBowl);

  const wokHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8), darkSteelMat);
  wokHandle.rotation.z = Math.PI / 2.6;
  wokHandle.position.set(-0.35, 0.16, 0.08);
  wokPivot.add(wokHandle);

  const noodleMat = new THREE.MeshStandardMaterial({ color: 0xe6a135, roughness: 0.35 });
  const chowmeinCluster = createChowmeinCluster(0.19, 12, noodleMat, [0x2ea644, 0xe84a22, 0xffd24c]);
  chowmeinCluster.position.y = 0.04;
  wokPivot.add(chowmeinCluster);

  wokStation.add(wokPivot);
  tagInteractive(wokStation, 'wok');
  root.add(wokStation);

  // ------------------------------------------------------------------
  // 5. STATION 2 (CENTER-LEFT): CRISPY FRYER & GLASS SHOWCASE
  // ------------------------------------------------------------------
  const fryerStation = new THREE.Group();
  fryerStation.position.set(-0.16, 1.39, 0.2);

  const fryerTank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.42), brushedSteelMat);
  fryerTank.position.y = 0.07;
  fryerTank.castShadow = true;
  fryerStation.add(fryerTank);

  const oilMat = new THREE.MeshStandardMaterial({
    color: 0xe39414,
    emissive: 0x6b3a00,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.1
  });
  const oilSurface = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.36), oilMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.y = 0.142;
  fryerStation.add(oilSurface);

  const crispyMat = new THREE.MeshStandardMaterial({ color: 0xd9791a, roughness: 0.75 });
  const kurkureCoreGeo = new THREE.DodecahedronGeometry(0.038, 1);
  const flakeGeo = new THREE.TetrahedronGeometry(0.016);
  const kurkurePieces = [];

  for (let k = 0; k < 4; k++) {
    const kGroup = new THREE.Group();
    kGroup.position.set(-0.11 + k * 0.074, 0.158, -0.07);
    kGroup.add(new THREE.Mesh(kurkureCoreGeo, crispyMat));
    for (let c = 0; c < 4; c++) {
      const flake = new THREE.Mesh(flakeGeo, crispyMat);
      flake.position.set(((c % 3) - 1) * 0.022, 0.015, ((c % 2) - 0.5) * 0.022);
      flake.rotation.set(c, c * 1.4, 0);
      kGroup.add(flake);
    }
    fryerStation.add(kGroup);
    kurkurePieces.push({ mesh: kGroup, baseY: 0.158, phase: k * 1.1 });
  }

  const rollGeo = new THREE.CylinderGeometry(0.027, 0.027, 0.17, 10);
  for (let r = 0; r < 2; r++) {
    const roll = new THREE.Mesh(rollGeo, crispyMat);
    roll.rotation.z = Math.PI / 2;
    roll.rotation.y = r === 0 ? 0.12 : -0.1;
    roll.position.set(-0.04 + r * 0.06, 0.162, 0.08);
    fryerStation.add(roll);
  }
  tagInteractive(fryerStation, 'fryer');
  root.add(fryerStation);

  const glassGuard = new THREE.Group();
  glassGuard.position.set(-0.35, 1.62, 0.58);
  glassGuard.add(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.015), glassMat));
  const topGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.015, 0.24), glassMat);
  topGlass.position.set(0, 0.21, -0.11);
  glassGuard.add(topGlass);
  [-0.76, 0.76].forEach((gx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 6), brushedSteelMat);
    post.position.set(gx, 0, 0);
    glassGuard.add(post);
  });
  root.add(glassGuard);

  // ------------------------------------------------------------------
  // 6. STATION 3 (CENTER-RIGHT): STACKED MOMO STEAMER & PLEATED MOMOS
  // ------------------------------------------------------------------
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.42, 1.39, -0.06);

  const momoGeo = createPleatedMomoGeometry(0.044);
  const momoDoughMat = new THREE.MeshStandardMaterial({
    color: 0xfff2db,
    roughness: 0.46,
    metalness: 0.04
  });

  const potTierGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.135, 22);
  const potHandleGeo = new THREE.TorusGeometry(0.032, 0.008, 6, 10);

  [0.09, 0.23, 0.37].forEach((ty, idx) => {
    const tier = new THREE.Mesh(potTierGeo, brushedSteelMat);
    tier.position.y = ty;
    tier.castShadow = true;
    tier.receiveShadow = true;
    steamerGroup.add(tier);

    [-0.26, 0.26].forEach((hx) => {
      const handle = new THREE.Mesh(potHandleGeo, darkSteelMat);
      handle.position.set(hx, ty, 0);
      steamerGroup.add(handle);
    });

    if (idx === 2) {
      [
        [-0.08, 0.05],
        [0.08, 0.05],
        [0.0, -0.08],
        [0.0, 0.01]
      ].forEach(([mx, mz]) => {
        const momo = new THREE.Mesh(momoGeo, momoDoughMat);
        momo.position.set(mx, ty + 0.052, mz);
        steamerGroup.add(momo);
      });
    }
  });

  const steamerLid = new THREE.Group();
  steamerLid.position.set(0.05, 0.455, -0.04);
  steamerLid.rotation.z = -0.14;

  const lidDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.035, 22), brushedSteelMat);
  lidDisk.castShadow = true;
  steamerLid.add(lidDisk);

  const lidKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.04, 10), darkSteelMat);
  lidKnob.position.y = 0.035;
  steamerLid.add(lidKnob);

  steamerGroup.add(steamerLid);
  tagInteractive(steamerGroup, 'steamer');
  root.add(steamerGroup);

  // ------------------------------------------------------------------
  // 7. STATION 4 (RIGHT): HOT SOUP KETTLE & PLATED COUNTER DISHES
  // ------------------------------------------------------------------
  const soupGroup = new THREE.Group();
  soupGroup.position.set(1.06, 1.39, -0.06);

  const soupPot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.32, 22), copperGoldMat);
  soupPot.position.y = 0.16;
  soupPot.castShadow = true;
  soupPot.receiveShadow = true;
  soupGroup.add(soupPot);

  const soupMat = new THREE.MeshStandardMaterial({
    color: 0xd45b18,
    emissive: 0x611c03,
    emissiveIntensity: 0.45,
    roughness: 0.12
  });
  const soupSurface = new THREE.Mesh(new THREE.CircleGeometry(0.225, 20), soupMat);
  soupSurface.rotation.x = -Math.PI / 2;
  soupSurface.position.y = 0.305;
  soupGroup.add(soupSurface);

  const bitGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.005, 6);
  const greenBitMat = new THREE.MeshStandardMaterial({ color: 0x3da846, roughness: 0.4 });
  const cornBitMat = new THREE.MeshStandardMaterial({ color: 0xffd24c, roughness: 0.4 });
  for (let g = 0; g < 8; g++) {
    const a = (g / 8) * Math.PI * 2;
    const bit = new THREE.Mesh(bitGeo, g % 2 === 0 ? greenBitMat : cornBitMat);
    bit.position.set(Math.cos(a) * 0.11, 0.308, Math.sin(a) * 0.11);
    soupGroup.add(bit);
  }

  const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 6), brushedSteelMat);
  ladle.position.set(0.1, 0.4, 0.07);
  ladle.rotation.z = -0.45;
  ladle.rotation.x = 0.3;
  soupGroup.add(ladle);
  tagInteractive(soupGroup, 'soup');
  root.add(soupGroup);

  // Plated Pleated Momos + Glossy Red Chili Chutney on front serving ledge
  const momoPlate = new THREE.Group();
  momoPlate.position.set(0.08, 1.275, 0.83);

  const ceramicBlackMat = new THREE.MeshStandardMaterial({
    color: 0x141720,
    roughness: 0.18,
    metalness: 0.1
  });
  const plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.12, 0.024, 18), ceramicBlackMat);
  momoPlate.add(plateMesh);

  const chutneyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.032, 14), ceramicBlackMat);
  chutneyCup.position.y = 0.025;
  momoPlate.add(chutneyCup);

  const redChutney = new THREE.Mesh(
    new THREE.CircleGeometry(0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0xc91a10, roughness: 0.12 })
  );
  redChutney.rotation.x = -Math.PI / 2;
  redChutney.position.y = 0.042;
  momoPlate.add(redChutney);

  for (let m = 0; m < 5; m++) {
    const a = (m / 5) * Math.PI * 2;
    const pm = new THREE.Mesh(momoGeo, momoDoughMat);
    pm.scale.setScalar(0.84);
    pm.position.set(Math.cos(a) * 0.098, 0.035, Math.sin(a) * 0.098);
    momoPlate.add(pm);
  }
  tagInteractive(momoPlate, 'steamer');
  root.add(momoPlate);

  // Plated Chowmein Bowl
  const chowmeinPlate = new THREE.Group();
  chowmeinPlate.position.set(0.86, 1.275, 0.83);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.088, 0.085, 18), ceramicBlackMat);
  bowl.position.y = 0.04;
  chowmeinPlate.add(bowl);

  const plateNoodles = createChowmeinCluster(0.11, 8, noodleMat, [0x2ea644, 0xe84a22, 0xffd24c]);
  plateNoodles.position.y = 0.055;
  chowmeinPlate.add(plateNoodles);
  tagInteractive(chowmeinPlate, 'wok');
  root.add(chowmeinPlate);

  // Squeeze bottles on left ledge
  const bottleGeo = new THREE.CylinderGeometry(0.028, 0.03, 0.15, 10);
  const nozzleGeo = new THREE.ConeGeometry(0.012, 0.045, 8);
  [0xd9291b, 0xffc83b, 0x22993c].forEach((col, i) => {
    const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 });
    const bottle = new THREE.Mesh(bottleGeo, bMat);
    bottle.position.set(-0.82 + i * 0.075, 1.345, 0.83);
    root.add(bottle);

    const nozzle = new THREE.Mesh(nozzleGeo, bMat);
    nozzle.position.set(-0.82 + i * 0.075, 1.44, 0.83);
    root.add(nozzle);
  });

  // ------------------------------------------------------------------
  // 8. STANDING MENU BOARD & STREET STOOLS
  // ------------------------------------------------------------------
  const menuBoardGroup = new THREE.Group();
  menuBoardGroup.position.set(-2.22, 0, 0.56);
  menuBoardGroup.rotation.y = 0.42;

  const boardTex = createMenuBoardTexture();
  const boardFaceMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 });

  const frontLeg = new THREE.Group();
  frontLeg.position.set(0, 0.56, 0.14);
  frontLeg.rotation.x = -0.18;
  const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.12, 0.045), darkSteelMat);
  frontFrame.castShadow = true;
  frontLeg.add(frontFrame);
  const frontSlate = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.96), boardFaceMat);
  frontSlate.position.z = 0.025;
  frontLeg.add(frontSlate);
  menuBoardGroup.add(frontLeg);

  const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.12, 0.045), darkSteelMat);
  backLeg.position.set(0, 0.56, -0.14);
  backLeg.rotation.x = 0.18;
  backLeg.castShadow = true;
  menuBoardGroup.add(backLeg);
  tagInteractive(menuBoardGroup, 'menuBoard');
  root.add(menuBoardGroup);

  const stoolSeatGeo = new THREE.CylinderGeometry(0.2, 0.19, 0.055, 16);
  const stoolRingGeo = new THREE.TorusGeometry(0.14, 0.011, 6, 18);
  const stoolLegGeo = new THREE.CylinderGeometry(0.017, 0.013, 0.7, 8);
  [
    [0.24, 1.34],
    [1.04, 1.28]
  ].forEach(([sx, sz]) => {
    const stool = new THREE.Group();
    stool.position.set(sx, 0, sz);

    const seat = new THREE.Mesh(stoolSeatGeo, goldTrimMat);
    seat.position.y = 0.68;
    seat.castShadow = true;
    stool.add(seat);

    const footRing = new THREE.Mesh(stoolRingGeo, brushedSteelMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.y = 0.24;
    stool.add(footRing);

    for (let l = 0; l < 4; l++) {
      const angle = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(stoolLegGeo, darkSteelMat);
      leg.position.set(Math.cos(angle) * 0.12, 0.34, Math.sin(angle) * 0.12);
      leg.rotation.z = Math.cos(angle) * 0.12;
      leg.rotation.x = -Math.sin(angle) * 0.12;
      stool.add(leg);
    }
    root.add(stool);
  });

  // ------------------------------------------------------------------
  // INTERACTION BURST STATE (CLICKING STATIONS PLAYS SATISFYING MOTION)
  // ------------------------------------------------------------------
  const bursts = {
    wok: 0,
    fryer: 0,
    steamer: 0,
    soup: 0,
    lanterns: 0
  };
  let hoveredStation = null;

  function triggerStationAction(stationId) {
    if (stationId in bursts) {
      bursts[stationId] = 1.0;
    }
    if (stationId === 'lanterns') {
      lanterns.forEach((l) => {
        l.burstSwing = 1.0;
      });
    }
  }

  function setHoveredStation(stationId) {
    hoveredStation = stationId;
  }

  // ------------------------------------------------------------------
  // ANIMATION LOOP (LIGHTWEIGHT & SMOOTH)
  // ------------------------------------------------------------------
  function update(dt, elapsed, sizzleBoost = 1.0) {
    // Decay interactive bursts smoothly
    for (const key of Object.keys(bursts)) {
      if (bursts[key] > 0) {
        bursts[key] = Math.max(0, bursts[key] - dt * 1.35);
      }
    }

    lanterns.forEach((l) => {
      if (l.burstSwing > 0) l.burstSwing = Math.max(0, l.burstSwing - dt * 0.9);
      const amp = 0.06 + l.burstSwing * 0.22;
      const speed = 1.35 + l.burstSwing * 2.5;
      l.pivot.rotation.z = Math.sin(elapsed * speed + l.phase) * amp;
      l.pivot.rotation.x = Math.cos(elapsed * 1.05 + l.phase) * 0.03;
      const hoverGlow = hoveredStation === 'lanterns' ? 0.35 : 0;
      l.material.emissiveIntensity = 1.5 + Math.sin(elapsed * 3.1 + l.phase) * 0.15 + hoverGlow;
    });

    valanceFlaps.forEach((f) => {
      f.pivot.rotation.x = 0.06 + Math.sin(elapsed * 2.1 + f.phase) * 0.065;
    });

    // Dancing gas burner flames & wok toss (amped on click!)
    const wokBoost = sizzleBoost + bursts.wok * 1.4;
    const fireWave = 0.85 + Math.sin(elapsed * 6.5) * 0.15;
    wokLight.intensity = (1.7 + fireWave * 0.8) * wokBoost + (hoveredStation === 'wok' ? 0.5 : 0);
    flameJets.forEach((fj) => {
      const flick = 0.78 + Math.sin(elapsed * 20 * sizzleBoost + fj.phase) * 0.32;
      fj.pivot.scale.set(1, flick * wokBoost, 1);
    });

    const tossCycle = Math.sin(elapsed * (3.2 + bursts.wok * 6.0) * sizzleBoost);
    wokPivot.position.y = 0.19 + Math.max(0, tossCycle) * (0.025 + bursts.wok * 0.06) * sizzleBoost;
    wokPivot.rotation.x = tossCycle * (0.08 + bursts.wok * 0.22) * sizzleBoost;

    // Fryer kurkure sizzle
    const fryBoost = sizzleBoost + bursts.fryer * 1.6;
    kurkurePieces.forEach((kp) => {
      kp.mesh.position.y = kp.baseY + Math.abs(Math.sin(elapsed * 12 * fryBoost + kp.phase)) * 0.005 * fryBoost;
    });

    // Momo steamer lid lift on click or steam rattle
    steamerLid.position.y =
      0.455 +
      Math.abs(Math.sin(elapsed * 8.5 * sizzleBoost)) * 0.008 * sizzleBoost +
      bursts.steamer * 0.065;
    steamerLid.rotation.z = -0.14 - bursts.steamer * 0.16;

    // Hot soup simmering
    soupMat.emissiveIntensity = 0.42 + Math.sin(elapsed * 4.4) * 0.12 + bursts.soup * 0.4;
    soupSurface.position.y = 0.305 + Math.sin(elapsed * 3.5) * 0.0025 + bursts.soup * 0.008;
    ladle.rotation.z = -0.45 + Math.sin(elapsed * 8) * bursts.soup * 0.18;

    // Subtle neon sign hum
    signFaceMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 2.4) * 0.08;
  }

  return {
    root,
    update,
    triggerStationAction,
    setHoveredStation
  };
}
