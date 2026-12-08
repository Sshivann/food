import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
  },
  menuBoard: {
    pos: new THREE.Vector3(-1.55, 1.45, 2.25),
    target: new THREE.Vector3(-2.22, 0.65, 0.56)
  },
  lanterns: {
    pos: new THREE.Vector3(0.5, 2.75, 3.3),
    target: new THREE.Vector3(0, 2.35, 1.0)
  }
};

const LIGHTING_MOODS = [
  {
    name: 'Tangerine Dusk',
    bg: 0x1a130f,
    fogDensity: 0.038,
    hemiSky: 0xf6b65b,
    hemiGround: 0x191512,
    hemiIntensity: 0.85,
    keyColor: 0xffd185,
    keyIntensity: 2.3,
    rimColor: 0x2ec4a6,
    rimIntensity: 1.65
  },
  {
    name: 'Teal Midnight',
    bg: 0x0d151a,
    fogDensity: 0.042,
    hemiSky: 0x2ec4a6,
    hemiGround: 0x121216,
    hemiIntensity: 0.8,
    keyColor: 0xffbe63,
    keyIntensity: 2.1,
    rimColor: 0x3bf0d4,
    rimIntensity: 2.0
  },
  {
    name: 'Golden Tawa',
    bg: 0x140f0b,
    fogDensity: 0.035,
    hemiSky: 0xd9893a,
    hemiGround: 0x1e1610,
    hemiIntensity: 0.85,
    keyColor: 0xffab4c,
    keyIntensity: 2.5,
    rimColor: 0xf6b65b,
    rimIntensity: 1.45
  }
];

function buildNightMarketEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x16110e);
  envScene.add(new THREE.HemisphereLight(0xf6b65b, 0x0b0e18, 1.35));

  const warmPanelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.2, 1.1) });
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

  const tealMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.1, 1.8) });
  const tealStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.0), tealMat);
  tealStrip.position.set(-6, 2.5, -3);
  tealStrip.lookAt(0, 1.5, 0);
  envScene.add(tealStrip);

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return renderTarget;
}

export class StreetFoodScene {
  constructor(canvas, hotspots = [], onStationSelect = null, onHoverChange = null) {
    this.canvas = canvas;
    this.hotspots = hotspots;
    this.onStationSelect = onStationSelect;
    this.onHoverChange = onHoverChange;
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

    // Direct canvas drag offset in guided mode (never hijacks wheel scroll!)
    this.isPointerDown = false;
    this.pointerMoved = false;
    this.downClient = { x: 0, y: 0 };
    this.dragOffset = { yaw: 0, pitch: 0 };
    this.targetDragOffset = { yaw: 0, pitch: 0 };

    // Raycasting & cached occluder rects (zero per-frame DOM reflow!)
    this.raycaster = new THREE.Raycaster();
    this.lastRaycastTime = 0;
    this.hoveredStation = null;
    this.cachedOccluders = [];
    this.occludersDirty = true;

    this.clock = new THREE.Clock();
    this.rafId = null;

    this._initRendererAndScene();
    this._initEnvironment();
    this._initLighting();
    this._initObjects();
    this._initControls();
    this._initHotspots();
    this._bindEvents();
    this.applyMood(0);
    this._bakeStaticShadows();
    this._refreshOccluders();
    this._animate();
  }

  _getPixelRatioCap() {
    const cap = window.innerWidth < 768 ? 1.25 : 1.5;
    return Math.min(window.devicePixelRatio || 1, cap);
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(this._getPixelRatioCap());
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a130f);
    this.scene.fog = new THREE.FogExp2(0x1a130f, 0.038);

