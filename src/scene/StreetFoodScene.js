import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildStreetFoodCart } from './cartBuilder.js';
import { buildStreetEnvironmentAndEffects } from './effects.js';

const CAMERA_PRESETS = {
  hero: {
    pos: new THREE.Vector3(3.15, 2.42, 5.85),
    target: new THREE.Vector3(-0.75, 1.58, 0.15)
  },
  menu: {
    pos: new THREE.Vector3(1.65, 2.15, 4.15),
    target: new THREE.Vector3(-0.6, 1.48, 0.25)
  },
  craft: {
    pos: new THREE.Vector3(-2.6, 1.95, 3.8),
    target: new THREE.Vector3(0.45, 1.45, 0.1)
  },
  faq: {
    pos: new THREE.Vector3(2.5, 2.35, 4.9),
    target: new THREE.Vector3(-0.7, 1.52, 0.15)
  },
  schedule: {
    pos: new THREE.Vector3(3.05, 2.4, 5.4),
    target: new THREE.Vector3(-0.85, 1.4, 0.2)
  },
  wok: {
    pos: new THREE.Vector3(-1.4, 2.15, 1.95),
    target: new THREE.Vector3(-0.94, 1.56, 0.12)
  },
  fryer: {
    pos: new THREE.Vector3(-0.35, 2.04, 1.88),
    target: new THREE.Vector3(-0.16, 1.48, 0.2)
  },
  steamer: {
    pos: new THREE.Vector3(0.75, 2.2, 1.78),
    target: new THREE.Vector3(0.42, 1.68, -0.06)
  },
  soup: {
    pos: new THREE.Vector3(1.88, 2.12, 1.82),
    target: new THREE.Vector3(1.06, 1.54, -0.04)
  }
};

const LIGHTING_MOODS = [
  {
    name: 'Tangerine Dusk',
    bg: 0x1a130f,
    fogDensity: 0.04,
    hemiSky: 0xf6b65b,
    hemiGround: 0x191512,
    hemiIntensity: 0.78,
    keyColor: 0xffd185,
    keyIntensity: 2.35,
    rimColor: 0x2ec4a6,
    rimIntensity: 1.7
  },
  {
    name: 'Teal Midnight',
    bg: 0x0d151a,
    fogDensity: 0.045,
    hemiSky: 0x2ec4a6,
    hemiGround: 0x121216,
    hemiIntensity: 0.75,
    keyColor: 0xffbe63,
    keyIntensity: 2.15,
    rimColor: 0x3bf0d4,
    rimIntensity: 2.1
  },
  {
    name: 'Golden Tawa',
    bg: 0x140f0b,
    fogDensity: 0.038,
    hemiSky: 0xd9893a,
    hemiGround: 0x1e1610,
    hemiIntensity: 0.8,
    keyColor: 0xffab4c,
    keyIntensity: 2.55,
    rimColor: 0xf6b65b,
    rimIntensity: 1.45
  }
];

/**
 * Generates a procedural Night Market HDR environment map using PMREMGenerator
 * so stainless steel, glass, copper, and wet street puddles show realistic reflections.
 */
function buildNightMarketEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x061233);

  // Soft cobalt sky dome gradient
  const skyLight = new THREE.HemisphereLight(0x2856b8, 0x080f24, 1.4);
  envScene.add(skyLight);

  // Warm overhead streetlight reflection panels
  const warmPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 2.5, 1.2) });
  [
    [4, 6, 4],
    [-4, 5, 5],
    [0, 6.5, -2]
  ].forEach(([px, py, pz]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4), warmPanelMat);
    panel.position.set(px, py, pz);
    panel.lookAt(0, 1.5, 0);
    envScene.add(panel);
  });

  // Cool cyan neon street reflections on sides
  const cyanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.4, 3.6) });
  const cyanStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.0), cyanMat);
  cyanStrip.position.set(-6, 2.5, -3);
  cyanStrip.lookAt(0, 1.5, 0);
  envScene.add(cyanStrip);

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return renderTarget;
}

