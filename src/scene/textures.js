import * as THREE from 'three';

/**
 * Brushed stainless steel PBR maps (diffuse, bump, roughness) for realistic counter & steamer gleam.
 */
export function createBrushedSteelTextures() {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = rCanvas.width = size;
  cCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');

  cCtx.fillStyle = '#c4ccd6';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#4a4a4a';
  rCtx.fillRect(0, 0, size, size);

  // Fine directional brushed streaks
  for (let i = 0; i < 1800; i++) {
    const y = (i * 19) % size;
    const x = (i * 67) % size;
    const len = 40 + (i % 140);
    const bright = i % 2 === 0;
    cCtx.strokeStyle = bright ? 'rgba(255,255,255,0.12)' : 'rgba(60,72,88,0.14)';
    cCtx.lineWidth = 1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + len, y);
    cCtx.stroke();

    rCtx.strokeStyle = bright ? 'rgba(42,42,42,0.35)' : 'rgba(120,120,120,0.35)';
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x + len, y);
    rCtx.stroke();
  }

  // Subtle heat/usage patina patches
  const patina = cCtx.createRadialGradient(220, 260, 20, 220, 260, 180);
  patina.addColorStop(0, 'rgba(130, 120, 110, 0.14)');
  patina.addColorStop(1, 'rgba(130, 120, 110, 0)');
  cCtx.fillStyle = patina;
  cCtx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap: roughnessMap };
}

/**
 * Matte charcoal painted steel cabinet panels with seam grooves, tangerine stripe & rivets.
 */
