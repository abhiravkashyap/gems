(() => {
  'use strict';

  // Ensure Three.js loaded cleanly
  if (typeof THREE === 'undefined') {
    document.body.innerHTML =
      '<div style="color:#fff;font-family:sans-serif;padding:40px;text-align:center;background:#101826;height:100vh;">' +
      '<h2>Three.js could not be loaded</h2><p>Make sure <code>three.min.js</code> is in the same folder as <code>index.html</code>.</p></div>';
    return;
  }

  // =========================================================================
  // 1. CONFIG & ECONOMY DEFINITIONS
  // =========================================================================
  const SAVE_KEY = 'tycoon_of_ores_save_v1';
  const REBIRTH_BASE_GOAL = 25000;
  const MAX_ACTIVE_ORES = 90;

  const DRILLS = [
    {
      id: 'stone',
      name: 'Stone Drill',
      oreName: 'Stone',
      rarity: 'COMMON',
      color: 0x9ca3af,
      hex: '#9ca3af',
      emissive: 0x262a33,
      baseUnlock: 0,
      baseUpgrade: 25,
      baseValue: 4,
      baseInterval: 2.6,
      side: -1,
      z: -8.6
    },
    {
      id: 'copper',
      name: 'Copper Drill',
      oreName: 'Copper',
      rarity: 'UNCOMMON',
      color: 0xd97736,
      hex: '#d97736',
      emissive: 0x4a2008,
      baseUnlock: 55,
      baseUpgrade: 70,
      baseValue: 14,
      baseInterval: 2.5,
      side: 1,
      z: -8.6
    },
    {
      id: 'iron',
      name: 'Iron Drill',
      oreName: 'Iron',
      rarity: 'RARE',
      color: 0xdbe4ee,
      hex: '#dbe4ee',
      emissive: 0x2c3a4b,
      baseUnlock: 230,
      baseUpgrade: 195,
      baseValue: 42,
      baseInterval: 2.4,
      side: -1,
      z: -5.2
    },
    {
      id: 'gold',
      name: 'Gold Drill',
      oreName: 'Gold',
      rarity: 'EPIC',
      color: 0xfacc15,
      hex: '#facc15',
      emissive: 0x6b4a00,
      baseUnlock: 850,
      baseUpgrade: 620,
      baseValue: 120,
      baseInterval: 2.25,
      side: 1,
      z: -5.2
    },
    {
      id: 'diamond',
      name: 'Diamond Drill',
      oreName: 'Diamond',
      rarity: 'LEGENDARY',
      color: 0x38bdf8,
      hex: '#38bdf8',
      emissive: 0x0b4b75,
      baseUnlock: 3000,
      baseUpgrade: 1800,
      baseValue: 340,
      baseInterval: 2.1,
      side: -1,
      z: -1.8
    },
    {
      id: 'ruby',
      name: 'Ruby Drill',
      oreName: 'Ruby',
      rarity: 'RAINBOW',
      rainbow: true,
      color: 0xff2e88,
      hex: '#ff4fd8',
      emissive: 0x800060,
      baseUnlock: 9500,
      baseUpgrade: 5200,
      baseValue: 950,
      baseInterval: 1.9,
      side: 1,
      z: -1.8
    }
  ];

  const PROCESSORS = [
    {
      id: 'washer',
      name: 'Hydro Washer',
      desc: 'Scrubs raw ore clean for ×1.5 value',
      mult: 1.5,
      cost: 120,
      color: 0x22d3ee,
      hex: '#22d3ee',
      z: 0.9,
      stage: 1
    },
    {
      id: 'smelter',
      name: 'Smelter Kiln',
      desc: 'Melts ore into glowing ingots (×2.0)',
      mult: 2.0,
      cost: 650,
      color: 0xf97316,
      hex: '#f97316',
      z: 3.3,
      stage: 2
    },
    {
      id: 'laser',
      name: 'Laser Refiner',
      desc: 'Cuts ingots into radiant crystals (×2.5)',
      mult: 2.5,
      cost: 2600,
      color: 0x38bdf8,
      hex: '#38bdf8',
      z: 5.7,
      stage: 3
    },
    {
      id: 'quantum',
      name: 'Quantum Polisher',
      desc: 'Supercharges gems with gold aura (×3.5)',
      mult: 3.5,
      cost: 8500,
      color: 0xfacc15,
      hex: '#facc15',
      z: 8.1,
      stage: 4
    }
  ];

  const UPGRADES = [
    {
      id: 'pickaxe',
      name: 'Pickaxe Power',
      desc: 'Stronger quarry crystal strikes',
      baseCost: 25,
      growth: 1.65,
      maxLevel: 25,
      hex: '#38bdf8'
    },
    {
      id: 'belt',
      name: 'Belt Overdrive',
      desc: 'Faster conveyor movement speed',
      baseCost: 85,
      growth: 1.9,
      maxLevel: 12,
      hex: '#22d37b'
    },
    {
      id: 'drone',
      name: 'Mining Drone',
      desc: 'Auto-mines quarry & drops bonus ore',
      baseCost: 280,
      growth: 2.35,
      maxLevel: 8,
      hex: '#facc15'
    },
    {
      id: 'crit',
      name: 'Golden Vein',
      desc: '+6% chance for ×3 crit ore value',
      baseCost: 200,
      growth: 2.0,
      maxLevel: 10,
      hex: '#f97316'
    }
  ];

  const CAM_PRESETS = {
    overview: { theta: 0.58, phi: 0.92, radius: 28.5, target: new THREE.Vector3(0, 0.4, -0.3) },
    quarry:   { theta: 2.48, phi: 0.96, radius: 15.5, target: new THREE.Vector3(0, 1.3, -8.2) },
    belt:     { theta: 1.32, phi: 1.02, radius: 17.5, target: new THREE.Vector3(0, 1.2, 2.2) },
    furnace:  { theta: 0.42, phi: 1.02, radius: 13.5, target: new THREE.Vector3(0, 1.5, 9.2) }
  };

  // =========================================================================
  // 2. GAME STATE & HELPERS
  // =========================================================================
  function defaultState() {
    const drillLevels = {};
    DRILLS.forEach(d => { drillLevels[d.id] = d.id === 'stone' ? 1 : 0; });
    const processors = {};
    PROCESSORS.forEach(p => { processors[p.id] = false; });
    const upgrades = {};
    UPGRADES.forEach(u => { upgrades[u.id] = 0; });

    return {
      cash: 20,
      lifetime: 20,
      oresSold: 0,
      rebirths: 0,
      drillLevels,
      processors,
      upgrades,
      soundOn: true,
      hintDismissed: false
    };
  }

  let state = loadState();
  let activeTab = 'drills';
  let gameStarted = false;
  let incomeSamples = []; // { time, amount } for rolling $/s estimate
  let combo = 1.0;
  let comboTimer = 0;
  let drillTimers = {};
  DRILLS.forEach(d => { drillTimers[d.id] = 0.6; });
  let droneTimer = 1.5;

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      base.cash = Number(parsed.cash) || 0;
      base.lifetime = Math.max(base.cash, Number(parsed.lifetime) || 0);
      base.oresSold = Number(parsed.oresSold) || 0;
      base.rebirths = Number(parsed.rebirths) || 0;
      base.soundOn = parsed.soundOn !== false;
      base.hintDismissed = !!parsed.hintDismissed;
      DRILLS.forEach(d => {
        if (parsed.drillLevels && typeof parsed.drillLevels[d.id] === 'number') {
          base.drillLevels[d.id] = Math.max(0, Math.floor(parsed.drillLevels[d.id]));
        }
      });
      if (base.drillLevels.stone < 1) base.drillLevels.stone = 1;
      PROCESSORS.forEach(p => {
        if (parsed.processors) base.processors[p.id] = !!parsed.processors[p.id];
      });
      UPGRADES.forEach(u => {
        if (parsed.upgrades && typeof parsed.upgrades[u.id] === 'number') {
          base.upgrades[u.id] = Math.max(0, Math.min(u.maxLevel, Math.floor(parsed.upgrades[u.id])));
        }
      });
      return base;
    } catch (e) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota */ }
  }

  function prestigeMult() {
    return 1 + state.rebirths;
  }

  function rebirthGoal() {
    return Math.round(REBIRTH_BASE_GOAL * Math.pow(2.4, state.rebirths));
  }

  function canRebirth() {
    return state.lifetime >= rebirthGoal();
  }

  function beltSpeed() {
    return 2.6 + state.upgrades.belt * 0.52;
  }

  function pickaxeValue() {
    const base = 5 + state.upgrades.pickaxe * 7 + Math.pow(state.upgrades.pickaxe, 1.55) * 3.5;
    return Math.round(base * prestigeMult());
  }

  function critChance() {
    return 0.04 + state.upgrades.crit * 0.06;
  }

  function drillCost(drill) {
    const lvl = state.drillLevels[drill.id];
    if (lvl === 0) return drill.baseUnlock;
    return Math.round(drill.baseUpgrade * Math.pow(1.52, lvl - 1));
  }

  function drillValue(drill, lvlOverride) {
    const lvl = lvlOverride !== undefined ? lvlOverride : Math.max(1, state.drillLevels[drill.id]);
    return Math.round(drill.baseValue * (1 + (lvl - 1) * 0.38));
  }

  function drillInterval(drill, lvlOverride) {
    const lvl = lvlOverride !== undefined ? lvlOverride : Math.max(1, state.drillLevels[drill.id]);
    return Math.max(0.62, drill.baseInterval * Math.pow(0.92, lvl - 1));
  }

  function upgradeCost(upg) {
    const lvl = state.upgrades[upg.id];
    return Math.round(upg.baseCost * Math.pow(upg.growth, lvl));
  }

  function processorTotalMult() {
    let m = 1;
    for (const p of PROCESSORS) {
      if (state.processors[p.id]) m *= p.mult;
    }
    return m;
  }

  function formatMoney(n) {
    const abs = Math.abs(n);
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (abs >= 1e4) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.floor(n).toLocaleString();
  }

  function formatInt(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
    return Math.floor(n).toLocaleString();
  }

  function recordIncome(amount) {
    state.cash += amount;
    state.lifetime += amount;
    incomeSamples.push({ time: performance.now(), amount });
  }

  function getIncomeRate() {
    const now = performance.now();
    const windowMs = 6000;
    while (incomeSamples.length && now - incomeSamples[0].time > windowMs) {
      incomeSamples.shift();
    }
    let sum = 0;
    for (const s of incomeSamples) sum += s.amount;
    return sum / (windowMs / 1000);
  }

  // =========================================================================
  // 3. PROCEDURAL WEB AUDIO
  // =========================================================================
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, freqEnd) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxMine(isCrit) {
    const base = 520 + Math.random() * 90 + (combo - 1) * 140;
    playTone(base, 0.11, 'triangle', 0.09, base * 1.45);
    if (isCrit) {
      playTone(base * 1.5, 0.19, 'sine', 0.11, base * 2.1);
      setTimeout(() => playTone(base * 2.0, 0.22, 'triangle', 0.09, base * 2.4), 50);
    }
  }

  function sfxSell(value) {
    const pitchBoost = Math.min(260, Math.log10(Math.max(1, value)) * 68);
    playTone(440 + pitchBoost, 0.09, 'sine', 0.045, 580 + pitchBoost);
  }

  function sfxBuild() {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.18, 'triangle', 0.09), i * 55);
    });
  }

  function sfxUpgrade() {
    playTone(523.25, 0.12, 'triangle', 0.075);
    setTimeout(() => playTone(698.46, 0.16, 'triangle', 0.075), 55);
  }

  function sfxSwing() {
    playTone(230, 0.09, 'sine', 0.045, 95);
  }

  function sfxVeinBreak() {
    playTone(340, 0.14, 'triangle', 0.1, 680);
    setTimeout(() => playTone(510, 0.18, 'sine', 0.09, 980), 45);
  }

  function sfxJump() {
    playTone(190, 0.12, 'triangle', 0.06, 360);
  }

  function sfxRebirth() {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 1046.5];
    chord.forEach((n, i) => {
      setTimeout(() => playTone(n, 0.55, 'sine', 0.085), i * 70);
    });
  }

  // =========================================================================
  // 4. THREE.JS SCENE SETUP
  // =========================================================================
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xb9e3fc, 52, 165);

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.08, 280);
  scene.add(camera);

  // Orbit camera state
  const camState = {
    theta: 0.58,
    phi: 0.92,
    radius: 28.5,
    target: new THREE.Vector3(0, 0.4, -0.3),
    goalTheta: 0.58,
    goalPhi: 0.92,
    goalRadius: 28.5,
    goalTarget: new THREE.Vector3(0, 0.4, -0.3)
  };
  let screenShake = 0;

  function applyCameraPreset(name) {
    const p = CAM_PRESETS[name];
    if (!p) return;
    camState.goalTheta = p.theta;
    camState.goalPhi = p.phi;
    camState.goalRadius = p.radius;
    camState.goalTarget.copy(p.target);
    document.querySelectorAll('.cam-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cam === name);
    });
  }

  // Sky dome shader (bright sunlit sky to warm golden horizon)
  const skyGeo = new THREE.SphereGeometry(150, 28, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2a7de1) },
      midColor: { value: new THREE.Color(0x88ccf7) },
      bottomColor: { value: new THREE.Color(0xffebd0) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.18, 0.16, h));
        col = mix(col, topColor, smoothstep(0.16, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xdff3ff, 0x5c6b53, 0.88);
  hemiLight.position.set(0, 35, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dc, 1.25);
  sunLight.position.set(28, 42, 24);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 140;
  sunLight.shadow.camera.left = -46;
  sunLight.shadow.camera.right = 46;
  sunLight.shadow.camera.top = 46;
  sunLight.shadow.camera.bottom = -46;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x8ec5ff, 0.35);
  fillLight.position.set(-20, 12, -16);
  scene.add(fillLight);

  const furnaceLight = new THREE.PointLight(0xff8c2b, 1.5, 16, 2);
  furnaceLight.position.set(0, 2.8, 10.6);
  scene.add(furnaceLight);

  const quarryLight = new THREE.PointLight(0x38bdf8, 1.3, 14, 2);
  quarryLight.position.set(0, 2.6, -11.4);
  scene.add(quarryLight);

  // =========================================================================
  // 5. PROCEDURAL TEXTURES & SPRITE LABELS
  // =========================================================================
  function createBeltTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#26303d';
    ctx.fillRect(0, 0, 128, 128);
    // Subtle ribs
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(0, 0, 128, 10);
    ctx.fillRect(0, 64, 128, 10);
    // Bright moving chevron
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 24);
    ctx.lineTo(64, 54);
    ctx.lineTo(106, 24);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.beginPath();
    ctx.moveTo(22, 88);
    ctx.lineTo(64, 118);
    ctx.lineTo(106, 88);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 8.5);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createGrassTexture() {
    // Crisp 16x16 Minecraft-style pixelated grass texture (super lightweight!)
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    const palette = ['#5fb94e', '#56ae47', '#67c454', '#4ea340', '#70cc5c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function drawPadLabel(canvasEl, title, priceText, affordable) {
    const ctx = canvasEl.getContext('2d');
    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    // Pill background
    ctx.fillStyle = affordable ? 'rgba(10, 28, 20, 0.9)' : 'rgba(18, 24, 34, 0.88)';
    roundRect(ctx, 8, 8, w - 16, h - 16, 22);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = affordable ? '#2be589' : '#64748b';
    roundRect(ctx, 8, 8, w - 16, h - 16, 22);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px Segoe UI, sans-serif';
    ctx.fillText(title, w / 2, 54);

    ctx.fillStyle = affordable ? '#3df79d' : '#fca5a5';
    ctx.font = '900 36px Segoe UI, sans-serif';
    ctx.fillText(priceText, w / 2, 100);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // =========================================================================
  // 6. WORLD BUILDER — FLAT LARGE MINECRAFT-STYLE MINING WORLD
  // =========================================================================
  const WORLD_HALF = 68; // 136x136 playable flat field (large, yet crash-safe!)
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const interactables = []; // meshes for raycasting
  const animatedPopups = []; // pop-in spring animations { obj, t }

  // Shared materials
  const grassMat = new THREE.MeshStandardMaterial({
    map: createGrassTexture(),
    roughness: 0.94,
    metalness: 0.0
  });
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x8d6342, roughness: 0.96 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b8694, roughness: 0.92, flatShading: true });
  const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x56606d, roughness: 0.94, flatShading: true });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x5c6b7a, roughness: 0.35, metalness: 0.72 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2a333e, roughness: 0.42, metalness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4f2c, roughness: 0.9 });
  const mcLeafMatA = new THREE.MeshStandardMaterial({ color: 0x3b8f38, roughness: 0.9 });
  const mcLeafMatB = new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.9 });

  // Huge flat grass plain (136x136) — single lightweight box!
  const groundPlane = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 2 + 16, 1.0, WORLD_HALF * 2 + 16), grassMat);
  groundPlane.position.set(0, -0.5, 0);
  groundPlane.receiveShadow = true;
  worldGroup.add(groundPlane);

  // Low blocky stone/dirt horizon ridge wall around perimeter
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6b7785, roughness: 0.96, flatShading: true });
  const rimDist = WORLD_HALF + 6;
  [
    [0, 1.5, -rimDist, WORLD_HALF * 2 + 16, 3.0, 5.0],
    [0, 1.5,  rimDist, WORLD_HALF * 2 + 16, 3.0, 5.0],
    [-rimDist, 1.5, 0, 5.0, 3.0, WORLD_HALF * 2 + 16],
    [ rimDist, 1.5, 0, 5.0, 3.0, WORLD_HALF * 2 + 16]
  ].forEach(([bx, by, bz, bw, bh, bd]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), rimMat);
    wall.position.set(bx, by, bz);
    wall.receiveShadow = true;
    worldGroup.add(wall);
  });

  // Subtle paved concrete factory apron down the center
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.85, metalness: 0.05 });
  const centerApron = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.08, 25.0), apronMat);
  centerApron.position.set(0, 0.04, -0.5);
  centerApron.receiveShadow = true;
  worldGroup.add(centerApron);

  // Safety yellow border stripes along concrete pad
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.65 });
  [-5.62, 5.62].forEach(sx => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 24.8), stripeMat);
    stripe.position.set(sx, 0.045, -0.5);
    stripe.receiveShadow = true;
    worldGroup.add(stripe);
  });

  // Keep reference array empty (no floating islets on flat world)
  const floatingIslets = [];

  // Blocky Minecraft-style clouds high in the sky
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(9 + Math.random() * 10, 1.4, 6 + Math.random() * 7),
      cloudMat
    );
    cg.add(block);
    cg.position.set(
      (Math.random() - 0.5) * 180,
      28 + Math.random() * 14,
      (Math.random() - 0.5) * 180
    );
    cg.userData = { speed: 0.6 + Math.random() * 0.7 };
    clouds.push(cg);
    scene.add(cg);
  }

  // Soft factory home beacon so player can spot base from far away
  const homeBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.55, 38, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  homeBeacon.position.set(0, 19.0, 11.1);
  worldGroup.add(homeBeacon);

  // Helper: check if position is outside the central factory clearing
  function isClearOfFactory(x, z, pad) {
    const p = pad || 0;
    return Math.abs(x) > 9.5 + p || z < -16.5 - p || z > 15.5 + p;
  }

  // Shared geometries for blocky Minecraft-style trees (very low draw weight!)
  const mcTrunkGeo = new THREE.BoxGeometry(0.75, 1, 0.75);
  const mcLeafLowerGeo = new THREE.BoxGeometry(3.2, 1.5, 3.2);
  const mcLeafTopGeo = new THREE.BoxGeometry(1.9, 1.2, 1.9);

  function makeMinecraftTree(heightScale) {
    const g = new THREE.Group();
    const h = 3.2 * heightScale;
    const trunk = new THREE.Mesh(mcTrunkGeo, woodMat);
    trunk.scale.y = h;
    trunk.position.y = h / 2;
    trunk.castShadow = true;
    g.add(trunk);

    const leavesA = new THREE.Mesh(mcLeafLowerGeo, Math.random() > 0.45 ? mcLeafMatA : mcLeafMatB);
    leavesA.position.y = h + 0.1;
    leavesA.castShadow = true;
    leavesA.receiveShadow = true;
    g.add(leavesA);

    const leavesB = new THREE.Mesh(mcLeafTopGeo, mcLeafMatB);
    leavesB.position.y = h + 1.35;
    leavesB.castShadow = true;
    g.add(leavesB);
    return g;
  }

  // Random blocky trees scattered across the flat meadow
  const placedPoints = []; // track trees & veins so nothing clips
  function canPlace(x, z, minDist) {
    if (!isClearOfFactory(x, z, minDist * 0.5)) return false;
    for (const pt of placedPoints) {
      if (Math.hypot(x - pt.x, z - pt.z) < minDist) return false;
    }
    return true;
  }

  for (let i = 0; i < 42; i++) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = (Math.random() - 0.5) * (WORLD_HALF * 1.88);
      const z = (Math.random() - 0.5) * (WORLD_HALF * 1.88);
      if (canPlace(x, z, 6.2)) {
        placedPoints.push({ x, z });
        const tree = makeMinecraftTree(0.85 + Math.random() * 0.65);
        tree.position.set(x, 0, z);
        tree.rotation.y = (Math.floor(Math.random() * 4) * Math.PI) / 2;
        worldGroup.add(tree);
        break;
      }
    }
  }

  // Instanced random vegetation: blocky grass tufts, wildflowers, & stone pebbles
  // (ALL rendered in just 4 draw calls total — zero lag!)
  const dummy = new THREE.Object3D();

  // Grass tufts (120)
  const tuftGeo = new THREE.BoxGeometry(0.18, 0.52, 0.18);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x3da63c, roughness: 0.95 });
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, 120);
  let tIdx = 0;
  for (let i = 0; i < 200 && tIdx < 120; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    if (!isClearOfFactory(x, z, 1.0)) continue;
    dummy.position.set(x, 0.24, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(0.8 + Math.random() * 0.7, 0.7 + Math.random() * 0.9, 0.8 + Math.random() * 0.7);
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(tIdx++, dummy.matrix);
  }
  tuftMesh.count = tIdx;
  tuftMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(tuftMesh);

  // Wildflowers (70 colorful blocks: poppy red, dandelion yellow, blue orchid, daisy)
  const flowerColors = [0xff4d4d, 0xfacc15, 0x38bdf8, 0xf8fafc, 0xf472b6];
  const flowerGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const flowerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, 70);
  const stemGeo = new THREE.BoxGeometry(0.08, 0.36, 0.08);
  const stemMat = new THREE.MeshBasicMaterial({ color: 0x2f8f33 });
  const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, 70);
  const tmpColor = new THREE.Color();
  let fIdx = 0;
  for (let i = 0; i < 160 && fIdx < 70; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.86);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.86);
    if (!isClearOfFactory(x, z, 1.2)) continue;
    dummy.position.set(x, 0.18, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(fIdx, dummy.matrix);

    dummy.position.set(x, 0.42, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fIdx, dummy.matrix);
    tmpColor.setHex(flowerColors[fIdx % flowerColors.length]);
    flowerMesh.setColorAt(fIdx, tmpColor);
    fIdx++;
  }
  stemMesh.count = fIdx;
  flowerMesh.count = fIdx;
  stemMesh.instanceMatrix.needsUpdate = true;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  worldGroup.add(stemMesh, flowerMesh);

  // Scattered blocky pebbles (55)
  const pebbleGeo = new THREE.BoxGeometry(0.5, 0.22, 0.5);
  const pebbleMesh = new THREE.InstancedMesh(pebbleGeo, rockMat, 55);
  let pIdx = 0;
  for (let i = 0; i < 120 && pIdx < 55; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    if (!isClearOfFactory(x, z, 1.5)) continue;
    dummy.position.set(x, 0.08, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(0.6 + Math.random() * 1.1, 0.6 + Math.random() * 0.9, 0.6 + Math.random() * 1.1);
    dummy.updateMatrix();
    pebbleMesh.setMatrixAt(pIdx++, dummy.matrix);
  }
  pebbleMesh.count = pIdx;
  pebbleMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(pebbleMesh);

  // Lantern posts along the front walkway
  [[-6.4, -10.5], [6.4, -10.5], [-6.4, 1.0], [6.4, 1.0], [-6.4, 9.6], [6.4, 9.6]].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), darkMetalMat);
    post.position.set(lx, 1.1, lz);
    post.castShadow = true;
    worldGroup.add(post);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xffe49e })
    );
    bulb.position.set(lx, 2.32, lz);
    worldGroup.add(bulb);
  });

  // -------------------------------------------------------------------------
  // Main Conveyor Belt Spine (z: -10.2 → +10.2)
  // -------------------------------------------------------------------------
  const beltTexture = createBeltTexture();
  const beltMat = new THREE.MeshStandardMaterial({
    map: beltTexture,
    roughness: 0.72,
    metalness: 0.18
  });

  const BELT_TOP_Y = 0.68;
  const beltDeck = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.32, 20.6), beltMat);
  beltDeck.position.set(0, BELT_TOP_Y - 0.16, 0.0);
  beltDeck.receiveShadow = true;
  beltDeck.castShadow = true;
  worldGroup.add(beltDeck);

  // Guard rails
  [-1.28, 1.28].forEach(rx => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 20.8), metalMat);
    rail.position.set(rx, BELT_TOP_Y + 0.02, 0.0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    worldGroup.add(rail);
  });

  // Belt support legs
  for (let lz = -9.0; lz <= 9.0; lz += 3.6) {
    [-1.08, 1.08].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), darkMetalMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      worldGroup.add(leg);
    });
  }

  // -------------------------------------------------------------------------
  // Glowing Quarry Crystal Core (Interactive click-to-mine!)
  // -------------------------------------------------------------------------
  const quarryGroup = new THREE.Group();
  quarryGroup.position.set(0, 0, -11.9);
  worldGroup.add(quarryGroup);

  // Rocky mound
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.0, 1.35, 8), darkRockMat);
  mound.position.y = 0.67;
  mound.castShadow = true;
  mound.receiveShadow = true;
  quarryGroup.add(mound);

  // Embedded colorful ore boulders
  const boulderColors = [0xd97736, 0xfacc15, 0xf43f5e, 0x38bdf8, 0xc084fc];
  boulderColors.forEach((col, i) => {
    const ang = (i / boulderColors.length) * Math.PI * 2;
    const b = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.22, roughness: 0.3, metalness: 0.45, flatShading: true })
    );
    b.position.set(Math.cos(ang) * 1.7, 0.72 + (i % 2) * 0.25, Math.sin(ang) * 1.5);
    b.castShadow = true;
    quarryGroup.add(b);
  });

  // Main clickable giant crystal
  const crystalCoreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.35,
    flatShading: true
  });
  const crystalCluster = new THREE.Group();
  crystalCluster.position.set(0, 2.05, 0);
  const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalCoreMat);
  mainCrystal.scale.set(0.95, 1.45, 0.95);
  mainCrystal.castShadow = true;
  mainCrystal.userData = { interactType: 'quarry' };
  crystalCluster.add(mainCrystal);
  interactables.push(mainCrystal);

  [-0.75, 0.75].forEach((cx, i) => {
    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), crystalCoreMat);
    sub.scale.set(0.75, 1.35, 0.75);
    sub.position.set(cx, -0.35, i === 0 ? 0.45 : -0.35);
    sub.rotation.z = i === 0 ? 0.4 : -0.45;
    sub.castShadow = true;
    sub.userData = { interactType: 'quarry' };
    crystalCluster.add(sub);
    interactables.push(sub);
  });

  quarryGroup.add(crystalCluster);

  // Orbiting glowing ring around quarry crystal
  const quarryRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.06, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 })
  );
  quarryRing.position.set(0, 2.1, 0);
  quarryRing.rotation.x = Math.PI / 2.6;
  quarryGroup.add(quarryRing);

  // Quarry floating sign
  const quarrySignCanvas = document.createElement('canvas');
  quarrySignCanvas.width = 256;
  quarrySignCanvas.height = 72;
  const qctx = quarrySignCanvas.getContext('2d');
  qctx.fillStyle = 'rgba(10, 24, 38, 0.85)';
  roundRect(qctx, 8, 8, 240, 56, 20);
  qctx.fill();
  qctx.strokeStyle = '#38bdf8';
  qctx.lineWidth = 4;
  qctx.stroke();
  qctx.fillStyle = '#e0f2fe';
  qctx.font = 'bold 26px Segoe UI, sans-serif';
  qctx.textAlign = 'center';
  qctx.fillText('⛏ CLICK TO MINE', 128, 45);
  const quarrySignTex = new THREE.CanvasTexture(quarrySignCanvas);
  const quarrySign = new THREE.Sprite(new THREE.SpriteMaterial({ map: quarrySignTex, transparent: true }));
  quarrySign.scale.set(3.2, 0.9, 1);
  quarrySign.position.set(0, 4.45, 0);
  quarryGroup.add(quarrySign);

  let quarryBounce = 0;

  // -------------------------------------------------------------------------
  // Furnace Collector / Buyer Core (z: +11.1)
  // -------------------------------------------------------------------------
  const furnaceGroup = new THREE.Group();
  furnaceGroup.position.set(0, 0, 11.1);
  worldGroup.add(furnaceGroup);

  const furnaceBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.5, 3.0), darkMetalMat);
  furnaceBase.position.y = 0.75;
  furnaceBase.castShadow = true;
  furnaceBase.receiveShadow = true;
  furnaceGroup.add(furnaceBase);

  const furnaceTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 2.4), new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.5, metalness: 0.6 }));
  furnaceTop.position.set(0, 2.1, 0.25);
  furnaceTop.castShadow = true;
  furnaceGroup.add(furnaceTop);

  // Glowing molten intake window
  const furnaceGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffaa33,
    emissive: 0xff6600,
    emissiveIntensity: 1.4,
    roughness: 0.2
  });
  const intakeCore = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 0.35), furnaceGlowMat);
  intakeCore.position.set(0, 1.18, -1.42);
  furnaceGroup.add(intakeCore);

  // Side gold funnels
  const funnelMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.35, metalness: 0.72 });
  [-1.55, 1.55].forEach(fx => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.9, 0.9), funnelMat);
    fin.position.set(fx, 1.25, -1.2);
    fin.castShadow = true;
    furnaceGroup.add(fin);
  });

  // Dual chimneys
  [-1.15, 1.15].forEach(cx => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.8, 10), metalMat);
    stack.position.set(cx, 3.8, 0.4);
    stack.castShadow = true;
    furnaceGroup.add(stack);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.28, 10), darkMetalMat);
    rim.position.set(cx, 5.15, 0.4);
    furnaceGroup.add(rim);
  });

  // Furnace sign
  const fSignCanvas = document.createElement('canvas');
  fSignCanvas.width = 256;
  fSignCanvas.height = 68;
  const fctx = fSignCanvas.getContext('2d');
  fctx.fillStyle = 'rgba(28, 16, 10, 0.88)';
  roundRect(fctx, 8, 8, 240, 52, 20);
  fctx.fill();
  fctx.strokeStyle = '#fbbf24';
  fctx.lineWidth = 4;
  fctx.stroke();
  fctx.fillStyle = '#fef3c7';
  fctx.font = 'bold 26px Segoe UI, sans-serif';
  fctx.textAlign = 'center';
  fctx.fillText('💰 SELL FURNACE', 128, 43);
  const fSign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(fSignCanvas), transparent: true }));
  fSign.scale.set(3.2, 0.85, 1);
  fSign.position.set(0, 6.2, 0.3);
  furnaceGroup.add(fSign);

  let furnacePulse = 0;

  // -------------------------------------------------------------------------
  // Drill Rigs & Their Interactive 3D Build Pads
  // -------------------------------------------------------------------------
  const drillVisuals = {}; // id -> { machine, pad, padRingMat, labelCanvas, labelTex, auger, piston, statusRing }

  function buildDrillMesh(drill) {
    const g = new THREE.Group();
    const x = drill.side * 3.85;
    g.position.set(x, 0, drill.z);

    // Base platform
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.5), darkMetalMat);
    pad.position.y = 0.275;
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);

    // Colored ore housing
    const accentMat = new THREE.MeshStandardMaterial({
      color: drill.color,
      emissive: drill.emissive,
      roughness: 0.3,
      metalness: 0.55
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.45, 1.85), accentMat);
    body.position.set(drill.side * 0.12, 1.25, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Top dome & beacon
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.45, 8), metalMat);
    cap.position.set(drill.side * 0.12, 2.18, 0);
    cap.castShadow = true;
    g.add(cap);

    const statusRingMat = new THREE.MeshBasicMaterial({ color: drill.color });
    const statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24), statusRingMat);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.set(drill.side * 0.12, 2.48, 0);
    g.add(statusRing);

    // Spinning auger drill bit
    const auger = new THREE.Group();
    auger.position.set(-drill.side * 0.1, 1.55, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 8), darkMetalMat);
    shaft.rotation.z = Math.PI / 2;
    auger.add(shaft);
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 })
    );
    tip.rotation.z = drill.side * (Math.PI / 2);
    tip.position.x = -drill.side * 0.88;
    auger.add(tip);
    g.add(auger);

    // Mini feeder chute straight onto main conveyor belt!
    const chuteLength = 2.1;
    const chute = new THREE.Mesh(new THREE.BoxGeometry(chuteLength, 0.16, 1.05), metalMat);
    chute.position.set(-drill.side * 1.95, 0.86, 0);
    chute.rotation.z = drill.side * 0.16;
    chute.castShadow = true;
    chute.receiveShadow = true;
    g.add(chute);

    // Feeder ore vein crystal beside drill
    const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), accentMat);
    vein.position.set(drill.side * 1.38, 0.65, 0.45);
    vein.scale.set(0.85, 1.3, 0.85);
    vein.castShadow = true;
    g.add(vein);

    // Clickable hitbox to quick-upgrade or highlight drill
    body.userData = { interactType: 'drill', id: drill.id };
    interactables.push(body);

    return { group: g, auger, statusRing, body };
  }

  function buildTycoonPad(x, z, type, id, title) {
    const padGroup = new THREE.Group();
    padGroup.position.set(x, 0.08, z);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d37b });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.22, 20), darkMetalMat);
    base.position.y = 0.11;
    base.receiveShadow = true;
    padGroup.add(base);

    const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), ringMat);
    topPlate.position.y = 0.22;
    topPlate.userData = { interactType: 'pad', padType: type, id };
    padGroup.add(topPlate);
    interactables.push(topPlate);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.42, 28),
      new THREE.MeshBasicMaterial({ color: 0x22d37b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;
    padGroup.add(halo);

    // Floating sharp label sprite
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 320;
    labelCanvas.height = 128;
    const labelTex = new THREE.CanvasTexture(labelCanvas);
    labelTex.encoding = THREE.sRGBEncoding;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, transparent: true }));
    sprite.scale.set(2.8, 1.12, 1);
    sprite.position.set(0, 1.35, 0);
    sprite.userData = { interactType: 'pad', padType: type, id };
    padGroup.add(sprite);
    interactables.push(sprite);

    drawPadLabel(labelCanvas, title, '$0', false);
    worldGroup.add(padGroup);

    return { padGroup, topPlate, ringMat, haloMat: halo.material, labelCanvas, labelTex };
  }

  DRILLS.forEach(drill => {
    const built = buildDrillMesh(drill);
    worldGroup.add(built.group);
    const pad = buildTycoonPad(drill.side * 3.85, drill.z, 'drill', drill.id, drill.name.toUpperCase());
    drillVisuals[drill.id] = { ...built, ...pad };
  });

  // -------------------------------------------------------------------------
  // Processor Gates Along the Conveyor Belt
  // -------------------------------------------------------------------------
  const procVisuals = {};

  function buildProcessorMesh(proc) {
    const g = new THREE.Group();
    g.position.set(0, 0, proc.z);
    const accentMat = new THREE.MeshStandardMaterial({
      color: proc.color,
      emissive: proc.color,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.5
    });

    // Side pillars straddling the belt
    [-1.78, 1.78].forEach(px => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.95, 1.32), darkMetalMat);
      pillar.position.set(px, 1.48, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      g.add(pillar);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.38), accentMat);
      strip.position.set(px, 2.25, 0);
      g.add(strip);
    });

    // Top bridge beam
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 1.38), metalMat);
    bridge.position.set(0, 3.12, 0);
    bridge.castShadow = true;
    g.add(bridge);

    let animPart = null;

    if (proc.id === 'washer') {
      // Spinning blue roller brush
      const roller = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 2.35, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, emissive: 0x0284c7, emissiveIntensity: 0.3 })
      );
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, 1.55, 0);
      g.add(roller);
      animPart = roller;
    } else if (proc.id === 'smelter') {
      // Glowing molten ceiling & twin mini vents
      const glowBar = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.25, 0.9),
        new THREE.MeshBasicMaterial({ color: 0xff8c2b })
      );
      glowBar.position.set(0, 2.68, 0);
      g.add(glowBar);
      [-1.1, 1.1].forEach(vx => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.95, 8), darkMetalMat);
        vent.position.set(vx, 3.9, 0);
        g.add(vent);
      });
      animPart = glowBar;
    } else if (proc.id === 'laser') {
      // Sweeping cyan plasma beam
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.55, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.set(0, 1.85, 0);
      g.add(beam);
      animPart = beam;
    } else if (proc.id === 'quantum') {
      // Spinning golden gyroscope halo ring
      const gyro = new THREE.Group();
      gyro.position.set(0, 2.05, 0);
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 10, 32), accentMat);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 10, 32), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
      ringB.rotation.x = Math.PI / 2;
      gyro.add(ringA, ringB);
      g.add(gyro);
      animPart = gyro;
    }

    // Small multiplier badge floating above bridge
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 160;
    badgeCanvas.height = 64;
    const bctx = badgeCanvas.getContext('2d');
    bctx.fillStyle = 'rgba(10, 16, 26, 0.88)';
    roundRect(bctx, 6, 6, 148, 52, 18);
    bctx.fill();
    bctx.strokeStyle = proc.hex;
    bctx.lineWidth = 5;
    bctx.stroke();
    bctx.fillStyle = '#fff';
    bctx.font = '900 32px Segoe UI, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('×' + proc.mult.toFixed(1), 80, 44);
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(badgeCanvas), transparent: true }));
    badge.scale.set(1.7, 0.68, 1);
    badge.position.set(0, 4.15, 0);
    g.add(badge);

    return { group: g, animPart };
  }

  PROCESSORS.forEach(proc => {
    const built = buildProcessorMesh(proc);
    worldGroup.add(built.group);
    // Offset pad beside the belt so it never covers moving ores!
    const pad = buildTycoonPad(-2.9, proc.z, 'processor', proc.id, proc.name.toUpperCase());
    procVisuals[proc.id] = { ...built, ...pad };
  });

  // -------------------------------------------------------------------------
  // Hovering Mining Drone (visible once upgrades.drone >= 1)
  // -------------------------------------------------------------------------
  const droneGroup = new THREE.Group();
  const droneBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25 })
  );
  droneGroup.add(droneBody);
  const droneVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.2, 0.3),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  droneVisor.position.set(0, 0.04, 0.36);
  droneGroup.add(droneVisor);
  const droneRotor = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
  );
  droneRotor.rotation.x = Math.PI / 2;
  droneGroup.add(droneRotor);
  droneGroup.visible = false;
  worldGroup.add(droneGroup);

  // Laser beam line from drone to quarry
  const laserGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 3, -10),
    new THREE.Vector3(0, 2, -12)
  ]);
  const laserMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
  const droneLaser = new THREE.Line(laserGeo, laserMat);
  worldGroup.add(droneLaser);

  // -------------------------------------------------------------------------
  // 3D Stickman Miner Player + First-Person Arms & Pickaxe Viewmodel
  // -------------------------------------------------------------------------
  const STICK_DARK = 0x1b2432;
  const STICK_JOINT = 0x38bdf8;
  const stickMat = new THREE.MeshStandardMaterial({ color: STICK_DARK, roughness: 0.45, metalness: 0.25 });
  const stickJointMat = new THREE.MeshStandardMaterial({ color: STICK_JOINT, emissive: 0x0c4a6e, emissiveIntensity: 0.45, roughness: 0.25 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.85 });
  const pickBladeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x1e293b,
    emissiveIntensity: 0.25,
    metalness: 0.82,
    roughness: 0.2
  });

  function makePickaxeMesh() {
    const pg = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.92, 8), handleMat);
    shaft.position.y = 0.26;
    shaft.castShadow = true;
    pg.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 8), darkMetalMat);
    collar.position.y = 0.68;
    pg.add(collar);

    // Curved-looking dual pick blade
    const bladeCenter = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.085), pickBladeMat);
    bladeCenter.position.y = 0.7;
    bladeCenter.castShadow = true;
    pg.add(bladeCenter);

    [-1, 1].forEach(side => {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.28, 4), pickBladeMat);
      tip.position.set(side * 0.35, 0.65, 0);
      tip.rotation.z = side * -1.92;
      tip.castShadow = true;
      pg.add(tip);
    });
    return pg;
  }

  // Full 3D Stickman body (visible in TPS, Overview, and looking down in FPS)
  const stickman = new THREE.Group();
  worldGroup.add(stickman);

  const stickBody = new THREE.Group();
  stickman.add(stickBody);

  // Legs (pivot at hip y = 0.82)
  function makeStickLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.82, 0);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), stickJointMat);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.76, 8), stickMat);
    thigh.position.y = -0.4;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.26), helmetMat);
    boot.position.set(0, -0.78, -0.05);
    boot.castShadow = true;
    hip.add(j, thigh, boot);
    return hip;
  }
  const leftLeg = makeStickLeg(-1);
  const rightLeg = makeStickLeg(1);
  stickBody.add(leftLeg, rightLeg);

  // Torso (slim stick spine with chest badge)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.68, 8), stickMat);
  torso.position.y = 1.16;
  torso.castShadow = true;
  stickBody.add(torso);

  const chestCore = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), stickJointMat);
  chestCore.position.set(0, 1.24, -0.07);
  stickBody.add(chestCore);

  // Head + Miner Helmet + Glowing Lamp (hidden in FPS so you don't clip inside it)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), stickMat);
  headSphere.castShadow = true;
  headGroup.add(headSphere);
  // Eyes facing -Z (forward direction for stickman!)
  [-0.085, 0.085].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    eye.position.set(ex, 0.02, -0.21);
    headGroup.add(eye);
  });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat);
  helmet.position.y = 0.03;
  helmet.castShadow = true;
  headGroup.add(helmet);
  const helmetBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 14), helmetMat);
  helmetBrim.position.set(0, 0.06, -0.04);
  headGroup.add(helmetBrim);
  const helmetLamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.08), lampMat);
  helmetLamp.position.set(0, 0.14, -0.25);
  headGroup.add(helmetLamp);
  stickBody.add(headGroup);

  // Arms (pivot at shoulder y = 1.44)
  function makeStickArm(side, withPickaxe) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.24, 1.44, 0);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), stickJointMat);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.64, 8), stickMat);
    arm.position.y = -0.32;
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), stickJointMat);
    hand.position.y = -0.64;
    sh.add(j, arm, hand);
    if (withPickaxe) {
      const wp = makePickaxeMesh();
      wp.position.set(0, -0.62, -0.08);
      wp.rotation.set(-Math.PI / 2.2, Math.PI / 2, 0);
      sh.add(wp);
    }
    return sh;
  }
  const leftArm = makeStickArm(-1, false);
  const rightArm = makeStickArm(1, true);
  stickBody.add(leftArm, rightArm);

  // First-Person Viewmodel (attached directly to camera!)
  const fpsViewmodel = new THREE.Group();
  camera.add(fpsViewmodel);

  // FPS left stickman forearm
  const fpLeftArm = new THREE.Group();
  fpLeftArm.position.set(-0.42, -0.39, -0.58);
  const fpLeftStick = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.56, 8), stickMat);
  fpLeftStick.rotation.set(Math.PI / 2.4, 0, -0.28);
  fpLeftArm.add(fpLeftStick);
  const fpLeftHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), stickJointMat);
  fpLeftHand.position.set(0.07, 0.1, -0.24);
  fpLeftArm.add(fpLeftHand);
  fpsViewmodel.add(fpLeftArm);

  // FPS right stickman arm + chunky pickaxe!
  const fpRightPivot = new THREE.Group();
  fpRightPivot.position.set(0.42, -0.38, -0.56);
  const fpRightStick = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.58, 8), stickMat);
  fpRightStick.rotation.set(Math.PI / 2.35, 0, 0.22);
  fpRightPivot.add(fpRightStick);
  const fpRightHand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), stickJointMat);
  fpRightHand.position.set(-0.04, 0.11, -0.25);
  fpRightPivot.add(fpRightHand);
  const fpPickaxe = makePickaxeMesh();
  fpPickaxe.position.set(-0.06, 0.04, -0.34);
  fpPickaxe.rotation.set(-0.28, 1.38, 0.14);
  fpPickaxe.scale.setScalar(0.95);
  fpRightPivot.add(fpPickaxe);
  fpsViewmodel.add(fpRightPivot);

  function updatePickaxeTierVisual() {
    const lvl = state.upgrades.pickaxe;
    if (lvl >= 12) {
      pickBladeMat.color.setHex(0xc084fc);
      pickBladeMat.emissive.setHex(0x6b21a8);
      pickBladeMat.emissiveIntensity = 0.65;
    } else if (lvl >= 7) {
      pickBladeMat.color.setHex(0x38bdf8);
      pickBladeMat.emissive.setHex(0x0369a1);
      pickBladeMat.emissiveIntensity = 0.55;
    } else if (lvl >= 3) {
      pickBladeMat.color.setHex(0xfacc15);
      pickBladeMat.emissive.setHex(0x854d0e);
      pickBladeMat.emissiveIntensity = 0.45;
    } else {
      pickBladeMat.color.setHex(0xd8e2ec);
      pickBladeMat.emissive.setHex(0x1e293b);
      pickBladeMat.emissiveIntensity = 0.22;
    }
  }

  // Player physics & view state
  let viewMode = 'fps'; // 'fps' | 'tps' | 'orbit'
  let isPointerLocked = false;
  const player = {
    pos: new THREE.Vector3(2.8, 0, -7.2),
    velY: 0,
    yaw: 0.72,
    pitch: -0.06,
    grounded: true,
    walkPhase: 0,
    stepTimer: 0,
    swingTime: 0,
    swingDuration: 0.28,
    swingActive: false,
    swingHitDone: false,
    swingTarget: null
  };

  // -------------------------------------------------------------------------
  // 48 Weighted Surface Ore Nodes across the flat Minecraft-style world!
  // Tiers: Stone (Common) > Copper > Iron > Gold > Diamond > Ruby (RAINBOW!)
  // -------------------------------------------------------------------------
  const oreVeins = [];
  const sharedVeinBaseGeo = new THREE.BoxGeometry(1.45, 0.85, 1.45);
  const sharedVeinCubeGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  const sharedVeinShardGeo = new THREE.OctahedronGeometry(0.52, 0);
  const sharedVeinRingGeo = new THREE.RingGeometry(1.08, 1.28, 20);
  const sharedBeaconGeo = new THREE.CylinderGeometry(0.16, 0.48, 34, 8, 1, true);

  // One shared material per ore tier (super fast + animates ALL Ruby nodes at once!)
  const veinTierMats = {};
  const rainbowBeaconMats = [];
  DRILLS.forEach(d => {
    veinTierMats[d.id] = new THREE.MeshStandardMaterial({
      color: d.color,
      emissive: d.rainbow ? 0xff00aa : d.emissive,
      emissiveIntensity: d.rainbow ? 0.78 : (d.id === 'stone' ? 0.08 : 0.36),
      roughness: d.id === 'stone' ? 0.92 : (d.rainbow ? 0.14 : 0.28),
      metalness: d.id === 'stone' ? 0.08 : (d.rainbow ? 0.6 : 0.48),
      flatShading: true
    });
  });

  // Shared rainbow material for Ruby conveyor chunks
  const rainbowChunkMat = veinTierMats.ruby;

  const surfaceSpawnPlan = [
    { drillId: 'stone',   count: 18, maxHp: 3, respawn: 5.0 },
    { drillId: 'copper',  count: 11, maxHp: 3, respawn: 6.0 },
    { drillId: 'iron',    count: 8,  maxHp: 4, respawn: 7.5 },
    { drillId: 'gold',    count: 5,  maxHp: 4, respawn: 9.0 },
    { drillId: 'diamond', count: 4,  maxHp: 5, respawn: 12.0 },
    { drillId: 'ruby',    count: 2,  maxHp: 6, respawn: 16.0 }
  ];

  // Guarantee one easy Stone & one Copper near the factory apron so players can mine right away!
  const guaranteedSpots = [
    { drillId: 'stone', x: 11.2, z: -8.0, maxHp: 3, respawn: 5.0 },
    { drillId: 'copper', x: -11.4, z: -6.8, maxHp: 3, respawn: 6.0 }
  ];

  function createSurfaceOreNode(drill, x, z, maxHp, respawnSecs) {
    const idx = oreVeins.length;
    const vg = new THREE.Group();
    vg.position.set(x, 0, z);

    // Blocky Minecraft-style stone boulder base
    const baseRock = new THREE.Mesh(sharedVeinBaseGeo, darkRockMat);
    baseRock.position.y = 0.42;
    baseRock.rotation.y = Math.floor(Math.random() * 4) * (Math.PI / 2);
    baseRock.castShadow = true;
    baseRock.receiveShadow = true;
    baseRock.userData = { interactType: 'vein', veinIdx: idx };
    vg.add(baseRock);
    interactables.push(baseRock);

    const cluster = new THREE.Group();
    const oreMat = veinTierMats[drill.id];
    const isGem = drill.id === 'diamond' || drill.id === 'ruby';
    const oreGeo = isGem ? sharedVeinShardGeo : sharedVeinCubeGeo;

    const offsets = [
      { x: 0.0,   y: 0.92, z: 0.0,   s: isGem ? 1.05 : 1.0, rz: 0.1 },
      { x: 0.56,  y: 0.62, z: 0.42,  s: 0.72, rz: -0.35 },
      { x: -0.52, y: 0.66, z: -0.34, s: 0.76, rz: 0.3 },
      { x: 0.24,  y: 0.54, z: -0.58, s: 0.62, rz: -0.2 }
    ];
    offsets.forEach(o => {
      const m = new THREE.Mesh(oreGeo, oreMat);
      m.position.set(o.x, o.y, o.z);
      m.scale.set(o.s, o.s * (isGem ? 1.35 : 1.0), o.s);
      m.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, o.rz);
      m.castShadow = true;
      m.userData = { interactType: 'vein', veinIdx: idx };
      cluster.add(m);
      interactables.push(m);
    });
    vg.add(cluster);

    const ringMat = new THREE.MeshBasicMaterial({
      color: drill.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: drill.rainbow ? 0.75 : 0.42
    });
    const ring = new THREE.Mesh(sharedVeinRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    vg.add(ring);

    // Rainbow sky beacon beam above ultra-rare RUBY veins!
    let beacon = null;
    if (drill.rainbow) {
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xff4fd8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      beacon = new THREE.Mesh(sharedBeaconGeo, bMat);
      beacon.position.y = 17.0;
      vg.add(beacon);
      rainbowBeaconMats.push(bMat);
    }

    worldGroup.add(vg);
    placedPoints.push({ x, z });
    oreVeins.push({
      idx,
      drill,
      group: vg,
      cluster,
      ring,
      beacon,
      baseRock,
      x,
      z,
      hp: maxHp,
      maxHp,
      respawnSecs,
      respawnTimer: 0,
      shake: 0
    });
  }

  // Place guaranteed starter outcrops near factory
  guaranteedSpots.forEach(gs => {
    const drill = DRILLS.find(d => d.id === gs.drillId);
    createSurfaceOreNode(drill, gs.x, gs.z, gs.maxHp, gs.respawn);
  });

  // Scatter weighted random ore nodes across the flat world
  surfaceSpawnPlan.forEach(plan => {
    const drill = DRILLS.find(d => d.id === plan.drillId);
    const already = guaranteedSpots.filter(g => g.drillId === plan.drillId).length;
    const toPlace = Math.max(0, plan.count - already);
    for (let i = 0; i < toPlace; i++) {
      for (let attempt = 0; attempt < 35; attempt++) {
        // Rare ores prefer slightly further exploration out into the meadow!
        const minRad = drill.rainbow ? 28 : (drill.id === 'diamond' ? 22 : (drill.id === 'gold' ? 16 : 11));
        const maxRad = WORLD_HALF * 0.9;
        const r = minRad + Math.random() * (maxRad - minRad);
        const ang = Math.random() * Math.PI * 2;
        const x = Math.max(-maxRad, Math.min(maxRad, Math.cos(ang) * r));
        const z = Math.max(-maxRad, Math.min(maxRad, Math.sin(ang) * r));
        if (canPlace(x, z, drill.rainbow ? 8.5 : 5.4)) {
          createSurfaceOreNode(drill, x, z, plan.maxHp, plan.respawn);
          break;
        }
      }
    }
  });

  function setViewMode(mode) {
    viewMode = mode;
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === mode);
    });
    const isOrbit = mode === 'orbit';
    document.getElementById('orbit-presets').classList.toggle('hidden', !isOrbit);
    crosshairWrap.classList.toggle('hidden', isOrbit || !gameStarted);
    camera.fov = isOrbit ? 44 : (mode === 'tps' ? 56 : 64);
    camera.updateProjectionMatrix();
    if (isOrbit && isPointerLocked && document.exitPointerLock) {
      document.exitPointerLock();
    }
    fpsViewmodel.visible = gameStarted && mode === 'fps';
    headGroup.visible = mode !== 'fps';
    leftArm.visible = mode !== 'fps';
    rightArm.visible = mode !== 'fps';
    tooltip.classList.add('hidden');
  }

  // Sync all 3D machine/pad visibility with state
  function syncWorldVisuals(popTarget) {
    DRILLS.forEach(d => {
      const v = drillVisuals[d.id];
      const unlocked = state.drillLevels[d.id] > 0;
      const wasHidden = !v.group.visible;
      v.group.visible = unlocked;
      v.padGroup.visible = !unlocked;
      if (unlocked && (wasHidden || popTarget === d.id)) {
        v.group.scale.setScalar(0.15);
        animatedPopups.push({ obj: v.group, t: 0 });
      }
      if (!unlocked) {
        const cost = drillCost(d);
        const afford = state.cash >= cost;
        v.ringMat.color.setHex(afford ? 0x22d37b : 0x64748b);
        v.haloMat.color.setHex(afford ? 0x22d37b : 0x94a3b8);
        drawPadLabel(v.labelCanvas, d.name.toUpperCase(), formatMoney(cost), afford);
        v.labelTex.needsUpdate = true;
      }
    });

    PROCESSORS.forEach(p => {
      const v = procVisuals[p.id];
      const owned = !!state.processors[p.id];
      const wasHidden = !v.group.visible;
      v.group.visible = owned;
      v.padGroup.visible = !owned;
      if (owned && (wasHidden || popTarget === p.id)) {
        v.group.scale.setScalar(0.15);
        animatedPopups.push({ obj: v.group, t: 0 });
      }
      if (!owned) {
        const afford = state.cash >= p.cost;
        v.ringMat.color.setHex(afford ? 0x22d37b : 0x64748b);
        v.haloMat.color.setHex(afford ? 0x22d37b : 0x94a3b8);
        drawPadLabel(v.labelCanvas, p.name.toUpperCase(), formatMoney(p.cost), afford);
        v.labelTex.needsUpdate = true;
      }
    });

    droneGroup.visible = state.upgrades.drone > 0;
    updatePickaxeTierVisual();
  }

  // =========================================================================
  // 7. ORE CHUNK SIMULATION & PARTICLE EFFECTS
  // =========================================================================
  const rawOreGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const ingotGeo = new THREE.BoxGeometry(0.46, 0.24, 0.66);
  const crystalGeo = new THREE.OctahedronGeometry(0.36, 0);
  const auraRingGeo = new THREE.TorusGeometry(0.44, 0.04, 6, 16);

  const activeOres = [];
  const particles = [];
  const smokePuffs = [];
  const particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const smokeGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.62, roughness: 1, flatShading: true });
  const particleMatCache = {};

  function getParticleMat(colorHex) {
    if (!particleMatCache[colorHex]) {
      particleMatCache[colorHex] = new THREE.MeshBasicMaterial({ color: colorHex });
    }
    return particleMatCache[colorHex];
  }

  function spawnParticles(pos, colorHex, count, speed) {
    const n = count || 8;
    const mat = getParticleMat(colorHex);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(particleGeo, mat);
      m.position.copy(pos);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.8 + Math.random() * 1.4) * (speed || 2.8);
      worldGroup.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 3.2,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.28
      });
    }
  }

  function spawnSmoke(x, y, z) {
    const m = new THREE.Mesh(smokeGeo, smokeMat);
    m.position.set(x, y, z);
    m.scale.setScalar(0.55);
    worldGroup.add(m);
    smokePuffs.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 0.35 + 0.18,
      vy: 1.15 + Math.random() * 0.4,
      vz: (Math.random() - 0.5) * 0.25,
      life: 0,
      maxLife: 2.2 + Math.random() * 0.6
    });
  }

  function spawnOreChunk(drill, startX, startZ, bonusMult, isCrit) {
    if (activeOres.length >= MAX_ACTIVE_ORES) {
      // If saturated, instant-sell so player never loses value!
      if (gameStarted) {
        const val = Math.round(drillValue(drill) * processorTotalMult() * prestigeMult() * (bonusMult || 1) * (isCrit ? 3 : 1));
        recordIncome(val);
        state.oresSold++;
      }
      return;
    }

    const baseVal = drillValue(drill) * (bonusMult || 1);
    const crit = isCrit !== undefined ? isCrit : (Math.random() < critChance());
    const mat = drill.rainbow ? rainbowChunkMat : new THREE.MeshStandardMaterial({
      color: crit ? 0xffe066 : drill.color,
      emissive: crit ? 0xff9900 : drill.emissive,
      emissiveIntensity: crit ? 0.55 : 0.22,
      roughness: 0.42,
      metalness: 0.45,
      flatShading: true
    });

    const group = new THREE.Group();
    const core = new THREE.Mesh(rawOreGeo, mat);
    core.castShadow = true;
    group.add(core);

    const startY = Math.abs(startX) > 0.6 ? 1.12 : BELT_TOP_Y + 0.34;
    group.position.set(startX, startY, startZ);
    worldGroup.add(group);

    activeOres.push({
      group,
      core,
      mat,
      sharedMat: !!drill.rainbow,
      value: baseVal * (crit ? 3 : 1),
      isCrit: crit,
      laneOffset: (Math.random() - 0.5) * 0.9,
      stage: 0, // 0 raw, 1 washed, 2 ingot, 3 crystal, 4 quantum
      aura: null,
      phase: Math.random() * Math.PI * 2,
      fromSide: Math.abs(startX) > 0.55
    });
  }

  function applyProcessorToOre(ore, proc) {
    ore.value *= proc.mult;
    ore.stage = proc.stage;
    if (proc.stage === 1) {
      // Washed: brighter, smoother, glossier
      ore.mat.roughness = 0.2;
      ore.mat.emissiveIntensity = 0.35;
      ore.group.scale.setScalar(1.08);
    } else if (proc.stage === 2) {
      // Smelter: sleek glowing ingot bar!
      ore.core.geometry = ingotGeo;
      ore.mat.metalness = 0.82;
      ore.mat.roughness = 0.18;
      ore.mat.emissiveIntensity = 0.5;
      ore.group.scale.setScalar(1.12);
    } else if (proc.stage === 3) {
      // Laser Refiner: sharp radiant crystal!
      ore.core.geometry = crystalGeo;
      ore.mat.emissiveIntensity = 0.7;
      ore.group.scale.setScalar(1.22);
    } else if (proc.stage === 4) {
      // Quantum Polisher: golden orbiting halo!
      if (!ore.aura) {
        ore.aura = new THREE.Mesh(
          auraRingGeo,
          new THREE.MeshBasicMaterial({ color: 0xffe066 })
        );
        ore.aura.rotation.x = Math.PI / 2;
        ore.group.add(ore.aura);
      }
      ore.group.scale.setScalar(1.3);
    }
    spawnParticles(ore.group.position, proc.color, 4, 1.8);
  }

  // =========================================================================
  // 8. PROJECTED FLOATING POPUPS & TOASTS
  // =========================================================================
  const popupLayer = document.getElementById('popup-layer');
  const toastContainer = document.getElementById('toast-container');
  const floatingPopups = [];
  const projVec = new THREE.Vector3();

  function spawnPopup(worldPos, text, kind, color) {
    const el = document.createElement('div');
    el.className = 'float-pop' + (kind ? ' ' + kind : '');
    el.textContent = text;
    if (color) el.style.color = color;
    popupLayer.appendChild(el);
    floatingPopups.push({
      el,
      pos: worldPos.clone(),
      vy: kind === 'crit' ? 2.4 : 1.7,
      life: 0,
      maxLife: kind === 'crit' ? 1.15 : 0.9
    });
  }

  function showToast(message) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = message;
    toastContainer.appendChild(t);
    setTimeout(() => {
      t.classList.add('fade-out');
      setTimeout(() => t.remove(), 380);
    }, 2600);
  }

  // =========================================================================
  // 9. PLAYER ACTIONS (MINE, BUY, UPGRADE, REBIRTH)
  // =========================================================================
  function dismissHint() {
    if (!state.hintDismissed) {
      state.hintDismissed = true;
      const hint = document.getElementById('hint-pill');
      if (hint) hint.classList.add('faded');
    }
  }

  function mineQuarry(fromDrone) {
    if (!fromDrone) {
      dismissHint();
      combo = Math.min(2.0, combo + 0.08);
      comboTimer = 1.65;
    }
    const isCrit = Math.random() < critChance();
    const earned = Math.round(pickaxeValue() * (fromDrone ? 1 : combo) * (isCrit ? 3 : 1));
    recordIncome(earned);

    quarryBounce = 1.0;
    if (isCrit && !fromDrone) screenShake = Math.max(screenShake, 0.22);

    const burstPos = new THREE.Vector3(0, 2.35, -11.9);
    spawnParticles(burstPos, isCrit ? 0xffe066 : 0x38bdf8, isCrit ? 16 : 9, isCrit ? 4.4 : 3.0);
    spawnPopup(
      new THREE.Vector3((Math.random() - 0.5) * 1.4, 3.3, -11.8),
      (isCrit ? 'CRIT! +' : '+') + formatMoney(earned),
      isCrit ? 'crit' : '',
      isCrit ? '#ffe066' : '#7dd3fc'
    );

    // Spawn a physical bonus ore chunk onto the conveyor belt from highest unlocked drill!
    let highestDrill = DRILLS[0];
    for (const d of DRILLS) {
      if (state.drillLevels[d.id] > 0) highestDrill = d;
    }
    spawnOreChunk(highestDrill, (Math.random() - 0.5) * 0.6, -9.85, 0.6, isCrit);

    if (!fromDrone) sfxMine(isCrit);
    updateHUD();
  }

  function strikeVein(vein) {
    if (!vein || vein.respawnTimer > 0) return;
    dismissHint();
    combo = Math.min(2.0, combo + 0.09);
    comboTimer = 1.8;

    const isCrit = Math.random() < critChance();
    vein.hp -= 1;
    vein.shake = 1.0;

    const baseHitVal = Math.max(pickaxeValue(), Math.round(vein.drill.baseValue * 0.7 * prestigeMult()));
    const broke = vein.hp <= 0;
    const reward = Math.round(baseHitVal * combo * (isCrit ? 3 : 1) * (broke ? 2.6 : 1));
    recordIncome(reward);

    const hitPos = new THREE.Vector3(vein.x, 1.35, vein.z);
    spawnParticles(hitPos, isCrit ? 0xffe066 : vein.drill.color, broke ? 22 : 10, broke ? 4.8 : 3.2);
    spawnPopup(
      new THREE.Vector3(vein.x, 2.25, vein.z),
      broke ? `SHATTER! +${formatMoney(reward)}` : (isCrit ? `CRIT! +${formatMoney(reward)}` : `+${formatMoney(reward)}`),
      (broke || isCrit) ? 'crit' : '',
      isCrit ? '#ffe066' : vein.drill.hex
    );

    // Launch a real bonus ore chunk straight onto the conveyor belt!
    spawnOreChunk(vein.drill, (Math.random() - 0.5) * 0.5, -9.85, broke ? 1.5 : 0.7, isCrit);

    if (broke) {
      sfxVeinBreak();
      screenShake = Math.max(screenShake, vein.drill.rainbow ? 0.36 : 0.24);
      vein.respawnTimer = vein.respawnSecs || 6.0;
      vein.cluster.visible = false;
      if (vein.beacon) vein.beacon.visible = false;
      vein.ring.material.opacity = 0.14;
      if (vein.drill.rainbow) {
        showToast(`🌈 SHATTERED RAINBOW RUBY! +${formatMoney(reward)}`);
      }
    } else {
      sfxMine(isCrit);
      screenShake = Math.max(screenShake, isCrit ? 0.16 : 0.06);
      const shrink = 0.6 + 0.4 * (vein.hp / vein.maxHp);
      vein.cluster.scale.setScalar(shrink);
    }
    updateHUD();
  }

  function triggerPickaxeSwing(targetHit) {
    if (player.swingActive && player.swingTime < player.swingDuration * 0.45) return;
    player.swingActive = true;
    player.swingTime = 0;
    player.swingHitDone = false;
    player.swingTarget = targetHit || null;
    if (!targetHit) sfxSwing();
  }

  function buyOrUpgradeDrill(id) {
    const drill = DRILLS.find(d => d.id === id);
    if (!drill) return false;
    const cost = drillCost(drill);
    if (state.cash < cost) return false;

    const wasLocked = state.drillLevels[id] === 0;
    state.cash -= cost;
    state.drillLevels[id] += 1;
    drillTimers[id] = 0.2;

    const pos = new THREE.Vector3(drill.side * 3.85, 1.4, drill.z);
    spawnParticles(pos, drill.color, wasLocked ? 22 : 10, wasLocked ? 4.2 : 2.8);
    spawnPopup(
      pos.clone().add(new THREE.Vector3(0, 1.4, 0)),
      wasLocked ? drill.name.toUpperCase() + '!' : 'LV ' + state.drillLevels[id],
      'build'
    );

    if (wasLocked) {
      sfxBuild();
      showToast(`Unlocked ${drill.name}! (${drill.oreName} ore)`);
      dismissHint();
    } else {
      sfxUpgrade();
    }

    syncWorldVisuals(wasLocked ? id : null);
    renderDock();
    updateHUD();
    saveState();
    return true;
  }

  function buyProcessor(id) {
    const proc = PROCESSORS.find(p => p.id === id);
    if (!proc || state.processors[id]) return false;
    if (state.cash < proc.cost) return false;

    state.cash -= proc.cost;
    state.processors[id] = true;

    const pos = new THREE.Vector3(0, 2.2, proc.z);
    spawnParticles(pos, proc.color, 26, 4.6);
    spawnPopup(pos.clone().add(new THREE.Vector3(0, 1.6, 0)), proc.name.toUpperCase() + ' ×' + proc.mult, 'build');
    sfxBuild();
    showToast(`Built ${proc.name}! Every ore now gets ×${proc.mult}`);
    dismissHint();

    syncWorldVisuals(id);
    renderDock();
    updateHUD();
    saveState();
    return true;
  }

  function buyUpgrade(id) {
    const upg = UPGRADES.find(u => u.id === id);
    if (!upg) return false;
    if (state.upgrades[id] >= upg.maxLevel) return false;
    const cost = upgradeCost(upg);
    if (state.cash < cost) return false;

    state.cash -= cost;
    state.upgrades[id] += 1;
    sfxUpgrade();

    if (id === 'drone' && state.upgrades.drone === 1) {
      showToast('Mining Drone deployed! Auto-mining quarry.');
    }

    syncWorldVisuals();
    renderDock();
    updateHUD();
    saveState();
    return true;
  }

  function performRebirth() {
    if (!canRebirth()) return;
    state.rebirths += 1;
    state.cash = 20;
    state.oresSold = 0;
    DRILLS.forEach(d => { state.drillLevels[d.id] = d.id === 'stone' ? 1 : 0; });
    PROCESSORS.forEach(p => { state.processors[p.id] = false; });
    UPGRADES.forEach(u => { state.upgrades[u.id] = 0; });

    // Clear active ores from scene
    while (activeOres.length) {
      const o = activeOres.pop();
      worldGroup.remove(o.group);
    }
    incomeSamples = [];
    lastAffordHash = '';

    sfxRebirth();
    screenShake = 0.35;
    spawnParticles(new THREE.Vector3(0, 2.5, 0), 0xffe066, 40, 6.2);
    showToast(`★ Rebirthed! Permanent multiplier is now ×${prestigeMult()}`);
    document.getElementById('rebirth-modal').classList.add('hidden');

    syncWorldVisuals();
    renderDock();
    updateHUD();
    saveState();
  }

  function resetAllProgress() {
    localStorage.removeItem(SAVE_KEY);
    state = defaultState();
    while (activeOres.length) {
      const o = activeOres.pop();
      worldGroup.remove(o.group);
    }
    incomeSamples = [];
    lastAffordHash = '';
    document.getElementById('reset-modal').classList.add('hidden');
    showToast('Progress reset.');
    syncWorldVisuals();
    renderDock();
    updateHUD();
  }

  // =========================================================================
  // 10. UI & HUD RENDERING
  // =========================================================================
  const elCash = document.getElementById('stat-cash');
  const elRate = document.getElementById('stat-rate');
  const elOres = document.getElementById('stat-ores');
  const elMult = document.getElementById('stat-mult');
  const elComboPill = document.getElementById('combo-pill');
  const elCombo = document.getElementById('stat-combo');
  const elMineTag = document.getElementById('mine-power-tag');
  const elRebirthBtn = document.getElementById('btn-rebirth');
  const elRebirthLabel = document.getElementById('rebirth-btn-label');
  const elDockCards = document.getElementById('dock-cards');

  let lastAffordHash = '';

  function countAffordable() {
    let d = 0, p = 0, u = 0;
    DRILLS.forEach(item => { if (state.cash >= drillCost(item)) d++; });
    PROCESSORS.forEach(item => { if (!state.processors[item.id] && state.cash >= item.cost) p++; });
    UPGRADES.forEach(item => { if (state.upgrades[item.id] < item.maxLevel && state.cash >= upgradeCost(item)) u++; });
    return { d, p, u };
  }

  function updateHUD() {
    elCash.textContent = formatMoney(state.cash);
    elRate.textContent = '+' + formatMoney(getIncomeRate()) + '/s';
    elOres.textContent = formatInt(state.oresSold);
    elMult.textContent = '×' + prestigeMult();
    elMineTag.textContent = '+' + formatMoney(pickaxeValue());

    if (combo > 1.05) {
      elComboPill.style.display = 'inline-flex';
      elCombo.textContent = '×' + combo.toFixed(1);
    } else {
      elComboPill.style.display = 'none';
    }

    const readyRb = canRebirth();
    elRebirthBtn.classList.toggle('ready', readyRb);
    elRebirthLabel.textContent = readyRb ? 'REBIRTH!' : formatMoney(rebirthGoal());

    const counts = countAffordable();
    document.getElementById('badge-drills').textContent = counts.d || '';
    document.getElementById('badge-processors').textContent = counts.p || '';
    document.getElementById('badge-upgrades').textContent = counts.u || '';

    // Refresh dock cards & 3D pads only when affordability state changes
    const hash = [
      activeTab,
      state.cash >= rebirthGoal() ? 1 : 0,
      ...DRILLS.map(d => state.drillLevels[d.id] + ':' + (state.cash >= drillCost(d) ? 1 : 0)),
      ...PROCESSORS.map(p => (state.processors[p.id] ? 'Y' : (state.cash >= p.cost ? 'A' : 'N'))),
      ...UPGRADES.map(u => state.upgrades[u.id] + ':' + (state.cash >= upgradeCost(u) ? 1 : 0))
    ].join('|');

    if (hash !== lastAffordHash) {
      lastAffordHash = hash;
      renderDock();
      syncWorldVisuals();
    }
  }

  function renderDock() {
    elDockCards.innerHTML = '';

    if (activeTab === 'drills') {
      DRILLS.forEach(d => {
        const lvl = state.drillLevels[d.id];
        const cost = drillCost(d);
        const afford = state.cash >= cost;
        const card = document.createElement('button');
        card.className = 'shop-card' + (afford ? ' affordable' : '') + (lvl > 0 ? ' owned' : '');
        const val = drillValue(d);
        const interval = drillInterval(d).toFixed(1);
        card.innerHTML = `
          <div class="card-top">
            <span class="card-swatch${d.rainbow ? ' rainbow-swatch' : ''}" style="background:${d.hex};color:${d.hex}"></span>
            <span class="card-name">${d.name}</span>
            <span class="card-lvl">${lvl > 0 ? 'Lv ' + lvl : (d.rainbow ? '🌈' : 'NEW')}</span>
          </div>
          <div class="card-info">${d.rarity} · ${formatMoney(val)} · ${interval}s</div>
          <div class="card-price">${lvl === 0 ? 'BUY ' : 'UP '}${formatMoney(cost)}</div>
        `;
        card.addEventListener('click', () => buyOrUpgradeDrill(d.id));
        elDockCards.appendChild(card);
      });
    } else if (activeTab === 'processors') {
      PROCESSORS.forEach(p => {
        const owned = !!state.processors[p.id];
        const afford = !owned && state.cash >= p.cost;
        const card = document.createElement('button');
        card.className = 'shop-card' + (afford ? ' affordable' : '') + (owned ? ' maxed' : '');
        card.innerHTML = `
          <div class="card-top">
            <span class="card-swatch" style="background:${p.hex};color:${p.hex}"></span>
            <span class="card-name">${p.name}</span>
            <span class="card-lvl">×${p.mult}</span>
          </div>
          <div class="card-info">${p.desc}</div>
          <div class="card-price">${owned ? 'ACTIVE ✓' : 'BUILD ' + formatMoney(p.cost)}</div>
        `;
        if (!owned) card.addEventListener('click', () => buyProcessor(p.id));
        elDockCards.appendChild(card);
      });
    } else if (activeTab === 'upgrades') {
      UPGRADES.forEach(u => {
        const lvl = state.upgrades[u.id];
        const maxed = lvl >= u.maxLevel;
        const cost = maxed ? 0 : upgradeCost(u);
        const afford = !maxed && state.cash >= cost;
        const card = document.createElement('button');
        card.className = 'shop-card' + (afford ? ' affordable' : '') + (maxed ? ' maxed' : '');
        card.innerHTML = `
          <div class="card-top">
            <span class="card-swatch" style="background:${u.hex};color:${u.hex}"></span>
            <span class="card-name">${u.name}</span>
            <span class="card-lvl">${lvl}/${u.maxLevel}</span>
          </div>
          <div class="card-info">${u.desc}</div>
          <div class="card-price">${maxed ? 'MAXED ★' : 'BUY ' + formatMoney(cost)}</div>
        `;
        if (!maxed) card.addEventListener('click', () => buyUpgrade(u.id));
        elDockCards.appendChild(card);
      });
    }
  }

  // =========================================================================
  // 11. INPUT, RAYCASTING & CAMERA CONTROLS
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tooltip = document.getElementById('world-tooltip');
  const ttTitle = document.getElementById('tt-title');
  const ttDesc = document.getElementById('tt-desc');
  const ttCost = document.getElementById('tt-cost');

  const crosshairWrap = document.getElementById('crosshair-wrap');
  const crosshairEl = document.getElementById('crosshair');
  const aimPrompt = document.getElementById('aim-prompt');
  const pointerLockBtn = document.getElementById('btn-pointer-lock');

  let isDragging = false;
  let dragDistance = 0;
  let lastX = 0, lastY = 0;
  const keys = {};

  function getInteractiveHit(clientX, clientY, maxDist) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactables, false);
    for (const h of hits) {
      if (maxDist && h.distance > maxDist) continue;
      let node = h.object;
      let vis = true;
      while (node) {
        if (!node.visible) { vis = false; break; }
        node = node.parent;
      }
      if (vis) return h.object;
    }
    return null;
  }

  function getCrosshairHit() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const reach = viewMode === 'tps' ? 12.5 : 8.8;
    const hits = raycaster.intersectObjects(interactables, false);
    for (const h of hits) {
      if (h.distance > reach) continue;
      let node = h.object;
      let vis = true;
      while (node) {
        if (!node.visible) { vis = false; break; }
        node = node.parent;
      }
      if (vis) return h.object;
    }
    return null;
  }

  function handleTargetAction(hit) {
    if (!hit) {
      if (viewMode !== 'orbit') triggerPickaxeSwing(null);
      return;
    }
    const d = hit.userData;
    if (d.interactType === 'quarry') {
      if (viewMode !== 'orbit') triggerPickaxeSwing(hit);
      else mineQuarry(false);
    } else if (d.interactType === 'vein') {
      const vein = oreVeins[d.veinIdx];
      if (vein && vein.respawnTimer <= 0) {
        if (viewMode !== 'orbit') triggerPickaxeSwing(hit);
        else strikeVein(vein);
      }
    } else if (d.interactType === 'pad') {
      if (d.padType === 'drill') buyOrUpgradeDrill(d.id);
      else if (d.padType === 'processor') buyProcessor(d.id);
    } else if (d.interactType === 'drill') {
      buyOrUpgradeDrill(d.id);
    }
  }

  function getPromptForHit(hit) {
    if (!hit) return null;
    const d = hit.userData;
    if (d.interactType === 'quarry') {
      return { text: `⛏ Quarry Crystal — Click (+${formatMoney(pickaxeValue())})`, ok: true };
    }
    if (d.interactType === 'vein') {
      const v = oreVeins[d.veinIdx];
      if (!v || v.respawnTimer > 0) return null;
      const icon = v.drill.rainbow ? '🌈' : '⛏';
      return { text: `${icon} ${v.drill.oreName} [${v.drill.rarity}] · HP ${v.hp}/${v.maxHp}`, ok: true };
    }
    if (d.interactType === 'pad' && d.padType === 'drill') {
      const drill = DRILLS.find(x => x.id === d.id);
      const cost = drillCost(drill);
      return { text: `Build ${drill.name} — ${formatMoney(cost)} [Click / E]`, ok: state.cash >= cost };
    }
    if (d.interactType === 'pad' && d.padType === 'processor') {
      const proc = PROCESSORS.find(x => x.id === d.id);
      return { text: `Build ${proc.name} (×${proc.mult}) — ${formatMoney(proc.cost)} [Click / E]`, ok: state.cash >= proc.cost };
    }
    if (d.interactType === 'drill') {
      const drill = DRILLS.find(x => x.id === d.id);
      const cost = drillCost(drill);
      return { text: `Upgrade ${drill.name} Lv ${state.drillLevels[d.id]} — ${formatMoney(cost)} [E]`, ok: state.cash >= cost };
    }
    return null;
  }

  function togglePointerLock() {
    if (viewMode === 'orbit') {
      setViewMode('fps');
    }
    if (document.pointerLockElement === canvas) {
      if (document.exitPointerLock) document.exitPointerLock();
    } else if (canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (err) {}
    }
  }

  document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === canvas;
    pointerLockBtn.classList.toggle('locked', isPointerLocked);
    pointerLockBtn.textContent = isPointerLocked ? 'Unlocked (Esc)' : 'Mouse Look';
    if (isPointerLocked) {
      tooltip.classList.add('hidden');
      showToast('FPS Mouse Look ON — Move mouse to aim, Click to mine, Esc to unlock.');
    }
  });

  canvas.addEventListener('pointerdown', e => {
    if (!gameStarted) return;
    if (isPointerLocked) {
      if (e.button === 0) handleTargetAction(getCrosshairHit());
      return;
    }
    isDragging = true;
    dragDistance = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (!gameStarted) return;

    // Smooth FPS / TPS look when pointer locked!
    if (isPointerLocked && viewMode !== 'orbit') {
      player.yaw -= e.movementX * 0.0026;
      player.pitch = Math.max(-1.22, Math.min(1.08, player.pitch - e.movementY * 0.0024));
      return;
    }

    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX;
      lastY = e.clientY;

      if (viewMode !== 'orbit') {
        // Effortless drag-to-look without pointer lock!
        player.yaw -= dx * 0.0052;
        player.pitch = Math.max(-1.22, Math.min(1.08, player.pitch - dy * 0.0046));
      } else if (e.buttons === 2) {
        // Right-drag pan in overview mode
        const right = new THREE.Vector3();
        camera.getWorldDirection(right);
        right.y = 0;
        right.normalize();
        const side = new THREE.Vector3().crossVectors(right, new THREE.Vector3(0, 1, 0)).normalize();
        camState.goalTarget.addScaledVector(side, -dx * 0.03);
        camState.goalTarget.addScaledVector(right, dy * 0.03);
        camState.goalTarget.x = Math.max(-11, Math.min(11, camState.goalTarget.x));
        camState.goalTarget.z = Math.max(-13, Math.min(13, camState.goalTarget.z));
      } else {
        camState.goalTheta -= dx * 0.0068;
        camState.goalPhi = Math.max(0.32, Math.min(1.38, camState.goalPhi - dy * 0.0058));
      }
      tooltip.classList.add('hidden');
      return;
    }

    // Hover raycast for cursor & tooltip (only in orbit mode or free cursor)
    const hit = viewMode === 'orbit' ? getInteractiveHit(e.clientX, e.clientY) : null;
    if (hit) {
      canvas.classList.add('pointer-hover');
      const d = hit.userData;
      if (d.interactType === 'quarry') {
        ttTitle.textContent = '⛏ Quarry Crystal Core';
        ttDesc.textContent = 'Click to strike & spawn bonus ore';
        ttCost.textContent = '+' + formatMoney(pickaxeValue()) + ' / click';
        ttCost.className = 'tt-cost';
      } else if (d.interactType === 'vein') {
        const vein = oreVeins[d.veinIdx];
        ttTitle.textContent = `${vein.drill.rainbow ? '🌈' : '⛏'} ${vein.drill.oreName} [${vein.drill.rarity}]`;
        ttDesc.textContent = `HP ${vein.hp}/${vein.maxHp} · Breaks for bonus ore!`;
        ttCost.textContent = 'Click to mine';
        ttCost.className = 'tt-cost';
      } else if (d.interactType === 'pad' && d.padType === 'drill') {
        const drill = DRILLS.find(x => x.id === d.id);
        const cost = drillCost(drill);
        ttTitle.textContent = 'Build ' + drill.name;
        ttDesc.textContent = `Spawns ${formatMoney(drill.baseValue)} ${drill.oreName} ore`;
        ttCost.textContent = 'Cost: ' + formatMoney(cost);
        ttCost.className = 'tt-cost' + (state.cash < cost ? ' unaffordable' : '');
      } else if (d.interactType === 'pad' && d.padType === 'processor') {
        const proc = PROCESSORS.find(x => x.id === d.id);
        ttTitle.textContent = 'Build ' + proc.name;
        ttDesc.textContent = proc.desc;
        ttCost.textContent = 'Cost: ' + formatMoney(proc.cost);
        ttCost.className = 'tt-cost' + (state.cash < proc.cost ? ' unaffordable' : '');
      } else if (d.interactType === 'drill') {
        const drill = DRILLS.find(x => x.id === d.id);
        const cost = drillCost(drill);
        ttTitle.textContent = `${drill.name} (Lv ${state.drillLevels[d.id]})`;
        ttDesc.textContent = 'Click to upgrade output & speed';
        ttCost.textContent = 'Upgrade: ' + formatMoney(cost);
        ttCost.className = 'tt-cost' + (state.cash < cost ? ' unaffordable' : '');
      }
      tooltip.style.left = e.clientX + 'px';
      tooltip.style.top = e.clientY + 'px';
      tooltip.classList.remove('hidden');
    } else {
      canvas.classList.remove('pointer-hover');
      tooltip.classList.add('hidden');
    }
  });

  canvas.addEventListener('pointerup', e => {
    if (!gameStarted || isPointerLocked) return;
    isDragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (dragDistance < 8 && e.button === 0) {
      if (viewMode === 'orbit') {
        handleTargetAction(getInteractiveHit(e.clientX, e.clientY));
      } else {
        // Prefer exact crosshair target; fallback to cursor click target!
        const target = getInteractiveHit(e.clientX, e.clientY, 12.5) || getCrosshairHit();
        handleTargetAction(target);
      }
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  canvas.addEventListener('wheel', e => {
    if (!gameStarted) return;
    e.preventDefault();
    camState.goalRadius = Math.max(10.5, Math.min(88, camState.goalRadius + e.deltaY * 0.026));
  }, { passive: false });

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!gameStarted) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (viewMode !== 'orbit') {
        if (player.grounded) {
          player.velY = 8.4;
          player.grounded = false;
          sfxJump();
          spawnParticles(new THREE.Vector3(player.pos.x, 0.12, player.pos.z), 0xe2e8f0, 5, 1.8);
        }
      } else {
        mineQuarry(false);
      }
    } else if (e.code === 'KeyV') {
      const next = viewMode === 'fps' ? 'tps' : (viewMode === 'tps' ? 'orbit' : 'fps');
      setViewMode(next);
      showToast(next === 'fps' ? '1st-Person Stickman View' : (next === 'tps' ? '3rd-Person Stickman View' : 'Island Overview'));
    } else if (e.code === 'KeyF') {
      if (viewMode !== 'orbit') handleTargetAction(getCrosshairHit());
      else mineQuarry(false);
    } else if (e.code === 'KeyL') {
      togglePointerLock();
    } else if (e.code === 'KeyH') {
      player.pos.set(2.8, 0, -7.2);
      player.velY = 0;
      player.yaw = 0.72;
      player.pitch = -0.06;
      showToast('Returned to Factory!');
    } else if (e.code === 'KeyE' && viewMode !== 'orbit') {
      const hit = getCrosshairHit();
      if (hit) handleTargetAction(hit);
      else {
        // Check nearest unlocked pad within 3.6 units
        for (const d of DRILLS) {
          if (state.drillLevels[d.id] === 0 && Math.hypot(player.pos.x - d.side * 3.85, player.pos.z - d.z) < 3.8) {
            buyOrUpgradeDrill(d.id);
            break;
          }
        }
        for (const p of PROCESSORS) {
          if (!state.processors[p.id] && Math.hypot(player.pos.x + 2.9, player.pos.z - p.z) < 3.8) {
            buyProcessor(p.id);
            break;
          }
        }
      }
    } else if (e.code === 'Digit1' && viewMode === 'orbit') applyCameraPreset('overview');
    else if (e.code === 'Digit2' && viewMode === 'orbit') applyCameraPreset('quarry');
    else if (e.code === 'Digit3' && viewMode === 'orbit') applyCameraPreset('belt');
    else if (e.code === 'Digit4' && viewMode === 'orbit') applyCameraPreset('furnace');
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // UI Button Wiring
  if (localStorage.getItem(SAVE_KEY)) {
    document.getElementById('btn-play-label').textContent = 'CONTINUE';
  }
  document.getElementById('btn-play').addEventListener('click', () => {
    ensureAudio();
    gameStarted = true;
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    if (state.hintDismissed) {
      document.getElementById('hint-pill').classList.add('faded');
    }
    setViewMode('fps');
    syncWorldVisuals();
    renderDock();
    updateHUD();
  });

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view));
  });

  pointerLockBtn.addEventListener('click', togglePointerLock);

  document.querySelectorAll('.cam-btn').forEach(btn => {
    btn.addEventListener('click', () => applyCameraPreset(btn.dataset.cam));
  });

  document.querySelectorAll('.dock-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      document.querySelectorAll('.dock-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelector('.dock-shell').classList.remove('collapsed');
      renderDock();
    });
  });

  document.getElementById('btn-dock-toggle').addEventListener('click', () => {
    const shell = document.querySelector('.dock-shell');
    shell.classList.toggle('collapsed');
    document.getElementById('btn-dock-toggle').textContent = shell.classList.contains('collapsed') ? '▴' : '▾';
  });

  document.getElementById('btn-mine-quick').addEventListener('click', () => {
    if (viewMode !== 'orbit') handleTargetAction(getCrosshairHit());
    else mineQuarry(false);
  });

  const soundBtn = document.getElementById('btn-sound');
  soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
  soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    saveState();
  });

  // Rebirth modal
  document.getElementById('btn-rebirth').addEventListener('click', () => {
    document.getElementById('rb-lifetime').textContent = formatMoney(state.lifetime);
    document.getElementById('rb-goal').textContent = formatMoney(rebirthGoal());
    document.getElementById('rb-cur-mult').textContent = '×' + prestigeMult();
    document.getElementById('rb-next-mult').textContent = '×' + (prestigeMult() + 1);
    document.getElementById('btn-rb-confirm').disabled = !canRebirth();
    document.getElementById('rebirth-modal').classList.remove('hidden');
  });
  document.getElementById('btn-rb-cancel').addEventListener('click', () => {
    document.getElementById('rebirth-modal').classList.add('hidden');
  });
  document.getElementById('btn-rb-confirm').addEventListener('click', performRebirth);

  // Reset modal
  document.getElementById('btn-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.remove('hidden');
  });
  document.getElementById('btn-reset-cancel').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.add('hidden');
  });
  document.getElementById('btn-reset-confirm').addEventListener('click', resetAllProgress);

  // =========================================================================
  // 12. MAIN SIMULATION & RENDER LOOP
  // =========================================================================
  syncWorldVisuals();
  renderDock();
  updateHUD();

  let prevTime = performance.now();
  let saveTimer = 0;
  let hudTimer = 0;
  let smokeTimer = 0;
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    elapsed += dt;

    // Auto-save every 8s
    saveTimer += dt;
    if (saveTimer > 8) {
      saveTimer = 0;
      if (gameStarted) saveState();
    }

    // Chimney smoke puffs
    smokeTimer += dt;
    if (smokeTimer > 0.55) {
      smokeTimer = 0;
      const side = Math.random() > 0.5 ? 1.15 : -1.15;
      spawnSmoke(side, 5.45, 11.5);
    }

    // Combo decay
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1.0;
    }

    // Scroll conveyor texture forward toward the furnace (+Z)
    const spd = beltSpeed();
    beltTexture.offset.y += spd * dt * 0.42;

    // Drill timers & auger animations
    DRILLS.forEach(d => {
      const lvl = state.drillLevels[d.id];
      const v = drillVisuals[d.id];
      if (lvl > 0) {
        v.auger.rotation.x += dt * (4.5 + lvl * 0.45);
        v.statusRing.rotation.z += dt * 1.8;
        drillTimers[d.id] -= dt;
        if (drillTimers[d.id] <= 0) {
          drillTimers[d.id] = drillInterval(d);
          spawnOreChunk(d, d.side * 2.55, d.z, 1);
        }
      } else {
        // Gentle floating pulse on build pad
        v.padGroup.position.y = 0.08 + Math.sin(elapsed * 3.2 + d.z) * 0.035;
      }
    });

    // Processor animations
    PROCESSORS.forEach(p => {
      const v = procVisuals[p.id];
      if (state.processors[p.id]) {
        if (p.id === 'washer') v.animPart.rotation.x += dt * 5.2;
        else if (p.id === 'smelter') v.animPart.material.color.setHSL(0.07 + Math.sin(elapsed * 6) * 0.015, 1, 0.56);
        else if (p.id === 'laser') v.animPart.position.y = 1.45 + Math.sin(elapsed * 5) * 0.42;
        else if (p.id === 'quantum') {
          v.animPart.rotation.y += dt * 1.9;
          v.animPart.rotation.z += dt * 1.1;
        }
      } else {
        v.padGroup.position.y = 0.08 + Math.sin(elapsed * 3.4 + p.z) * 0.035;
      }
    });

    // Drone AI (auto-mine quarry)
    if (gameStarted && state.upgrades.drone > 0) {
      const ang = elapsed * 1.15;
      droneGroup.position.set(Math.cos(ang) * 3.2, 3.6 + Math.sin(elapsed * 2.8) * 0.28, -11.9 + Math.sin(ang) * 2.6);
      droneGroup.lookAt(0, 2.2, -11.9);
      droneRotor.rotation.z += dt * 8;

      const droneInterval = Math.max(0.55, 2.6 - (state.upgrades.drone - 1) * 0.28);
      droneTimer -= dt;
      if (droneTimer <= 0) {
        droneTimer = droneInterval;
        mineQuarry(true);
        const posArr = droneLaser.geometry.attributes.position.array;
        posArr[0] = droneGroup.position.x; posArr[1] = droneGroup.position.y; posArr[2] = droneGroup.position.z;
        posArr[3] = 0; posArr[4] = 2.2; posArr[5] = -11.9;
        droneLaser.geometry.attributes.position.needsUpdate = true;
        laserMat.opacity = 0.95;
      }
      if (laserMat.opacity > 0) laserMat.opacity = Math.max(0, laserMat.opacity - dt * 4.2);
    }

    // Move active ore chunks down chutes & conveyor belt
    for (let i = activeOres.length - 1; i >= 0; i--) {
      const ore = activeOres[i];
      const pos = ore.group.position;

      if (ore.fromSide) {
        // Slide smoothly toward center lane
        const slideDir = pos.x > 0 ? -1 : 1;
        pos.x += slideDir * 3.6 * dt;
        pos.y = Math.max(BELT_TOP_Y + 0.32, pos.y - 1.1 * dt);
        if (Math.abs(pos.x) <= Math.abs(ore.laneOffset) + 0.08) {
          ore.fromSide = false;
          pos.y = BELT_TOP_Y + 0.32;
        }
      } else {
        // Ride along +Z toward furnace
        pos.z += spd * dt;
        pos.x += (ore.laneOffset - pos.x) * Math.min(1, dt * 6);
        pos.y = BELT_TOP_Y + 0.32 + Math.sin(elapsed * 5 + ore.phase) * 0.02;
        ore.core.rotation.y += dt * (ore.stage >= 3 ? 2.8 : 1.1);
        if (ore.aura) ore.aura.rotation.z += dt * 4.5;

        // Check processor gates
        for (const p of PROCESSORS) {
          if (state.processors[p.id] && ore.stage < p.stage && pos.z >= p.z) {
            applyProcessorToOre(ore, p);
          }
        }

        // Arc into furnace collector core at z >= 10.1
        if (pos.z >= 10.1) {
          furnacePulse = 1.0;

          if (gameStarted) {
            const earned = Math.round(ore.value * prestigeMult());
            recordIncome(earned);
            state.oresSold += 1;
            sfxSell(earned);
            spawnParticles(new THREE.Vector3(pos.x, 1.35, 10.2), ore.isCrit ? 0xffe066 : 0xffaa33, 6, 2.2);
            spawnPopup(
              new THREE.Vector3(pos.x * 0.8, 2.2, 10.2),
              '+' + formatMoney(earned),
              ore.isCrit ? 'crit' : '',
              ore.isCrit ? '#ffe066' : '#5efca9'
            );
          }

          worldGroup.remove(ore.group);
          if (!ore.sharedMat) ore.mat.dispose();
          activeOres.splice(i, 1);
        }
      }
    }

    // Pop-in spring animations for newly unlocked machines
    for (let i = animatedPopups.length - 1; i >= 0; i--) {
      const a = animatedPopups[i];
      a.t += dt * 3.8;
      if (a.t >= 1) {
        a.obj.scale.setScalar(1);
        animatedPopups.splice(i, 1);
      } else {
        // Elastic overshoot
        const s = 1 - Math.pow(1 - a.t, 3) + Math.sin(a.t * Math.PI) * 0.22;
        a.obj.scale.setScalar(Math.max(0.05, s));
      }
    }

    // Quarry crystal animation & click bounce
    quarryBounce = Math.max(0, quarryBounce - dt * 4.5);
    const qScale = 1 + Math.sin(quarryBounce * Math.PI) * 0.22;
    crystalCluster.scale.setScalar(qScale);
    crystalCluster.rotation.y += dt * 0.55;
    crystalCluster.position.y = 2.05 + Math.sin(elapsed * 2.2) * 0.14;
    quarryRing.rotation.z += dt * 0.9;
    quarryLight.intensity = 1.2 + Math.sin(elapsed * 3) * 0.25 + quarryBounce * 1.4;

    // Furnace pulse
    furnacePulse = Math.max(0, furnacePulse - dt * 3.2);
    furnaceGlowMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 4.5) * 0.22 + furnacePulse * 1.6;
    furnaceLight.intensity = 1.35 + furnacePulse * 2.2;

    // Animate Rainbow Ruby tier (shared across all Ruby surface veins, beacons, drill, & chunks!)
    const rbHue = (elapsed * 0.28) % 1;
    veinTierMats.ruby.color.setHSL(rbHue, 0.95, 0.56);
    veinTierMats.ruby.emissive.setHSL((rbHue + 0.08) % 1, 1.0, 0.45);
    if (drillVisuals.ruby && drillVisuals.ruby.body) {
      drillVisuals.ruby.body.material.color.setHSL(rbHue, 0.95, 0.56);
      drillVisuals.ruby.body.material.emissive.setHSL((rbHue + 0.08) % 1, 1.0, 0.35);
    }
    rainbowBeaconMats.forEach(bm => {
      bm.color.setHSL(rbHue, 1.0, 0.6);
      bm.opacity = 0.19 + Math.sin(elapsed * 3.8) * 0.07;
    });

    // Drifting Minecraft clouds
    clouds.forEach(c => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 105) c.position.x = -105;
    });

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        worldGroup.remove(p.mesh);
        particles.splice(i, 1);
      } else {
        p.vy -= 9.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 5;
        const sc = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(Math.max(0.01, sc));
      }
    }

    // Update smoke puffs
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const sp = smokePuffs[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        worldGroup.remove(sp.mesh);
        smokePuffs.splice(i, 1);
      } else {
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        const p = sp.life / sp.maxLife;
        sp.mesh.scale.setScalar(0.55 + p * 1.15);
        sp.mesh.rotation.y += dt * 0.6;
      }
    }

    // Update floating projected DOM popups
    for (let i = floatingPopups.length - 1; i >= 0; i--) {
      const fp = floatingPopups[i];
      fp.life += dt;
      if (fp.life >= fp.maxLife) {
        fp.el.remove();
        floatingPopups.splice(i, 1);
      } else {
        fp.pos.y += fp.vy * dt;
        projVec.copy(fp.pos).project(camera);
        if (projVec.z > 1) {
          fp.el.style.opacity = '0';
          continue;
        }
        const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
        fp.el.style.left = sx + 'px';
        fp.el.style.top = sy + 'px';
        const alpha = 1 - Math.pow(fp.life / fp.maxLife, 1.8);
        fp.el.style.opacity = alpha.toFixed(2);
      }
    }

    // Camera, stickman player physics, veins & pickaxe animations
    // Update respawnable ore veins
    for (const vein of oreVeins) {
      if (vein.respawnTimer > 0) {
        vein.respawnTimer -= dt;
        if (vein.respawnTimer <= 0) {
          vein.hp = vein.maxHp;
          vein.cluster.visible = true;
          vein.cluster.scale.setScalar(0.15);
          animatedPopups.push({ obj: vein.cluster, t: 0 });
          if (vein.beacon) vein.beacon.visible = true;
          vein.ring.material.opacity = vein.drill.rainbow ? 0.72 : 0.45;
        }
      } else {
        vein.shake = Math.max(0, vein.shake - dt * 5.2);
        const s = Math.sin(vein.shake * Math.PI * 3) * 0.14 * vein.shake;
        vein.cluster.position.set(s, 0, 0);
        if (vein.drill.rainbow) {
          vein.ring.material.color.setHSL(rbHue, 1.0, 0.58);
          vein.ring.material.opacity = 0.62 + Math.sin(elapsed * 4.5 + vein.idx) * 0.18;
        } else {
          vein.ring.material.opacity = 0.34 + Math.sin(elapsed * 3.0 + vein.idx) * 0.12;
        }
      }
    }

    // Update stickman movement & pickaxe swing
    let moving = false;
    if (gameStarted && viewMode !== 'orbit') {
      const moveSpeed = 7.4;
      let moveF = 0, moveR = 0;
      if (keys.KeyW || keys.ArrowUp) moveF += 1;
      if (keys.KeyS || keys.ArrowDown) moveF -= 1;
      if (keys.KeyD || keys.ArrowRight) moveR += 1;
      if (keys.KeyA || keys.ArrowLeft) moveR -= 1;

      if (moveF !== 0 || moveR !== 0) {
        moving = true;
        dismissHint();
        const len = Math.hypot(moveF, moveR);
        moveF /= len; moveR /= len;
        const fx = -Math.sin(player.yaw);
        const fz = -Math.cos(player.yaw);
        const rx = Math.cos(player.yaw);
        const rz = -Math.sin(player.yaw);
        player.pos.x += (fx * moveF + rx * moveR) * moveSpeed * dt;
        player.pos.z += (fz * moveF + rz * moveR) * moveSpeed * dt;
        player.walkPhase += dt * 11.5;

        player.stepTimer -= dt;
        if (player.grounded && player.stepTimer <= 0) {
          player.stepTimer = 0.34;
          spawnParticles(new THREE.Vector3(player.pos.x, 0.08, player.pos.z), 0xdce6f0, 2, 0.9);
        }
      }

      // Gravity & jump
      const wasGrounded = player.grounded;
      player.velY -= 21.5 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= 0) {
        player.pos.y = 0;
        if (!wasGrounded && player.velY < -3) {
          spawnParticles(new THREE.Vector3(player.pos.x, 0.08, player.pos.z), 0xe2e8f0, 5, 1.5);
        }
        player.velY = 0;
        player.grounded = true;
      }

      // Keep stickman inside the flat mining world bounds
      const maxWalk = WORLD_HALF - 2.5;
      player.pos.x = Math.max(-maxWalk, Math.min(maxWalk, player.pos.x));
      player.pos.z = Math.max(-maxWalk, Math.min(maxWalk, player.pos.z));

      // Gentle push-out from quarry mound
      const qdx = player.pos.x;
      const qdz = player.pos.z + 11.9;
      const qDist = Math.hypot(qdx, qdz);
      if (qDist < 3.1 && qDist > 0.001) {
        player.pos.x = (qdx / qDist) * 3.1;
        player.pos.z = -11.9 + (qdz / qDist) * 3.1;
      }

      // Gentle push-out from conveyor belt spine
      if (Math.abs(player.pos.x) < 1.85 && player.pos.z > -10.3 && player.pos.z < 10.2) {
        player.pos.x = player.pos.x >= 0 ? 1.85 : -1.85;
      }

      // Gentle push-out from furnace block
      if (Math.abs(player.pos.x) < 2.8 && player.pos.z > 9.1 && player.pos.z < 13.0) {
        player.pos.x = player.pos.x >= 0 ? 2.8 : -2.8;
      }
    }

    // Pickaxe swing animation & impact timing
    let swingAngle = 0;
    if (player.swingActive) {
      player.swingTime += dt;
      const p = player.swingTime / player.swingDuration;
      if (p < 0.25) {
        swingAngle = -0.65 * (p / 0.25); // wind up back
      } else if (p < 0.56) {
        const t = (p - 0.25) / 0.31;
        swingAngle = -0.65 + 1.95 * t; // fast chop down!
        if (!player.swingHitDone && t >= 0.45) {
          player.swingHitDone = true;
          if (player.swingTarget) {
            const d = player.swingTarget.userData;
            if (d.interactType === 'quarry') mineQuarry(false);
            else if (d.interactType === 'vein') strikeVein(oreVeins[d.veinIdx]);
          }
        }
      } else if (p < 1.0) {
        const t = (p - 0.56) / 0.44;
        swingAngle = 1.3 * (1 - t); // spring recover
      } else {
        player.swingActive = false;
        swingAngle = 0;
      }
    }

    // Animate 3D stickman rig
    stickman.position.copy(player.pos);
    stickman.rotation.y = player.yaw;
    const bob = moving && player.grounded ? Math.abs(Math.sin(player.walkPhase)) * 0.08 : Math.sin(elapsed * 2.5) * 0.02;
    stickBody.position.y = bob;

    const legSwing = moving && player.grounded ? Math.sin(player.walkPhase) * 0.72 : (player.grounded ? 0 : 0.35);
    leftLeg.rotation.x = legSwing;
    rightLeg.rotation.x = -legSwing;
    leftArm.rotation.x = -legSwing * 0.65;
    rightArm.rotation.x = swingAngle > 0 || player.swingActive ? -swingAngle * 1.15 - 0.35 : legSwing * 0.55;

    // Animate FPS camera-attached stickman arms + pickaxe viewmodel
    const fpBobX = moving && player.grounded ? Math.sin(player.walkPhase) * 0.024 : 0;
    const fpBobY = moving && player.grounded ? Math.abs(Math.cos(player.walkPhase)) * 0.028 : Math.sin(elapsed * 2.2) * 0.008;
    fpRightPivot.position.set(0.42 + fpBobX, -0.38 - fpBobY, -0.56 + (swingAngle > 0 ? -0.1 : 0));
    fpRightPivot.rotation.set(-swingAngle * 0.95, 0, swingAngle * 0.2);
    fpLeftArm.position.set(-0.42 - fpBobX * 0.6, -0.39 - fpBobY * 0.8, -0.58);

    // Subtle screen shake
    let sx = 0, sy = 0;
    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt * 1.6);
      sx = (Math.random() - 0.5) * screenShake;
      sy = (Math.random() - 0.5) * screenShake;
    }

    if (!gameStarted) {
      fpsViewmodel.visible = false;
      headGroup.visible = true;
      leftArm.visible = true;
      rightArm.visible = true;
      camState.goalTheta += dt * 0.14;
      camState.goalPhi = 0.94;
      camState.goalRadius = 29.5;
      const lerpK = 1 - Math.exp(-8.5 * dt);
      camState.theta += (camState.goalTheta - camState.theta) * lerpK;
      camState.phi += (camState.goalPhi - camState.phi) * lerpK;
      camState.radius += (camState.goalRadius - camState.radius) * lerpK;
      camState.target.lerp(camState.goalTarget, lerpK);
      camera.position.set(
        camState.target.x + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta),
        camState.target.y + camState.radius * Math.cos(camState.phi),
        camState.target.z + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);
    } else if (viewMode === 'fps') {
      fpsViewmodel.visible = true;
      camera.position.set(
        player.pos.x + sx * 0.4,
        player.pos.y + 1.68 + bob * 0.7 + sy * 0.4,
        player.pos.z
      );
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      camera.rotation.z = 0;
    } else if (viewMode === 'tps') {
      fpsViewmodel.visible = false;
      const dist = 5.4;
      const camX = player.pos.x + Math.sin(player.yaw) * Math.cos(player.pitch * 0.65) * dist + sx * 0.5;
      const camY = Math.max(0.8, player.pos.y + 2.35 - Math.sin(player.pitch * 0.75) * 3.1 + sy * 0.5);
      const camZ = player.pos.z + Math.cos(player.yaw) * Math.cos(player.pitch * 0.65) * dist;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(player.pos.x, player.pos.y + 1.5, player.pos.z);
    } else {
      fpsViewmodel.visible = false;
      const panSpeed = 9.5 * dt;
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      if (keys.KeyW || keys.ArrowUp) camState.goalTarget.addScaledVector(forward, panSpeed);
      if (keys.KeyS || keys.ArrowDown) camState.goalTarget.addScaledVector(forward, -panSpeed);
      if (keys.KeyD || keys.ArrowRight) camState.goalTarget.addScaledVector(right, panSpeed);
      if (keys.KeyA || keys.ArrowLeft) camState.goalTarget.addScaledVector(right, -panSpeed);
      if (keys.KeyQ) camState.goalTheta -= dt * 1.4;
      if (keys.KeyE) camState.goalTheta += dt * 1.4;
      camState.goalTarget.x = Math.max(-52, Math.min(52, camState.goalTarget.x));
      camState.goalTarget.z = Math.max(-52, Math.min(52, camState.goalTarget.z));

      const lerpK = 1 - Math.exp(-8.5 * dt);
      camState.theta += (camState.goalTheta - camState.theta) * lerpK;
      camState.phi += (camState.goalPhi - camState.phi) * lerpK;
      camState.radius += (camState.goalRadius - camState.radius) * lerpK;
      camState.target.lerp(camState.goalTarget, lerpK);

      camera.position.set(
        camState.target.x + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta) + sx,
        camState.target.y + camState.radius * Math.cos(camState.phi) + sy,
        camState.target.z + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);
    }

    // Update center crosshair aim prompt in FPS / TPS modes
    if (gameStarted && viewMode !== 'orbit') {
      const aimHit = getCrosshairHit();
      const prompt = getPromptForHit(aimHit);
      crosshairEl.classList.toggle('active-target', !!prompt);
      if (prompt) {
        aimPrompt.textContent = prompt.text;
        aimPrompt.style.color = prompt.ok ? '#f8fafc' : '#fca5a5';
        aimPrompt.classList.remove('hidden');
      } else {
        aimPrompt.classList.add('hidden');
      }
    }

    // Periodic HUD refresh
    hudTimer += dt;
    if (hudTimer >= 0.16) {
      hudTimer = 0;
      if (gameStarted) updateHUD();
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