export class StreetFoodScene {
  constructor(canvas, hotspots = [], onHotspotClick = null) {
    this.canvas = canvas;
    this.hotspots = hotspots;
    this.onHotspotClick = onHotspotClick;
    this.hotspotElements = new Map();

    this.freeOrbit = false;
    this.sizzleBoost = 1.0;
    this.targetSizzleBoost = 1.0;
    this.moodIndex = 0;

    this.activePreset = 'hero';
    this.desiredPos = CAMERA_PRESETS.hero.pos.clone();
    this.desiredTarget = CAMERA_PRESETS.hero.target.clone();
    this.currentLookAt = CAMERA_PRESETS.hero.target.clone();
    this.mouseNDC = new THREE.Vector2(0, 0);

    this.clock = new THREE.Clock();
    this.rafId = null;

    this._initRendererAndScene();
    this._initEnvironmentAndPostprocessing();
    this._initLighting();
    this._initObjects();
    this._initControls();
    this._initHotspots();
    this._bindEvents();
    this.applyMood(0);
    this._animate();
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05102b);
    this.scene.fog = new THREE.FogExp2(0x05102b, 0.042);

    this.camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    this.camera.position.copy(CAMERA_PRESETS.hero.pos);
    this.camera.lookAt(CAMERA_PRESETS.hero.target);
  }

  _initEnvironmentAndPostprocessing() {
    this.envTarget = buildNightMarketEnvironment(this.renderer);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.85;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const renderTarget = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 4
    });

    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.composer.setSize(w, h);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.34, // subtle photographic bloom strength
      0.45, // radius
      0.96  // threshold so only lights, neon, and bright specular highlights glow
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  _initLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x2c59c4, 0x101830, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd27a, 2.15);
    this.keyLight.position.set(4.5, 7.2, 4.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 20;
    this.keyLight.shadow.camera.left = -4.8;
    this.keyLight.shadow.camera.right = 4.8;
    this.keyLight.shadow.camera.top = 4.8;
    this.keyLight.shadow.camera.bottom = -3;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38c8ff, 1.7);
    this.rimLight.position.set(-4.8, 4.0, -4.6);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.PointLight(0xffcb80, 1.2, 6.5, 1.5);
    this.fillLight.position.set(0.2, 2.25, 1.9);
    this.scene.add(this.fillLight);
  }

  _initObjects() {
    this.cart = buildStreetFoodCart();
    this.scene.add(this.cart.root);

    this.envEffects = buildStreetEnvironmentAndEffects();
    this.scene.add(this.envEffects.group);
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 9.5;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minPolarAngle = 0.25;
    this.controls.target.copy(CAMERA_PRESETS.hero.target);
    this.controls.enabled = false;
  }

  _initHotspots() {
    const layer = document.getElementById('hotspots-layer');
    if (!layer) return;

    this.hotspots.forEach((spot) => {
      const btn = document.createElement('button');
      btn.className = 'hotspot-pin';
      btn.type = 'button';
      btn.innerHTML = `
        <span class="hotspot-pulse"></span>
        <span class="hotspot-label">
          <strong>${spot.title}</strong>
          <small>${spot.subtitle}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.focusStation(spot.station);
        if (this.onHotspotClick) this.onHotspotClick(spot);
      });
      layer.appendChild(btn);
      this.hotspotElements.set(spot.id, {
        el: btn,
        worldPos: new THREE.Vector3(...spot.position)
      });
    });
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h);
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
      this.bloomPass.setSize(w, h);
      this._updatePresetOffsets();
    };

    this._onMouseMove = (e) => {
      this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });
    this._updatePresetOffsets();
  }

  _updatePresetOffsets() {
    const isNarrow = window.innerWidth < 960;
    const preset = CAMERA_PRESETS[this.activePreset] || CAMERA_PRESETS.hero;
    this.desiredPos.copy(preset.pos);
    this.desiredTarget.copy(preset.target);

    if (isNarrow && ['hero', 'menu', 'craft', 'faq', 'schedule'].includes(this.activePreset)) {
      this.desiredTarget.x = 0;
      this.desiredPos.x *= 0.65;
      this.desiredPos.z += 1.2;
    }
  }

  setCameraPreset(name) {
    if (!CAMERA_PRESETS[name]) return;
    this.activePreset = name;
    this._updatePresetOffsets();
  }

  focusStation(stationName) {
    this.setFreeOrbit(false);
    this.setCameraPreset(stationName);
  }

  setFreeOrbit(enabled) {
    this.freeOrbit = enabled;
    this.controls.enabled = enabled;
    this.canvas.classList.toggle('orbit-active', enabled);
    if (enabled) {
      this.controls.target.set(0, 1.65, 0.15);
      if (this.camera.position.length() < 4.5) {
        this.camera.position.set(2.8, 2.35, 5.4);
      }
    }
  }

  toggleSizzleBoost() {
    this.targetSizzleBoost = this.targetSizzleBoost > 1.2 ? 1.0 : 1.85;
    return this.targetSizzleBoost > 1.2;
  }

  cycleMood() {
    this.moodIndex = (this.moodIndex + 1) % LIGHTING_MOODS.length;
    this.applyMood(this.moodIndex);
    return LIGHTING_MOODS[this.moodIndex].name;
  }

  applyMood(index) {
    const m = LIGHTING_MOODS[index];
    this.scene.background.setHex(m.bg);
    this.scene.fog.color.setHex(m.bg);
    this.scene.fog.density = m.fogDensity;
    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = m.hemiIntensity;
    this.keyLight.color.setHex(m.keyColor);
    this.keyLight.intensity = m.keyIntensity;
    this.rimLight.color.setHex(m.rimColor);
    this.rimLight.intensity = m.rimIntensity;
  }

  _updateHotspots() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const temp = new THREE.Vector3();

    const occluders = [];
    if (!this.freeOrbit) {
      document
        .querySelectorAll('.hero-card, .trust-strip, .menu-panel, .craft-layout, .faq-panel, .schedule-panel')
        .forEach((node) => {
          const r = node.getBoundingClientRect();
          if (r.bottom > 0 && r.top < h && r.right > 0 && r.left < w) {
            occluders.push(r);
          }
        });
    }

    this.hotspotElements.forEach(({ el, worldPos }) => {
      temp.copy(worldPos).project(this.camera);
      const visible = temp.z > -1 && temp.z < 1;
      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const x = (temp.x * 0.5 + 0.5) * w;
      const y = (-temp.y * 0.5 + 0.5) * h;

      const isOccluded =
        y < 84 ||
        occluders.some(
          (r) => x >= r.left - 195 && x <= r.right + 16 && y >= r.top - 24 && y <= r.bottom + 16
        );

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = isOccluded ? '0' : '1';
      el.style.pointerEvents = isOccluded ? 'none' : 'auto';
    });
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.sizzleBoost = THREE.MathUtils.lerp(this.sizzleBoost, this.targetSizzleBoost, 1 - Math.exp(-4 * dt));

    this.cart.update(elapsed, this.sizzleBoost);
    this.envEffects.update(dt, elapsed, this.sizzleBoost);

    if (this.freeOrbit) {
      this.controls.update();
    } else {
      const damp = 1 - Math.exp(-3.4 * dt);
      const parallaxX = this.mouseNDC.x * 0.22;
      const parallaxY = this.mouseNDC.y * 0.12;

      const targetCamPos = new THREE.Vector3(
        this.desiredPos.x + parallaxX,
        this.desiredPos.y + parallaxY,
        this.desiredPos.z
      );

      this.camera.position.lerp(targetCamPos, damp);
      this.currentLookAt.lerp(this.desiredTarget, damp);
      this.camera.lookAt(this.currentLookAt);
    }

    this._updateHotspots();
    this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('mousemove', this._onMouseMove);
    this.controls.dispose();
    this.composer.dispose();
    if (this.envTarget) this.envTarget.dispose();
    this.renderer.dispose();
  }
}