export function createCartPanelTextures() {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = size;
  cCanvas.height = bCanvas.height = size;

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');

  // Deep charcoal painted metal
  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#22242a');
  grad.addColorStop(0.55, '#191b20');
  grad.addColorStop(1, '#111216');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  // Tangerine + teal horizontal neo-brutalist accent stripe across upper body
  cCtx.fillStyle = '#f6b65b';
  cCtx.fillRect(0, 44, size, 32);
  cCtx.fillStyle = '#2ec4a6';
  cCtx.fillRect(0, 76, size, 10);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Micro hammered metal speckle
  for (let i = 0; i < 3200; i++) {
    const x = (i * 89) % size;
    const y = (i * 151) % size;
    const v = 115 + (i % 34);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 2);
    if (i % 4 === 0) {
      cCtx.fillStyle = 'rgba(255,255,255,0.025)';
      cCtx.fillRect(x, y, 2, 2);
    }
  }

  // Vertical sheet-metal panel seams & rivets
  const panels = 3;
  const pw = size / panels;
  for (let p = 0; p < panels; p++) {
    const px = p * pw;
    cCtx.strokeStyle = 'rgba(3, 10, 28, 0.75)';
    cCtx.lineWidth = 4;
    cCtx.strokeRect(px + 6, 12, pw - 12, size - 24);

    bCtx.strokeStyle = '#2a2a2a';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(px + 6, 12, pw - 12, size - 24);

    // Subtle metallic rivet dots
    [28, size - 28].forEach((ry) => {
      [px + 18, px + pw - 18].forEach((rx) => {
        cCtx.fillStyle = '#8fa4cc';
        cCtx.beginPath();
        cCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
        cCtx.fill();

        bCtx.fillStyle = '#efefef';
        bCtx.beginPath();
        bCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
        bCtx.fill();
      });
    });
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Woven canvas awning texture (map + fabric weave bump map) with natural crease shading.
 */
export function createAwningTextures() {
  const size = 512;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = size;
  cCanvas.height = bCanvas.height = size;

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');

  const stripes = 10;
  const stripeW = size / stripes;

  for (let i = 0; i < stripes; i++) {
    cCtx.fillStyle = i % 2 === 0 ? '#eb982d' : '#fff3db';
    cCtx.fillRect(i * stripeW, 0, stripeW + 1, size);
  }

  // Subtle overhead dirt / weathering vignette near bottom edge
  const edgeShade = cCtx.createLinearGradient(0, 0, 0, size);
  edgeShade.addColorStop(0, 'rgba(0, 8, 28, 0.14)');
  edgeShade.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  edgeShade.addColorStop(1, 'rgba(8, 12, 24, 0.2)');
  cCtx.fillStyle = edgeShade;
  cCtx.fillRect(0, 0, size, size);

  // Canvas thread crosshatch bump
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    bCtx.fillStyle = 'rgba(220,220,220,0.22)';
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    bCtx.fillStyle = 'rgba(50,50,50,0.22)';
    bCtx.fillRect(x, 0, 1, size);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Festive golden-amber street lantern texture with fine ribs and glow gradient.
 */
export function createLanternTexture(symbol = '✦', baseColor = '#f5a623') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 138);
  grad.addColorStop(0, '#fff2ad');
  grad.addColorStop(0.5, baseColor);
  grad.addColorStop(1, '#b84c0b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(68, 22, 4, 0.35)';
  ctx.lineWidth = 2.5;
  for (let y = 14; y < 256; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#091d52';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Neo-brutalist Dream Fast Food standing menu board in charcoal, tangerine & teal.
 */
export function createMenuBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 640, 840);

  ctx.strokeStyle = '#f6b65b';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 604, 804);

  ctx.fillStyle = '#f6b65b';
  ctx.font = 'bold 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DREAM FAST FOOD', 320, 86);

  ctx.fillStyle = '#2ec4a6';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('JAI MAA KALI · GOOD FOOD GOOD MOOD', 320, 128);

  // Veg Corner
  ctx.fillStyle = '#d3f9e2';
  ctx.fillRect(46, 158, 548, 42);
  ctx.fillStyle = '#144528';
  ctx.font = 'bold 25px sans-serif';
  ctx.fillText('VEG CORNER', 320, 187);

  const vegRows = [
    ['Veg Steam Momo', '₹60'],
    ['Veg Fry / Kurkure Momo', '₹80 / ₹100'],
    ['Paneer Momo Steam / Fry', '₹80 / ₹100'],
    ['Veg Chowmein / Fried Rice', '₹80 / ₹100'],
    ['Spring Roll (2 Pcs) / Veg Soup', '₹70 / ₹50']
  ];

  ctx.textAlign = 'left';
  vegRows.forEach(([name, price], i) => {
    const y = 242 + i * 48;
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText(name, 48, y);
    ctx.fillStyle = '#f6b65b';
    ctx.textAlign = 'right';
    ctx.fillText(price, 592, y);
    ctx.textAlign = 'left';
  });

  // Non-Veg Corner
  ctx.fillStyle = '#ffe0d9';
  ctx.fillRect(46, 486, 548, 42);
  ctx.fillStyle = '#7a1912';
  ctx.font = 'bold 25px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NON-VEG CORNER', 320, 515);

  const nonVegRows = [
    ['Chicken Momo Steam', '₹100'],
    ['Egg Momo', '₹80'],
    ['Chicken Chowmein / Fried Rice', '₹100 / ₹120'],
    ['Chicken Soup', '₹70']
  ];

  ctx.textAlign = 'left';
  nonVegRows.forEach(([name, price], i) => {
    const y = 568 + i * 48;
    ctx.fillStyle = '#fff7e6';
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText(name, 48, y);
    ctx.fillStyle = '#f6b65b';
    ctx.textAlign = 'right';
    ctx.fillText(price, 592, y);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#2ec4a6';
  ctx.fillRect(46, 756, 548, 46);
  ctx.fillStyle = '#141519';
  ctx.font = 'bold 25px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WHATSAPP / CALL: 7889389156', 320, 787);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wet interlocking cobblestone & asphalt street PBR maps (color, bump, puddle roughness).
 */
export function createWetCobblestoneTextures() {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');

  // Mortar base
  cCtx.fillStyle = '#090e1c';
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);

  // Staggered stone pavers
  const rows = 16;
  const cols = 12;
  const cellH = size / rows;
  const cellW = size / cols;

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : cellW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cellW + offset + 3;
      const y = row * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;

      const shade = 18 + ((row * 17 + col * 31) % 16);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 18})`;
      cCtx.fillRect(x, y, w, h);

      const bumpShade = 140 + ((row * 23 + col * 13) % 45);
      bCtx.fillStyle = `rgb(${bumpShade}, ${bumpShade}, ${bumpShade})`;
      bCtx.fillRect(x, y, w, h);

      const roughShade = 120 + ((row * 19 + col * 29) % 55);
      rCtx.fillStyle = `rgb(${roughShade}, ${roughShade}, ${roughShade})`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 6500; i++) {
    const x = (i * 113) % size;
    const y = (i * 197) % size;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    cCtx.fillRect(x, y, 2, 2);
  }

  // Realistic glossy rain puddles (near-zero roughness in puddle pools)
  const puddles = [
    [290, 340, 170],
    [680, 520, 210],
    [480, 790, 155],
    [180, 740, 130],
    [820, 220, 145]
  ];
  puddles.forEach(([px, py, rad]) => {
    const rGrad = rCtx.createRadialGradient(px, py, rad * 0.18, px, py, rad);
    rGrad.addColorStop(0, '#0a0a0a');
    rGrad.addColorStop(0.65, '#242424');
    rGrad.addColorStop(1, 'rgba(150,150,150,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(px, py, rad, 0, Math.PI * 2);
    rCtx.fill();

    // Slightly darker wet stone inside puddle
    const cGrad = cCtx.createRadialGradient(px, py, rad * 0.2, px, py, rad);
    cGrad.addColorStop(0, 'rgba(4, 9, 22, 0.55)');
    cGrad.addColorStop(1, 'rgba(4, 9, 22, 0)');
    cCtx.fillStyle = cGrad;
    cCtx.beginPath();
    cCtx.arc(px, py, rad, 0, Math.PI * 2);
    cCtx.fill();
  });

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  return { map, bumpMap, roughnessMap };
}

/**
 * Soft layered cloud/steam puff texture for realistic billowing vapor.
 */
export function createSoftGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.52)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Glowing Dream Fast Food rooftop backlit sign in tangerine, charcoal & teal.
 */
export function createNeonSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 800, 220);

  ctx.strokeStyle = '#f6b65b';
  ctx.lineWidth = 9;
  ctx.shadowColor = '#f6b65b';
  ctx.shadowBlur = 18;
  ctx.strokeRect(14, 14, 772, 192);

  ctx.fillStyle = '#fff7e6';
  ctx.shadowColor = '#f6b65b';
  ctx.shadowBlur = 24;
  ctx.font = 'bold 68px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DREAM FAST FOOD', 400, 88);

  ctx.fillStyle = '#2ec4a6';
  ctx.shadowColor = '#2ec4a6';
  ctx.shadowBlur = 14;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('JAI MAA KALI · GOOD FOOD GOOD MOOD', 400, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
