import * as THREE from 'three';
import { createWetCobblestoneTextures, createSoftGlowTexture } from './textures.js';

/**
 * Builds the wet cobblestone street, painted curb, vintage streetlamp,
 * and animated steam/spark particle systems.
 */
export function buildStreetEnvironmentAndEffects() {
  const group = new THREE.Group();
  const spriteTex = createSoftGlowTexture();

  // ------------------------------------------------------------------
  // 1. WET COBBLESTONE STREET & PUDDLE REFLECTIONS
  // ------------------------------------------------------------------
  const { map: stoneMap, bumpMap: stoneBump, roughnessMap: stoneRough } =
    createWetCobblestoneTextures();

  const groundMat = new THREE.MeshStandardMaterial({
    map: stoneMap,
    bumpMap: stoneBump,
    bumpScale: 0.025,
    roughnessMap: stoneRough,
    roughness: 0.85,
    metalness: 0.12,
    envMapIntensity: 1.25
  });

  const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Raised sidewalk curb behind the food cart
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x1e2638,
    roughness: 0.85,
    metalness: 0.08
  });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 3.2), curbMat);
  sidewalk.position.set(0, 0.07, -3.5);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // Alternating safety curb edge stones (amber/dark slate)
  for (let i = -8; i <= 8; i++) {
    const isGold = Math.abs(i) % 2 === 0;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.15, 0.16),
      new THREE.MeshStandardMaterial({
        color: isGold ? 0xb88628 : 0x1a2030,
        roughness: 0.78
      })
    );
    block.position.set(i * 1.0, 0.075, -1.9);
    block.receiveShadow = true;
    group.add(block);
  }

  // Vintage streetlamp behind right corner casting real warm pool onto wet pavers
  const lampPostGroup = new THREE.Group();
  lampPostGroup.position.set(3.2, 0, -2.05);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x121826,
    roughness: 0.45,
    metalness: 0.8
  });

  const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.55, 12), ironMat);
  basePedestal.position.y = 0.275;
  basePedestal.castShadow = true;
  lampPostGroup.add(basePedestal);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.065, 3.8, 12), ironMat);
  pole.position.y = 2.2;
  pole.castShadow = true;
  lampPostGroup.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.72, 10), ironMat);
  arm.rotation.z = Math.PI / 2.4;
  arm.position.set(-0.28, 4.02, 0.12);
  lampPostGroup.add(arm);

  const lampHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.14, 14), ironMat);
  lampHousing.position.set(-0.56, 3.92, 0.2);
  lampPostGroup.add(lampHousing);

  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffeec4,
      emissive: 0xffba52,
      emissiveIntensity: 3.4
    })
  );
  lampBulb.position.set(-0.56, 3.84, 0.2);
  lampPostGroup.add(lampBulb);

  const streetLampLight = new THREE.PointLight(0xffc26b, 3.2, 10.5, 1.5);
  streetLampLight.position.set(-0.56, 3.72, 0.2);
  lampPostGroup.add(streetLampLight);

  group.add(lampPostGroup);

  // Subtle distant alley neon sign pillar on the left for depth
  const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 3.8, 10), ironMat);
  leftPillar.position.set(-4.6, 1.9, -3.1);
  group.add(leftPillar);

  const leftBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.45, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x38d5ff,
      emissive: 0x38d5ff,
      emissiveIntensity: 2.6
    })
  );
  leftBeacon.position.set(-4.6, 3.45, -3.1);
  group.add(leftBeacon);

  // ------------------------------------------------------------------
  // 2. RISING STEAM PARTICLE SYSTEM (WOK + FRYER + STEAMER + SOUP)
  // ------------------------------------------------------------------
  const steamCount = 72;
  const steamPositions = new Float32Array(steamCount * 3);
  const steamSizes = new Float32Array(steamCount);
  const steamAlphas = new Float32Array(steamCount);

  const origins = [
    new THREE.Vector3(-0.94, 1.7, 0.12), // high-flame wok
    new THREE.Vector3(-0.16, 1.58, 0.2), // crispy fryer
    new THREE.Vector3(0.42, 1.9, -0.06), // stacked momo steamer
    new THREE.Vector3(1.06, 1.74, -0.06), // hot soup kettle
    new THREE.Vector3(0.86, 1.38, 0.83)  // plated chowmein bowl
  ];

  const steamState = Array.from({ length: steamCount }, (_, idx) => {
    const origin = origins[idx % origins.length];
    return {
      origin,
      age: Math.random() * 3.2,
      life: 2.3 + Math.random() * 1.5,
      speed: 0.26 + Math.random() * 0.22,
      driftX: (Math.random() - 0.5) * 0.15,
      driftZ: (Math.random() - 0.5) * 0.15,
      phase: Math.random() * Math.PI * 2,
      baseSize: origin === origins[4] ? 18 : 30 + Math.random() * 24
    };
  });

  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  steamGeo.setAttribute('aSize', new THREE.BufferAttribute(steamSizes, 1));
  steamGeo.setAttribute('aAlpha', new THREE.BufferAttribute(steamAlphas, 1));

  const steamMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: spriteTex },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      uColor: { value: new THREE.Color('#f7f9ff') }
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      varying float vAlpha;
      uniform float uPixelRatio;
      void main() {
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (4.2 / max(-mvPos.z, 0.5));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  group.add(steamPoints);

  // ------------------------------------------------------------------
  // 3. WOK SPARKS & NIGHT MARKET ATMOSPHERIC MOTES
  // ------------------------------------------------------------------
  const emberCount = 38;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSizes = new Float32Array(emberCount);
  const emberAlphas = new Float32Array(emberCount);

  const emberState = Array.from({ length: emberCount }, (_, i) => {
    const isWokSpark = i < 22;
    return {
      isWokSpark,
      age: Math.random() * 2.4,
      life: isWokSpark ? 0.9 + Math.random() * 1.0 : 4.2 + Math.random() * 4.0,
      x0: isWokSpark ? -0.94 + (Math.random() - 0.5) * 0.45 : (Math.random() - 0.5) * 8.0,
      y0: isWokSpark ? 1.62 : 0.4 + Math.random() * 3.0,
      z0: isWokSpark ? 0.12 + (Math.random() - 0.5) * 0.26 : (Math.random() - 0.5) * 5.2,
      speed: isWokSpark ? 0.55 + Math.random() * 0.5 : 0.05 + Math.random() * 0.07,
      phase: Math.random() * Math.PI * 2
    };
  });

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  emberGeo.setAttribute('aSize', new THREE.BufferAttribute(emberSizes, 1));
  emberGeo.setAttribute('aAlpha', new THREE.BufferAttribute(emberAlphas, 1));

  const emberMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: spriteTex },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      uColor: { value: new THREE.Color('#ffa238') }
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      varying float vAlpha;
      uniform float uPixelRatio;
      void main() {
        vAlpha = aAlpha;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (4.0 / max(-mvPos.z, 0.5));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * 1.45, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  group.add(emberPoints);

  function update(dt, elapsed, sizzleBoost = 1.0) {
    for (let i = 0; i < steamCount; i++) {
      const s = steamState[i];
      s.age += dt * (0.85 + 0.35 * sizzleBoost);
      if (s.age >= s.life) s.age = 0;

      const p = s.age / s.life;
      const idx3 = i * 3;
      const sway = Math.sin(elapsed * 1.8 + s.phase + p * 3.5) * 0.095 * p;

      steamPositions[idx3] = s.origin.x + s.driftX * p + sway;
      steamPositions[idx3 + 1] = s.origin.y + p * s.speed * s.life;
      steamPositions[idx3 + 2] = s.origin.z + s.driftZ * p + Math.cos(elapsed * 1.4 + s.phase) * 0.05 * p;

      steamSizes[i] = s.baseSize * (0.55 + p * 1.7) * (0.9 + 0.15 * sizzleBoost);
      const fadeIn = Math.min(p / 0.18, 1.0);
      const fadeOut = 1.0 - Math.pow(p, 1.45);
      steamAlphas[i] = fadeIn * fadeOut * (0.19 * Math.min(sizzleBoost, 1.45));
    }
    steamGeo.attributes.position.needsUpdate = true;
    steamGeo.attributes.aSize.needsUpdate = true;
    steamGeo.attributes.aAlpha.needsUpdate = true;

    for (let i = 0; i < emberCount; i++) {
      const e = emberState[i];
      e.age += dt * (e.isWokSpark ? sizzleBoost : 1.0);
      if (e.age >= e.life) e.age = 0;

      const p = e.age / e.life;
      const idx3 = i * 3;

      if (e.isWokSpark) {
        emberPositions[idx3] = e.x0 + Math.sin(elapsed * 4.2 + e.phase + p * 5) * 0.1;
        emberPositions[idx3 + 1] = e.y0 + p * e.speed * e.life;
        emberPositions[idx3 + 2] = e.z0 + Math.cos(elapsed * 3.4 + e.phase) * 0.07;
        emberSizes[i] = (5.5 + Math.sin(elapsed * 12 + e.phase) * 2.0) * (1.0 - p * 0.5);
        emberAlphas[i] = (1.0 - p) * (0.68 + 0.3 * Math.sin(elapsed * 18 + e.phase)) * Math.min(sizzleBoost, 1.5);
      } else {
        emberPositions[idx3] = e.x0 + Math.sin(elapsed * 0.6 + e.phase) * 0.35;
        emberPositions[idx3 + 1] = e.y0 + Math.sin(elapsed * 0.45 + e.phase) * 0.25;
        emberPositions[idx3 + 2] = e.z0 + Math.cos(elapsed * 0.5 + e.phase) * 0.35;
        emberSizes[i] = 8.0 + Math.sin(elapsed * 2.0 + e.phase) * 2.5;
        emberAlphas[i] = 0.22 + 0.16 * Math.sin(elapsed * 1.5 + e.phase);
      }
    }
    emberGeo.attributes.position.needsUpdate = true;
    emberGeo.attributes.aSize.needsUpdate = true;
    emberGeo.attributes.aAlpha.needsUpdate = true;
  }

  return { group, update };
}