    const isNarrow = window.innerWidth < 960;
    this.camera = new THREE.PerspectiveCamera(
      isNarrow ? 50 : 42,
      window.innerWidth / window.innerHeight,
      0.1,
      55
    );
    this.camera.position.copy(CAMERA_PRESETS.hero.pos);
    this.camera.lookAt(CAMERA_PRESETS.hero.target);
  }

  _initEnvironment() {
    this.envTarget = buildNightMarketEnvironment(this.renderer);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.8;
  }

  _initLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xf6b65b, 0x191512, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd185, 2.3);
    this.keyLight.position.set(4.5, 7.2, 4.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 18;
    this.keyLight.shadow.camera.left = -4.5;
    this.keyLight.shadow.camera.right = 4.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -2.8;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x2ec4a6, 1.65);
    this.rimLight.position.set(-4.8, 4.0, -4.6);
    this.scene.add(this.rimLight);
  }

  _initObjects() {
    this.cart = buildStreetFoodCart();
    this.scene.add(this.cart.root);

    this.envEffects = buildStreetEnvironmentAndEffects();
    this.scene.add(this.envEffects.group);
  }

  _bakeStaticShadows() {
    this.renderer.shadowMap.needsUpdate = true;
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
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
        this.cart.triggerStationAction(spot.station);
        if (this.onStationSelect) this.onStationSelect(spot.station, spot);
      });
      layer.appendChild(btn);
      this.hotspotElements.set(spot.id, {
        el: btn,
        worldPos: new THREE.Vector3(...spot.position),
        width: btn.offsetWidth || 168,
        lastX: -999,
        lastY: -999,
        lastVisible: false
      });
    });
  }

  _refreshOccluders() {
    this.occludersDirty = false;
    const h = window.innerHeight;
    const w = window.innerWidth;
    const rects = [];
    document
      .querySelectorAll('.hero-card, .trust-strip, .menu-panel, .craft-layout, .faq-panel, .schedule-panel, .station-card.open')
      .forEach((node) => {
        const r = node.getBoundingClientRect();
        if (r.bottom > 0 && r.top < h && r.right > 0 && r.left < w) {
          rects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        }
      });
    this.cachedOccluders = rects;
    this.hotspotElements.forEach((item) => {
      item.width = item.el.offsetWidth || 168;
    });
  }

  _bindEvents() {
    this._onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.fov = w < 960 ? 50 : 42;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(this._getPixelRatioCap());
      this.renderer.setSize(w, h);
      this._updatePresetOffsets();
      this.occludersDirty = true;
    };

    this._onScroll = () => {
      this.occludersDirty = true;
    };

    this._onPointerDown = (e) => {
      if (this.freeOrbit) return;
      this.isPointerDown = true;
      this.pointerMoved = false;
      this.downClient.x = e.clientX;
      this.downClient.y = e.clientY;
    };

    this._onPointerMove = (e) => {
      const isTouch = e.pointerType === 'touch';
      this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

      if (this.isPointerDown && !this.freeOrbit) {
        const dx = e.clientX - this.downClient.x;
        const dy = e.clientY - this.downClient.y;
        if (Math.hypot(dx, dy) > 5) {
          this.pointerMoved = true;
        }
        // On touch devices, only rotate horizontally if swipe isn't predominantly vertical scrolling
        if (!isTouch || Math.abs(dx) >= Math.abs(dy)) {
          this.targetDragOffset.yaw = THREE.MathUtils.clamp(
            this.targetDragOffset.yaw - dx * 0.006,
            -1.4,
            1.4
          );
          if (!isTouch) {
            this.targetDragOffset.pitch = THREE.MathUtils.clamp(
              this.targetDragOffset.pitch + dy * 0.004,
              -0.35,
              0.45
            );
          }
        }
        this.downClient.x = e.clientX;
        this.downClient.y = e.clientY;
        return;
      }

      if (isTouch) return;

      // Throttled raycast hover check (max ~20 times/sec on fine pointers)
      const now = performance.now();
      if (now - this.lastRaycastTime > 50) {
        this.lastRaycastTime = now;
        this._checkHover(e.clientX, e.clientY);
      }
    };

    this._onPointerUp = (e) => {
      const wasClick = this.isPointerDown && !this.pointerMoved;
      this.isPointerDown = false;
      if (wasClick) {
        this._handleCanvasClick(e.clientX, e.clientY);
      }
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('scroll', this._onScroll, { passive: true });
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp);
    this._updatePresetOffsets();
  }

  _raycastStation() {
    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.cart.root, true);
    for (let i = 0; i < hits.length; i++) {
      const sid = hits[i].object.userData?.stationId;
      if (sid) return sid;
    }
    return null;
  }

  _checkHover(clientX, clientY) {
    const sid = this._raycastStation();
    if (sid !== this.hoveredStation) {
      this.hoveredStation = sid;
      this.cart.setHoveredStation(sid);
      this.canvas.style.cursor = sid ? 'pointer' : this.freeOrbit ? 'grab' : 'grab';
    }
    if (this.onHoverChange) {
      this.onHoverChange(sid, clientX, clientY);
    }
  }

  _handleCanvasClick(clientX, clientY) {
    this.mouseNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.mouseNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    const sid = this._raycastStation();
    if (!sid) return;

    this.cart.triggerStationAction(sid);
    if (!this.freeOrbit && CAMERA_PRESETS[sid]) {
      this.focusStation(sid);
    }
    if (this.onStationSelect) {
      this.onStationSelect(sid, null);
    }
  }

  _updatePresetOffsets() {
    const isNarrow = window.innerWidth < 960;
    const preset = CAMERA_PRESETS[this.activePreset] || CAMERA_PRESETS.hero;
    this.desiredPos.copy(preset.pos);
    this.desiredTarget.copy(preset.target);

    if (isNarrow) {
      if (this.activePreset === 'hero') {
        // Frame whole cart comfortably in upper third of portrait viewport above hero card
        this.desiredPos.set(1.25, 2.55, 7.35);
        this.desiredTarget.set(0.08, 0.38, 0.15);
      } else if (['menu', 'craft', 'faq', 'schedule'].includes(this.activePreset)) {
        this.desiredTarget.x = 0;
        this.desiredPos.x *= 0.55;
        this.desiredPos.z += 2.0;
      } else {
        // Close-up stations on narrow portrait screens pull back slightly so full station fits
        this.desiredPos.z += 0.65;
      }
    }
  }

  setCameraPreset(name) {
    if (!CAMERA_PRESETS[name]) return;
    this.activePreset = name;
    this.targetDragOffset.yaw = 0;
    this.targetDragOffset.pitch = 0;
    this._updatePresetOffsets();
  }

  focusStation(stationName) {
    this.setFreeOrbit(false);
    this.setCameraPreset(stationName);
  }

  resetCameraView() {
    this.setFreeOrbit(false);
    this.setCameraPreset('hero');
  }

  markOccludersDirty() {
    this.occludersDirty = true;
  }

  setFreeOrbit(enabled) {
    this.freeOrbit = enabled;
    this.controls.enabled = enabled;
    this.canvas.classList.toggle('orbit-active', enabled);
    if (enabled) {
      const isNarrow = window.innerWidth < 960;
      this.controls.target.set(0, isNarrow ? 1.45 : 1.65, 0.15);
      if (isNarrow) {
        this.camera.position.set(2.2, 2.4, 7.1);
      } else if (this.camera.position.length() < 4.5) {
        this.camera.position.set(2.8, 2.35, 5.4);
      }
    }
    this.occludersDirty = true;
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
    if (this.occludersDirty) {
      this._refreshOccluders();
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const temp = new THREE.Vector3();
    const occluders = this.freeOrbit ? [] : this.cachedOccluders;

    this.hotspotElements.forEach((item) => {
      temp.copy(item.worldPos).project(this.camera);
      const inFrustum = temp.z > -1 && temp.z < 1;
      if (!inFrustum) {
        if (item.lastVisible) {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
          item.lastVisible = false;
        }
        return;
      }

      const x = Math.round((temp.x * 0.5 + 0.5) * w);
      const y = Math.round((-temp.y * 0.5 + 0.5) * h);
      const maxPinX = Math.max(10, w - (item.width || 168) - 10);
      const pinX = w < 960 ? Math.max(10, Math.min(x, maxPinX)) : Math.min(x, maxPinX);

      const leftMargin = w < 960 ? 125 : 195;
      const isOccluded =
        y < 84 ||
        occluders.some(
          (r) => pinX >= r.left - leftMargin && pinX <= r.right + 16 && y >= r.top - 24 && y <= r.bottom + 16
        );

      const visible = !isOccluded;
      if (visible !== item.lastVisible) {
        item.el.style.opacity = visible ? '1' : '0';
        item.el.style.pointerEvents = visible ? 'auto' : 'none';
        item.lastVisible = visible;
      }
      if (visible && (Math.abs(pinX - item.lastX) >= 1 || Math.abs(y - item.lastY) >= 1)) {
        item.el.style.transform = `translate3d(${pinX}px, ${y}px, 0)`;
        item.lastX = pinX;
        item.lastY = y;
      }
    });
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.sizzleBoost = THREE.MathUtils.lerp(this.sizzleBoost, this.targetSizzleBoost, 1 - Math.exp(-4 * dt));

    this.cart.update(dt, elapsed, this.sizzleBoost);
    this.envEffects.update(dt, elapsed, this.sizzleBoost);

    if (this.freeOrbit) {
      this.controls.update();
    } else {
      const damp = 1 - Math.exp(-4.5 * dt);
      this.dragOffset.yaw = THREE.MathUtils.lerp(this.dragOffset.yaw, this.targetDragOffset.yaw, damp);
      this.dragOffset.pitch = THREE.MathUtils.lerp(this.dragOffset.pitch, this.targetDragOffset.pitch, damp);

      // Rotate preset offset around target by drag yaw/pitch + gentle mouse parallax
      const offsetVec = new THREE.Vector3().subVectors(this.desiredPos, this.desiredTarget);
      const spherical = new THREE.Spherical().setFromVector3(offsetVec);
      spherical.theta += this.dragOffset.yaw + this.mouseNDC.x * 0.05;
      spherical.phi = THREE.MathUtils.clamp(
        spherical.phi + this.dragOffset.pitch - this.mouseNDC.y * 0.03,
        0.3,
        Math.PI / 2 - 0.06
      );
      const targetCamPos = new THREE.Vector3().setFromSpherical(spherical).add(this.desiredTarget);

      this.camera.position.lerp(targetCamPos, damp);
      this.currentLookAt.lerp(this.desiredTarget, damp);
      this.camera.lookAt(this.currentLookAt);
    }

    this._updateHotspots();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('scroll', this._onScroll);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.controls.dispose();
    if (this.envTarget) this.envTarget.dispose();
    this.renderer.dispose();
  }
}
