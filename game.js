(() => {
  'use strict';

  if (typeof THREE === 'undefined') {
    document.body.innerHTML =
      '<div style="color:#fff;font-family:sans-serif;padding:40px;text-align:center;background:#101826;height:100vh;">' +
      '<h2>Three.js could not be loaded</h2><p>Make sure <code>three.min.js</code> is next to <code>index.html</code>.</p></div>';
    return;
  }

  // =========================================================================
  // 1. ORE RARITY TIERS & PICKAXE CRAFTING PROGRESSION
  // =========================================================================
  const SAVE_KEY = 'stickman_ores_v2';
  const WORLD_HALF = 68; // 136x136 flat Minecraft-style world (large & crash-safe)

  // Spawn counts, respawn timers, and exact Villager selling prices
  const ORES = [
    {
      id: 'stone',
      name: 'Stone',
      rarity: 'COMMON',
      tier: 0,
      sellPrice: 100,
      color: 0xd0d6de, // light grey
      hex: '#d0d6de',
      emissive: 0x353b44,
      count: 24,
      baseHp: 2,
      respawn: 4.0,
      minRad: 7.5,
      maxRad: 60
    },
    {
      id: 'copper',
      name: 'Copper',
      rarity: 'UNCOMMON',
      tier: 1,
      sellPrice: 500,
      color: 0xd97736,
      hex: '#d97736',
      emissive: 0x4a2008,
      count: 13,
      baseHp: 3,
      respawn: 6.5,
      minRad: 10.5,
      maxRad: 61
    },
    {
      id: 'iron',
      name: 'Iron',
      rarity: 'RARE',
      tier: 2,
      sellPrice: 1000,
      color: 0xe6bfa0, // classic peach-grey raw iron tone
      hex: '#e6bfa0',
      emissive: 0x4d3420,
      count: 8,
      baseHp: 3,
      respawn: 10.0,
      minRad: 14.5,
      maxRad: 62
    },
    {
      id: 'gold',
      name: 'Gold',
      rarity: 'EPIC',
      tier: 3,
      sellPrice: 2500,
      color: 0xfacc15,
      hex: '#facc15',
      emissive: 0x6b4a00,
      count: 5,
      baseHp: 4,
      respawn: 15.0,
      minRad: 21.0,
      maxRad: 62
    },
    {
      id: 'diamond',
      name: 'Diamond',
      rarity: 'LEGENDARY',
      tier: 4,
      sellPrice: 5000,
      color: 0x38bdf8,
      hex: '#38bdf8',
      emissive: 0x0b4b75,
      count: 3,
      baseHp: 5,
      respawn: 22.0,
      minRad: 28.0,
      maxRad: 62
    },
    {
      id: 'ruby',
      name: 'Ruby',
      rarity: 'RAINBOW',
      tier: 5,
      sellPrice: 15000,
      rainbow: true,
      color: 0xff4fd8,
      hex: '#ff4fd8',
      emissive: 0x800060,
      count: 2,
      baseHp: 6,
      respawn: 35.0,
      minRad: 36.0,
      maxRad: 62
    }
  ];

  // Upgrade formula: 10 ore of the pickaxe's own rarity + cash!
  const PICKAXES = [
    {
      id: 'wood',
      name: 'Wooden Pickaxe',
      power: 1,
      maxOreTier: 0,
      bonusDrop: 0,
      color: 0xa46b39,
      emissive: 0x2a1808,
      hex: '#a46b39',
      cost: {},
      cashCost: 0,
      unlocksLabel: 'Stone'
    },
    {
      id: 'stone',
      name: 'Stone Pickaxe',
      power: 1.5,
      maxOreTier: 1,
      bonusDrop: 0,
      color: 0xd0d6de,
      emissive: 0x353b44,
      hex: '#d0d6de',
      cost: { stone: 10 },
      cashCost: 800,
      unlocksLabel: 'Stone, Copper'
    },
    {
      id: 'copper',
      name: 'Copper Pickaxe',
      power: 2,
      maxOreTier: 2,
      bonusDrop: 0.25,
      color: 0xd97736,
      emissive: 0x5c260a,
      hex: '#d97736',
      cost: { copper: 10 },
      cashCost: 4000,
      unlocksLabel: 'Up to Iron'
    },
    {
      id: 'iron',
      name: 'Iron Pickaxe',
      power: 2.5,
      maxOreTier: 3,
      bonusDrop: 0.4,
      color: 0xe6bfa0,
      emissive: 0x4d3420,
      hex: '#e6bfa0',
      cost: { iron: 10 },
      cashCost: 9000,
      unlocksLabel: 'Up to Gold'
    },
    {
      id: 'gold',
      name: 'Gold Pickaxe',
      power: 3,
      maxOreTier: 4,
      bonusDrop: 0.65,
      color: 0xfacc15,
      emissive: 0x854d0e,
      hex: '#facc15',
      cost: { gold: 10 },
      cashCost: 20000,
      unlocksLabel: 'Up to Diamond'
    },
    {
      id: 'diamond',
      name: 'Diamond Pickaxe',
      power: 3.5,
      maxOreTier: 5,
      bonusDrop: 0.85,
      color: 0x38bdf8,
      emissive: 0x0369a1,
      hex: '#38bdf8',
      cost: { diamond: 10 },
      cashCost: 45000,
      unlocksLabel: 'All + Rainbow Ruby!'
    },
    {
      id: 'ruby',
      name: 'Rainbow Ruby Pickaxe',
      power: 6,
      maxOreTier: 5,
      bonusDrop: 1.5,
      rainbow: true,
      color: 0xff4fd8,
      emissive: 0x990066,
      hex: '#ff4fd8',
      cost: { ruby: 10 },
      cashCost: 120000,
      unlocksLabel: 'Master · +2x Drops!'
    }
  ];

  // =========================================================================
  // 2. GAME STATE & SAVE
  // =========================================================================
  function defaultState() {
    const inv = {};
    ORES.forEach(o => { inv[o.id] = 0; });
    return {
      cash: 0,
      inv,
      unlockedPickaxes: ['wood'],
      equippedPickaxe: 'wood',
      totalMined: 0,
      soundOn: true,
      hintDismissed: false
    };
  }

  let state = loadState();
  let gameStarted = false;
  let craftOpen = false;
  let sellOpen = false;
  let viewMode = 'fps'; // 'fps' | 'tps' | 'orbit'
  let isPointerLocked = false;
  let combo = 1.0;
  let comboTimer = 0;
  let screenShake = 0;

  function formatMoney(n) {
    return '$' + Math.floor(n).toLocaleString();
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return base;
      base.cash = Math.max(0, Math.floor(Number(p.cash) || 0));
      ORES.forEach(o => {
        if (p.inv && typeof p.inv[o.id] === 'number') base.inv[o.id] = Math.max(0, Math.floor(p.inv[o.id]));
      });
      if (Array.isArray(p.unlockedPickaxes) && p.unlockedPickaxes.length) {
        base.unlockedPickaxes = p.unlockedPickaxes.filter(id => PICKAXES.some(pk => pk.id === id));
      }
      if (!base.unlockedPickaxes.includes('wood')) base.unlockedPickaxes.unshift('wood');
      if (typeof p.equippedPickaxe === 'string' && base.unlockedPickaxes.includes(p.equippedPickaxe)) {
        base.equippedPickaxe = p.equippedPickaxe;
      }
      base.totalMined = Math.max(0, Math.floor(Number(p.totalMined) || 0));
      base.soundOn = p.soundOn !== false;
      base.hintDismissed = !!p.hintDismissed;
      return base;
    } catch (e) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getEquippedPickaxe() {
    return PICKAXES.find(p => p.id === state.equippedPickaxe) || PICKAXES[0];
  }

  function requiredPickaxeForOre(ore) {
    return PICKAXES.find(p => p.maxOreTier >= ore.tier) || PICKAXES[0];
  }

  function canAffordRecipe(pick) {
    if ((state.cash || 0) < (pick.cashCost || 0)) return false;
    for (const [oreId, need] of Object.entries(pick.cost)) {
      if ((state.inv[oreId] || 0) < need) return false;
    }
    return true;
  }

  function hasAnyModalOpen() {
    return craftOpen || sellOpen;
  }

  function hasCraftableUpgrade() {
    return PICKAXES.some(p => !state.unlockedPickaxes.includes(p.id) && canAffordRecipe(p));
  }

  // =========================================================================
  // 3. WEB AUDIO SYNTH
  // =========================================================================
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, dur, type, vol, endFreq) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const sfxSwing = () => playTone(215, 0.08, 'sine', 0.04, 92);
  const sfxJump = () => playTone(185, 0.12, 'triangle', 0.055, 360);
  const sfxLocked = () => {
    playTone(170, 0.1, 'square', 0.05, 110);
    setTimeout(() => playTone(125, 0.12, 'square', 0.045, 90), 55);
  };
  const sfxHit = (tier) => playTone(460 + tier * 55 + Math.random() * 50, 0.1, 'triangle', 0.08, 690 + tier * 70);
  const sfxBreak = (rainbow) => {
    if (rainbow) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        setTimeout(() => playTone(n, 0.28, 'sine', 0.095), i * 55);
      });
    } else {
      playTone(360, 0.14, 'triangle', 0.095, 740);
      setTimeout(() => playTone(560, 0.18, 'sine', 0.08, 980), 45);
    }
  };
  const sfxCraft = () => {
    [392, 523.25, 659.25, 783.99].forEach((n, i) => {
      setTimeout(() => playTone(n, 0.2, 'triangle', 0.095), i * 60);
    });
  };
  const sfxBench = () => playTone(310, 0.09, 'triangle', 0.065, 420);
  const sfxVillager = () => {
    playTone(175, 0.14, 'sawtooth', 0.032, 165);
    setTimeout(() => playTone(155, 0.16, 'sawtooth', 0.028, 145), 90);
  };
  const sfxSellCash = () => {
    playTone(587.33, 0.12, 'triangle', 0.085);
    setTimeout(() => playTone(783.99, 0.16, 'triangle', 0.085), 55);
    setTimeout(() => playTone(1046.5, 0.22, 'sine', 0.08), 115);
  };

  // =========================================================================
  // 4. THREE.JS SCENE & LIGHTING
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
  scene.fog = new THREE.Fog(0xb9e3fc, 50, 165);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 280);
  scene.add(camera);

  // Orbit overview state
  const camState = {
    theta: 0.65,
    phi: 0.88,
    radius: 34,
    target: new THREE.Vector3(0, 1.0, 0),
    goalTheta: 0.65,
    goalPhi: 0.88,
    goalRadius: 34,
    goalTarget: new THREE.Vector3(0, 1.0, 0)
  };

  // Gradient sky dome
  const skyGeo = new THREE.SphereGeometry(190, 24, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2d84e8) },
      midColor: { value: new THREE.Color(0x8cd0f8) },
      bottomColor: { value: new THREE.Color(0xffedd2) }
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor, midColor, bottomColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = mix(bottomColor, midColor, smoothstep(-0.15, 0.14, h));
        col = mix(col, topColor, smoothstep(0.14, 0.68, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Daylight lighting
  const hemiLight = new THREE.HemisphereLight(0xe4f5ff, 0x5c754a, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5de, 1.25);
  sunLight.position.set(28, 44, 24);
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

  const fillLight = new THREE.DirectionalLight(0x8ec5ff, 0.34);
  fillLight.position.set(-22, 16, -20);
  scene.add(fillLight);

  // =========================================================================
  // 5. PROCEDURAL MINECRAFT-STYLE TEXTURES
  // =========================================================================
  function createGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    const pal = ['#5fb94e', '#56ae47', '#67c454', '#4ea340', '#70cc5c'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = pal[Math.floor(Math.random() * pal.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCraftingTopTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b97b42';
    ctx.fillRect(0, 0, 64, 64);
    // Wooden border
    ctx.strokeStyle = '#6f4320';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 58, 58);
    // Classic 3x3 crafting grid!
    ctx.fillStyle = '#8b5528';
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillRect(10 + col * 16, 10 + r * 16, 12, 12);
      }
    }
    ctx.strokeStyle = '#533015';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        ctx.strokeRect(10 + col * 16, 10 + r * 16, 12, 12);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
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
  // 6. FLAT WORLD, VEGETATION & CENTER CRAFTING BENCH
  // =========================================================================
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);
  const interactables = [];
  const animatedPopups = [];

  const grassMat = new THREE.MeshStandardMaterial({ map: createGrassTexture(), roughness: 0.94, metalness: 0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4f2c, roughness: 0.9 });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xa96f3c, roughness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b8694, roughness: 0.92, flatShading: true });
  const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x525d6b, roughness: 0.94, flatShading: true });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2a333e, roughness: 0.45, metalness: 0.72 });
  const mcLeafMatA = new THREE.MeshStandardMaterial({ color: 0x3b8f38, roughness: 0.9 });
  const mcLeafMatB = new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.9 });

  // Huge flat grass plain
  const ground = new THREE.Mesh(new THREE.BoxGeometry(WORLD_HALF * 2 + 16, 1.0, WORLD_HALF * 2 + 16), grassMat);
  ground.position.set(0, -0.5, 0);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // Subtle horizon stone border rim
  const rimDist = WORLD_HALF + 6;
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6b7785, roughness: 0.96, flatShading: true });
  [
    [0, 1.5, -rimDist, WORLD_HALF * 2 + 16, 3, 5],
    [0, 1.5,  rimDist, WORLD_HALF * 2 + 16, 3, 5],
    [-rimDist, 1.5, 0, 5, 3, WORLD_HALF * 2 + 16],
    [ rimDist, 1.5, 0, 5, 3, WORLD_HALF * 2 + 16]
  ].forEach(([bx, by, bz, bw, bh, bd]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), rimMat);
    wall.position.set(bx, by, bz);
    wall.receiveShadow = true;
    worldGroup.add(wall);
  });

  // Blocky Minecraft clouds
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Mesh(
      new THREE.BoxGeometry(10 + Math.random() * 10, 1.4, 6 + Math.random() * 7),
      cloudMat
    );
    cg.position.set((Math.random() - 0.5) * 185, 29 + Math.random() * 13, (Math.random() - 0.5) * 185);
    cg.userData = { speed: 0.55 + Math.random() * 0.7 };
    clouds.push(cg);
    scene.add(cg);
  }

  // -------------------------------------------------------------------------
  // Centerpiece: ONLY the 3D Crafting Bench at (0, 0, 0)!
  // -------------------------------------------------------------------------
  const benchGroup = new THREE.Group();
  worldGroup.add(benchGroup);

  // Subtle circular cobblestone clearing pad
  const padMat = new THREE.MeshStandardMaterial({ color: 0xbac3ce, roughness: 0.92, flatShading: true });
  const centerPad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.09, 12), padMat);
  centerPad.position.y = 0.045;
  centerPad.receiveShadow = true;
  benchGroup.add(centerPad);

  // Glowing golden bench ring
  const benchRingMat = new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
  const benchRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.34, 28), benchRingMat);
  benchRing.rotation.x = -Math.PI / 2;
  benchRing.position.y = 0.1;
  benchGroup.add(benchRing);

  // Blocky Minecraft-style Crafting Table body
  const craftSideMat = plankMat;
  const craftTopMat = new THREE.MeshStandardMaterial({ map: createCraftingTopTexture(), roughness: 0.8 });
  const benchBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.25, 1.7),
    [craftSideMat, craftSideMat, craftTopMat, woodMat, craftSideMat, craftSideMat]
  );
  benchBox.position.y = 0.72;
  benchBox.castShadow = true;
  benchBox.receiveShadow = true;
  benchBox.userData = { interactType: 'bench' };
  benchGroup.add(benchBox);
  interactables.push(benchBox);

  // Corner wood trim legs
  [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.24), woodMat);
    leg.position.set(lx, 0.68, lz);
    leg.castShadow = true;
    benchGroup.add(leg);
  });

  // Mini glowing anvil & spinning showcase pickaxe above bench
  const miniAnvil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.34), darkMetalMat);
  miniAnvil.position.set(-0.35, 1.48, -0.25);
  miniAnvil.castShadow = true;
  benchGroup.add(miniAnvil);

  const benchLight = new THREE.PointLight(0xffd27a, 1.25, 14, 2);
  benchLight.position.set(0, 2.6, 0);
  benchGroup.add(benchLight);

  // Subtle vertical home beacon so you can spot the Crafting Bench from anywhere on the map!
  const homeBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.45, 36, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  homeBeacon.position.set(0, 18, 0);
  benchGroup.add(homeBeacon);

  // Crisp floating bench label
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 320;
  bCanvas.height = 84;
  const bctx = bCanvas.getContext('2d');
  bctx.fillStyle = 'rgba(14, 21, 32, 0.88)';
  roundRect(bctx, 8, 8, 304, 68, 22);
  bctx.fill();
  bctx.strokeStyle = '#ffd166';
  bctx.lineWidth = 5;
  bctx.stroke();
  bctx.fillStyle = '#ffe99d';
  bctx.font = '900 30px Segoe UI, sans-serif';
  bctx.textAlign = 'center';
  bctx.fillText('⚒ CRAFTING BENCH', 160, 52);
  const benchSign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(bCanvas), transparent: true }));
  benchSign.scale.set(3.4, 0.9, 1);
  benchSign.position.set(0, 3.0, 0);
  benchSign.userData = { interactType: 'bench' };
  benchGroup.add(benchSign);
  interactables.push(benchSign);

  // -------------------------------------------------------------------------
  // Minecraft-Style Selling Villager NPC right beside the Crafting Bench!
  // -------------------------------------------------------------------------
  const VILLAGER_POS = { x: 4.3, z: 0.2 };
  const villagerGroup = new THREE.Group();
  villagerGroup.position.set(VILLAGER_POS.x, 0, VILLAGER_POS.z);
  worldGroup.add(villagerGroup);

  // Emerald trading stall pad
  const stallPad = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.09, 10), padMat);
  stallPad.position.y = 0.045;
  stallPad.receiveShadow = true;
  villagerGroup.add(stallPad);

  const vRingMat = new THREE.MeshBasicMaterial({ color: 0x22d37b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
  const vRing = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.44, 24), vRingMat);
  vRing.rotation.x = -Math.PI / 2;
  vRing.position.y = 0.1;
  villagerGroup.add(vRing);

  // Iconic blocky Minecraft Villager body
  const vBody = new THREE.Group();
  villagerGroup.add(vBody);

  const vRobeMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9 });
  const vTrimMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 });
  const vSkinMat = new THREE.MeshStandardMaterial({ color: 0xc8956e, roughness: 0.85 });
  const vBrowMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.9 });
  const vEyeMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  // Robe lower + torso
  const vRobe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.24, 0.44), vRobeMat);
  vRobe.position.y = 0.68;
  vRobe.castShadow = true;
  vRobe.userData = { interactType: 'villager' };
  vBody.add(vRobe);
  interactables.push(vRobe);

  // Green emerald apron belt
  const vBelt = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.18, 0.47), vTrimMat);
  vBelt.position.y = 0.72;
  vBody.add(vBelt);

  // Folded blocky villager arms!
  const vArms = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.3), vRobeMat);
  vArms.position.set(0, 1.0, 0.26);
  vArms.rotation.x = -0.22;
  vArms.castShadow = true;
  vBody.add(vArms);

  // Emerald gem pouch accent on belt
  const vEmerald = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: 0x34e892 }));
  vEmerald.position.set(0.24, 0.76, 0.26);
  vBody.add(vEmerald);

  // Tall blocky villager head + unibrow + emerald eyes + iconic big nose!
  const vHead = new THREE.Group();
  vHead.position.y = 1.62;
  const vSkull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.56), vSkinMat);
  vSkull.castShadow = true;
  vSkull.userData = { interactType: 'villager' };
  vHead.add(vSkull);
  interactables.push(vSkull);

  const vNose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.22), vSkinMat);
  vNose.position.set(0, -0.1, 0.36);
  vNose.castShadow = true;
  vHead.add(vNose);

  const vBrow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.06), vBrowMat);
  vBrow.position.set(0, 0.1, 0.29);
  vHead.add(vBrow);

  [-0.14, 0.14].forEach(ex => {
    const eyeWhite = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eyeWhite.position.set(ex, 0.02, 0.27);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.06), vEyeMat);
    pupil.position.set(ex, 0.02, 0.28);
    vHead.add(eyeWhite, pupil);
  });

  // Little farmer/trader straw hat band
  const vHat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
  vHat.position.y = 0.32;
  vHead.add(vHat);

  vBody.add(vHead);

  // Floating sign above villager
  const vCanvas = document.createElement('canvas');
  vCanvas.width = 300;
  vCanvas.height = 84;
  const vctx = vCanvas.getContext('2d');
  vctx.fillStyle = 'rgba(10, 28, 20, 0.9)';
  roundRect(vctx, 8, 8, 284, 68, 22);
  vctx.fill();
  vctx.strokeStyle = '#2be589';
  vctx.lineWidth = 5;
  vctx.stroke();
  vctx.fillStyle = '#86efac';
  vctx.font = '900 30px Segoe UI, sans-serif';
  vctx.textAlign = 'center';
  vctx.fillText('💰 ORE TRADER', 150, 52);
  const vSign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(vCanvas), transparent: true }));
  vSign.scale.set(2.9, 0.82, 1);
  vSign.position.set(0, 2.7, 0);
  vSign.userData = { interactType: 'villager' };
  villagerGroup.add(vSign);
  interactables.push(vSign);

  // Keep tree & ore spawns clear of the villager too
  const placedPoints = [{ x: 0, z: 0 }, { x: VILLAGER_POS.x, z: VILLAGER_POS.z }];

  function canPlace(x, z, minDist, allowNearBench) {
    const centerClear = allowNearBench ? 5.8 : 7.6;
    if (Math.hypot(x, z) < centerClear) return false;
    if (Math.hypot(x - VILLAGER_POS.x, z - VILLAGER_POS.z) < 3.6) return false;
    for (const pt of placedPoints) {
      if (Math.hypot(x - pt.x, z - pt.z) < minDist) return false;
    }
    return true;
  }

  const mcTrunkGeo = new THREE.BoxGeometry(0.75, 1, 0.75);
  const mcLeafLowerGeo = new THREE.BoxGeometry(3.2, 1.5, 3.2);
  const mcLeafTopGeo = new THREE.BoxGeometry(1.9, 1.2, 1.9);

  for (let i = 0; i < 44; i++) {
    for (let attempt = 0; attempt < 22; attempt++) {
      const x = (Math.random() - 0.5) * (WORLD_HALF * 1.88);
      const z = (Math.random() - 0.5) * (WORLD_HALF * 1.88);
      if (canPlace(x, z, 6.4, false)) {
        placedPoints.push({ x, z });
        const g = new THREE.Group();
        const h = 2.8 + Math.random() * 1.8;
        const trunk = new THREE.Mesh(mcTrunkGeo, woodMat);
        trunk.scale.y = h;
        trunk.position.y = h / 2;
        trunk.castShadow = true;
        const l1 = new THREE.Mesh(mcLeafLowerGeo, Math.random() > 0.45 ? mcLeafMatA : mcLeafMatB);
        l1.position.y = h + 0.1;
        l1.castShadow = true;
        const l2 = new THREE.Mesh(mcLeafTopGeo, mcLeafMatB);
        l2.position.y = h + 1.35;
        l2.castShadow = true;
        g.add(trunk, l1, l2);
        g.position.set(x, 0, z);
        g.rotation.y = (Math.floor(Math.random() * 4) * Math.PI) / 2;
        worldGroup.add(g);
        break;
      }
    }
  }

  // Instanced grass tufts, wildflowers, & pebbles (just 4 draw calls total!)
  const dummy = new THREE.Object3D();

  const tuftMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 0.52, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x3da63c, roughness: 0.95 }),
    130
  );
  let tIdx = 0;
  for (let i = 0; i < 220 && tIdx < 130; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    if (Math.hypot(x, z) < 4.5) continue;
    dummy.position.set(x, 0.24, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(0.8 + Math.random() * 0.7, 0.7 + Math.random() * 0.9, 0.8 + Math.random() * 0.7);
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(tIdx++, dummy.matrix);
  }
  tuftMesh.count = tIdx;
  tuftMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(tuftMesh);

  const flowerColors = [0xff4d4d, 0xfacc15, 0x38bdf8, 0xf8fafc, 0xf472b6];
  const flowerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }), 75);
  const stemMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), new THREE.MeshBasicMaterial({ color: 0x2f8f33 }), 75);
  const tmpColor = new THREE.Color();
  let fIdx = 0;
  for (let i = 0; i < 180 && fIdx < 75; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.86);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.86);
    if (Math.hypot(x, z) < 4.8) continue;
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

  const pebbleMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.22, 0.5), rockMat, 55);
  let pIdx = 0;
  for (let i = 0; i < 120 && pIdx < 55; i++) {
    const x = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    const z = (Math.random() - 0.5) * (WORLD_HALF * 1.9);
    if (Math.hypot(x, z) < 4.5) continue;
    dummy.position.set(x, 0.08, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.set(0.6 + Math.random() * 1.1, 0.6 + Math.random() * 0.9, 0.6 + Math.random() * 1.1);
    dummy.updateMatrix();
    pebbleMesh.setMatrixAt(pIdx++, dummy.matrix);
  }
  pebbleMesh.count = pIdx;
  pebbleMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(pebbleMesh);

  // =========================================================================
  // 7. SURFACE ORE NODES (STRICT RARITY SPAWN RATES & RESPAWNS!)
  // =========================================================================
  const oreNodes = [];
  const sharedBaseGeo = new THREE.BoxGeometry(1.45, 0.85, 1.45);
  const sharedCubeGeo = new THREE.BoxGeometry(0.56, 0.56, 0.56);
  const sharedShardGeo = new THREE.OctahedronGeometry(0.52, 0);
  const sharedRingGeo = new THREE.RingGeometry(1.08, 1.28, 20);
  const sharedBeaconGeo = new THREE.CylinderGeometry(0.16, 0.48, 36, 8, 1, true);

  const oreTierMats = {};
  const rainbowBeaconMats = [];
  ORES.forEach(o => {
    oreTierMats[o.id] = new THREE.MeshStandardMaterial({
      color: o.color,
      emissive: o.rainbow ? 0xff00aa : o.emissive,
      emissiveIntensity: o.rainbow ? 0.82 : (o.id === 'stone' ? 0.06 : 0.36),
      roughness: o.id === 'stone' ? 0.94 : (o.rainbow ? 0.14 : 0.28),
      metalness: o.id === 'stone' ? 0.06 : (o.rainbow ? 0.6 : 0.48),
      flatShading: true
    });
  });

  function findOreSpot(ore) {
    for (let attempt = 0; attempt < 45; attempt++) {
      const r = ore.minRad + Math.random() * (ore.maxRad - ore.minRad);
      const ang = Math.random() * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      if (canPlace(x, z, ore.rainbow ? 9.0 : 4.8, ore.id === 'stone')) {
        return { x, z };
      }
    }
    return { x: (Math.random() - 0.5) * 80, z: (Math.random() - 0.5) * 80 };
  }

  function createOreNode(ore, forcedX, forcedZ) {
    const idx = oreNodes.length;
    const spot = forcedX !== undefined ? { x: forcedX, z: forcedZ } : findOreSpot(ore);
    const vg = new THREE.Group();
    vg.position.set(spot.x, 0, spot.z);

    const baseRock = new THREE.Mesh(sharedBaseGeo, darkRockMat);
    baseRock.position.y = 0.42;
    baseRock.rotation.y = (Math.floor(Math.random() * 4) * Math.PI) / 2;
    baseRock.castShadow = true;
    baseRock.receiveShadow = true;
    baseRock.userData = { interactType: 'ore', oreIdx: idx };
    vg.add(baseRock);
    interactables.push(baseRock);

    const cluster = new THREE.Group();
    const isGem = ore.id === 'diamond' || ore.id === 'ruby';
    const geo = isGem ? sharedShardGeo : sharedCubeGeo;
    const mat = oreTierMats[ore.id];

    [
      { x: 0, y: 0.92, z: 0, s: isGem ? 1.08 : 1.0, rz: 0.1 },
      { x: 0.56, y: 0.62, z: 0.42, s: 0.72, rz: -0.35 },
      { x: -0.52, y: 0.66, z: -0.34, s: 0.76, rz: 0.3 },
      { x: 0.24, y: 0.54, z: -0.58, s: 0.62, rz: -0.2 }
    ].forEach(c => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(c.x, c.y, c.z);
      m.scale.set(c.s, c.s * (isGem ? 1.35 : 1.0), c.s);
      m.rotation.set(Math.random() * 0.35, Math.random() * Math.PI, c.rz);
      m.castShadow = true;
      m.userData = { interactType: 'ore', oreIdx: idx };
      cluster.add(m);
      interactables.push(m);
    });
    vg.add(cluster);

    const ring = new THREE.Mesh(
      sharedRingGeo,
      new THREE.MeshBasicMaterial({
        color: ore.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: ore.rainbow ? 0.78 : (ore.id === 'stone' ? 0.25 : 0.44)
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    vg.add(ring);

    let beacon = null;
    if (ore.rainbow) {
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xff4fd8,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      beacon = new THREE.Mesh(sharedBeaconGeo, bMat);
      beacon.position.y = 18;
      vg.add(beacon);
      rainbowBeaconMats.push(bMat);
    }

    worldGroup.add(vg);
    placedPoints.push({ x: spot.x, z: spot.z });
    oreNodes.push({
      idx,
      ore,
      group: vg,
      cluster,
      ring,
      beacon,
      x: spot.x,
      z: spot.z,
      hp: ore.baseHp,
      maxHp: ore.baseHp,
      respawnTimer: 0,
      shake: 0
    });
  }

  // Guarantee 3 easy starter Stone nodes right around the Crafting Bench!
  const stoneDef = ORES[0];
  createOreNode(stoneDef, -5.8, -4.4);
  createOreNode(stoneDef,  5.6, -4.8);
  createOreNode(stoneDef, -6.2,  3.6);

  // Spawn remaining weighted surface ores across the flat meadow
  ORES.forEach(ore => {
    const already = ore.id === 'stone' ? 3 : 0;
    for (let i = 0; i < ore.count - already; i++) {
      createOreNode(ore);
    }
  });

  // =========================================================================
  // 8. 3D STICKMAN MINER & FIRST-PERSON PICKAXE VIEWMODEL
  // =========================================================================
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x1b2432, roughness: 0.45, metalness: 0.22 });
  const stickJointMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.45, roughness: 0.25 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.85 });
  const pickBladeMat = new THREE.MeshStandardMaterial({
    color: 0xa46b39,
    emissive: 0x2a1808,
    emissiveIntensity: 0.22,
    metalness: 0.45,
    roughness: 0.42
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

  // Floating showcase pickaxe above Crafting Bench
  const benchPickShowcase = makePickaxeMesh();
  benchPickShowcase.scale.setScalar(0.85);
  benchPickShowcase.position.set(0.32, 1.72, 0.1);
  benchPickShowcase.rotation.z = 0.45;
  benchGroup.add(benchPickShowcase);

  // Full 3D Stickman Rig
  const stickman = new THREE.Group();
  worldGroup.add(stickman);
  const stickBody = new THREE.Group();
  stickman.add(stickBody);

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

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.68, 8), stickMat);
  torso.position.y = 1.16;
  torso.castShadow = true;
  stickBody.add(torso);

  const chestCore = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), stickJointMat);
  chestCore.position.set(0, 1.24, -0.07);
  stickBody.add(chestCore);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), stickMat);
  headSphere.castShadow = true;
  headGroup.add(headSphere);
  [-0.085, 0.085].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    eye.position.set(ex, 0.02, -0.21);
    headGroup.add(eye);
  });
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat);
  helmet.position.y = 0.03;
  helmet.castShadow = true;
  headGroup.add(helmet);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 14), helmetMat);
  brim.position.set(0, 0.06, -0.04);
  headGroup.add(brim);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  lamp.position.set(0, 0.14, -0.25);
  headGroup.add(lamp);
  stickBody.add(headGroup);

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

  // First-Person Viewmodel attached directly to camera
  const fpsViewmodel = new THREE.Group();
  camera.add(fpsViewmodel);

  const fpLeftArm = new THREE.Group();
  fpLeftArm.position.set(-0.42, -0.39, -0.58);
  const fpLeftStick = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.56, 8), stickMat);
  fpLeftStick.rotation.set(Math.PI / 2.4, 0, -0.28);
  fpLeftArm.add(fpLeftStick);
  const fpLeftHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), stickJointMat);
  fpLeftHand.position.set(0.07, 0.1, -0.24);
  fpLeftArm.add(fpLeftHand);
  fpsViewmodel.add(fpLeftArm);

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

  function syncPickaxeVisual() {
    const pk = getEquippedPickaxe();
    if (!pk.rainbow) {
      pickBladeMat.color.setHex(pk.color);
      pickBladeMat.emissive.setHex(pk.emissive);
      pickBladeMat.emissiveIntensity = pk.id === 'wood' ? 0.14 : 0.42;
      pickBladeMat.metalness = pk.id === 'wood' || pk.id === 'stone' ? 0.15 : 0.72;
      pickBladeMat.roughness = pk.id === 'wood' ? 0.78 : (pk.id === 'stone' ? 0.8 : 0.24);
    } else {
      pickBladeMat.metalness = 0.75;
      pickBladeMat.roughness = 0.15;
      pickBladeMat.emissiveIntensity = 0.75;
    }
  }

  // Player state (starts right in front of the Crafting Bench facing a Stone ore!)
  const player = {
    pos: new THREE.Vector3(0, 0, 4.4),
    velY: 0,
    yaw: 0.0,
    pitch: -0.08,
    grounded: true,
    walkPhase: 0,
    stepTimer: 0,
    swingActive: false,
    swingTime: 0,
    swingDuration: 0.26,
    swingHitDone: false,
    swingTarget: null
  };

  // =========================================================================
  // 9. PARTICLES, POPUPS & TOASTS
  // =========================================================================
  const particles = [];
  const particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  const particleMatCache = {};

  function getPartMat(hex) {
    if (!particleMatCache[hex]) particleMatCache[hex] = new THREE.MeshBasicMaterial({ color: hex });
    return particleMatCache[hex];
  }

  function spawnParticles(pos, colorHex, count, speed) {
    const mat = getPartMat(colorHex);
    for (let i = 0; i < (count || 8); i++) {
      const m = new THREE.Mesh(particleGeo, mat);
      m.position.copy(pos);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.7 + Math.random() * 1.3) * (speed || 2.8);
      worldGroup.add(m);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.8 + Math.random() * 3.0,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.26
      });
    }
  }

  const popupLayer = document.getElementById('popup-layer');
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
      vy: kind === 'big' ? 2.1 : 1.55,
      life: 0,
      maxLife: kind === 'big' ? 1.2 : 0.95
    });
  }

  const toastContainer = document.getElementById('toast-container');
  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    toastContainer.appendChild(t);
    setTimeout(() => {
      t.classList.add('fade-out');
      setTimeout(() => t.remove(), 360);
    }, 2600);
  }

  // =========================================================================
  // 10. MINING & CRAFTING ACTIONS
  // =========================================================================
  function dismissHint() {
    if (!state.hintDismissed) {
      state.hintDismissed = true;
      document.getElementById('hint-pill').classList.add('faded');
    }
  }

  function strikeOreNode(node) {
    if (!node || node.respawnTimer > 0) return;
    dismissHint();
    const pk = getEquippedPickaxe();

    // Check pickaxe tier requirement!
    if (pk.maxOreTier < node.ore.tier) {
      const req = requiredPickaxeForOre(node.ore);
      sfxLocked();
      node.shake = 0.7;
      spawnParticles(new THREE.Vector3(node.x, 1.1, node.z), 0x94a3b8, 5, 1.8);
      spawnPopup(new THREE.Vector3(node.x, 1.9, node.z), `Need ${req.name}!`, 'warn');
      return;
    }

    combo = Math.min(2.0, combo + 0.1);
    comboTimer = 1.9;

    const dmg = pk.power;
    node.hp -= dmg;
    node.shake = 1.0;

    const hitPos = new THREE.Vector3(node.x, 1.15, node.z);
    if (node.hp <= 0) {
      // Shatter & drop ore into backpack!
      const extra = Math.random() < Math.min(1, pk.bonusDrop) ? 1 : 0;
      const bonusMaster = pk.rainbow ? 1 : 0;
      const qty = 1 + extra + bonusMaster;
      state.inv[node.ore.id] = (state.inv[node.ore.id] || 0) + qty;
      state.totalMined += qty;

      const burstColor = node.ore.rainbow ? 0xffdd33 : node.ore.color;
      spawnParticles(hitPos, burstColor, node.ore.rainbow ? 28 : 16, node.ore.rainbow ? 5.2 : 3.8);
      spawnPopup(
        new THREE.Vector3(node.x, 2.0, node.z),
        node.ore.rainbow ? `🌈 +${qty} RUBY!` : `+${qty} ${node.ore.name}`,
        'big',
        node.ore.rainbow ? '#ffe066' : node.ore.hex
      );
      sfxBreak(!!node.ore.rainbow);
      screenShake = Math.max(screenShake, node.ore.rainbow ? 0.32 : 0.16);

      // Hide & schedule rarity-scaled respawn (rare ores relocate to keep exploring fun!)
      node.respawnTimer = node.ore.respawn;
      node.cluster.visible = false;
      if (node.beacon) node.beacon.visible = false;
      node.ring.material.opacity = 0.1;

      if (node.ore.rainbow) {
        showToast(`🌈 Mined +${qty} RAINBOW RUBY! A new Ruby will spawn somewhere in ${node.ore.respawn}s.`);
      } else if (hasCraftableUpgrade()) {
        // Gentle celebratory nudge when a new pickaxe becomes craftable
        const nextPick = PICKAXES.find(p => !state.unlockedPickaxes.includes(p.id) && canAffordRecipe(p));
        if (nextPick) showToast(`⚒ You can craft ${nextPick.name}! Visit the Crafting Bench (C).`);
      }

      pulseInvPill(node.ore.id);
      updateHUD();
      saveState();
    } else {
      spawnParticles(hitPos, node.ore.color, 7, 2.5);
      sfxHit(node.ore.tier);
      screenShake = Math.max(screenShake, 0.05);
      const shrink = 0.58 + 0.42 * (node.hp / node.maxHp);
      node.cluster.scale.setScalar(shrink);
    }
  }

  function triggerSwing(targetHit) {
    if (player.swingActive && player.swingTime < player.swingDuration * 0.42) return;
    player.swingActive = true;
    player.swingTime = 0;
    player.swingHitDone = false;
    player.swingTarget = targetHit || null;
    if (!targetHit) sfxSwing();
  }

  function openCraftModal() {
    if (isPointerLocked && document.exitPointerLock) document.exitPointerLock();
    sellOpen = false;
    document.getElementById('sell-modal').classList.add('hidden');
    craftOpen = true;
    crosshairWrap.classList.add('hidden');
    sfxBench();
    renderCraftModal();
    document.getElementById('craft-modal').classList.remove('hidden');
  }

  function closeCraftModal() {
    craftOpen = false;
    document.getElementById('craft-modal').classList.add('hidden');
    if (gameStarted && viewMode !== 'orbit' && !sellOpen) crosshairWrap.classList.remove('hidden');
  }

  function openSellModal() {
    if (isPointerLocked && document.exitPointerLock) document.exitPointerLock();
    craftOpen = false;
    document.getElementById('craft-modal').classList.add('hidden');
    sellOpen = true;
    crosshairWrap.classList.add('hidden');
    sfxVillager();
    renderSellModal();
    document.getElementById('sell-modal').classList.remove('hidden');
  }

  function closeSellModal() {
    sellOpen = false;
    document.getElementById('sell-modal').classList.add('hidden');
    if (gameStarted && viewMode !== 'orbit' && !craftOpen) crosshairWrap.classList.remove('hidden');
  }

  function sellOre(oreId, qty) {
    const ore = ORES.find(o => o.id === oreId);
    if (!ore) return;
    const have = state.inv[oreId] || 0;
    const amount = qty === 'all' ? have : Math.min(have, qty);
    if (amount <= 0) return;

    const earned = amount * ore.sellPrice;
    state.inv[oreId] -= amount;
    state.cash += earned;
    sfxSellCash();
    spawnPopup(new THREE.Vector3(VILLAGER_POS.x, 2.5, VILLAGER_POS.z), `+${formatMoney(earned)}`, 'big', '#6ee7b7');
    spawnParticles(new THREE.Vector3(VILLAGER_POS.x, 1.5, VILLAGER_POS.z), 0x34e892, 12, 3.2);
    updateHUD();
    renderSellModal();
    saveState();
  }

  function sellAllOres() {
    let total = 0;
    let soldAny = false;
    ORES.forEach(o => {
      const cnt = state.inv[o.id] || 0;
      if (cnt > 0) {
        total += cnt * o.sellPrice;
        state.inv[o.id] = 0;
        soldAny = true;
      }
    });
    if (!soldAny) return;
    state.cash += total;
    sfxSellCash();
    spawnPopup(new THREE.Vector3(VILLAGER_POS.x, 2.6, VILLAGER_POS.z), `SOLD! +${formatMoney(total)}`, 'big', '#6ee7b7');
    spawnParticles(new THREE.Vector3(VILLAGER_POS.x, 1.5, VILLAGER_POS.z), 0x34e892, 22, 4.4);
    showToast(`💰 Villager bought all ores for ${formatMoney(total)}!`);
    updateHUD();
    renderSellModal();
    saveState();
  }

  function craftOrEquipPickaxe(pickId) {
    const pick = PICKAXES.find(p => p.id === pickId);
    if (!pick) return;

    if (state.unlockedPickaxes.includes(pickId)) {
      state.equippedPickaxe = pickId;
      sfxBench();
      showToast(`Equipped ${pick.name}!`);
    } else {
      if (!canAffordRecipe(pick)) return;
      state.cash -= (pick.cashCost || 0);
      for (const [oreId, need] of Object.entries(pick.cost)) {
        state.inv[oreId] -= need;
      }
      state.unlockedPickaxes.push(pickId);
      state.equippedPickaxe = pickId;
      sfxCraft();
      showToast(`⚒ Crafted & equipped ${pick.name}!`);
      spawnParticles(new THREE.Vector3(0, 1.9, 0), pick.rainbow ? 0xffe066 : pick.color, 22, 4.4);
    }

    syncPickaxeVisual();
    updateHUD();
    renderCraftModal();
    saveState();
  }

  function resetAll() {
    localStorage.removeItem(SAVE_KEY);
    state = defaultState();
    player.pos.set(0, 0, 4.4);
    player.yaw = 0;
    player.pitch = -0.08;
    syncPickaxeVisual();
    document.getElementById('reset-modal').classList.add('hidden');
    closeCraftModal();
    closeSellModal();
    updateHUD();
    showToast('Reset back to starter Wooden Pickaxe and $0.');
  }

  // =========================================================================
  // 11. HUD & CRAFTING UI RENDERING
  // =========================================================================
  const elPickName = document.getElementById('stat-pick-name');
  const elPickUnlocks = document.getElementById('stat-pick-unlocks');
  const elPickSwatch = document.getElementById('pick-swatch');
  const elInvGrid = document.getElementById('inv-grid');
  const elMined = document.getElementById('stat-mined');
  const elComboPill = document.getElementById('combo-pill');
  const elCombo = document.getElementById('stat-combo');
  const elCraftDot = document.getElementById('craft-ready-dot');
  const invCountEls = {};
  const invPillEls = {};

  // Build inventory pills once
  ORES.forEach(o => {
    const pill = document.createElement('div');
    pill.className = 'inv-pill';
    pill.title = `${o.name} (${o.rarity})`;
    const dot = document.createElement('span');
    dot.className = 'inv-dot' + (o.rainbow ? ' rainbow-bg' : '');
    if (!o.rainbow) dot.style.background = o.hex;
    const label = document.createElement('span');
    label.textContent = o.name.slice(0, 4);
    const cnt = document.createElement('span');
    cnt.className = 'inv-count';
    cnt.textContent = '0';
    pill.append(dot, label, cnt);
    elInvGrid.appendChild(pill);
    invCountEls[o.id] = cnt;
    invPillEls[o.id] = pill;
  });

  function pulseInvPill(oreId) {
    const el = invPillEls[oreId];
    if (!el) return;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 220);
  }

  function updateHUD() {
    const pk = getEquippedPickaxe();
    document.getElementById('stat-cash').textContent = formatMoney(state.cash);
    elPickName.textContent = pk.name;
    elPickUnlocks.textContent = `Mines: ${pk.unlocksLabel}`;
    elPickSwatch.className = 'pick-swatch' + (pk.rainbow ? ' rainbow-bg' : '');
    elPickSwatch.style.background = pk.rainbow ? '' : pk.hex;

    ORES.forEach(o => {
      invCountEls[o.id].textContent = String(state.inv[o.id] || 0);
    });
    elMined.textContent = String(state.totalMined);
    if (combo > 1.05) {
      elComboPill.style.display = 'inline-flex';
      elCombo.textContent = '×' + combo.toFixed(1);
    } else {
      elComboPill.style.display = 'none';
    }
    elCraftDot.classList.toggle('hidden', !hasCraftableUpgrade());
  }

  function renderSellModal() {
    document.getElementById('sell-wallet').textContent = formatMoney(state.cash);
    const list = document.getElementById('sell-list');
    list.innerHTML = '';
    let grandTotal = 0;

    ORES.forEach(o => {
      const cnt = state.inv[o.id] || 0;
      const lineTotal = cnt * o.sellPrice;
      grandTotal += lineTotal;

      const row = document.createElement('div');
      row.className = 'sell-row';
      row.innerHTML = `
        <span class="inv-dot${o.rainbow ? ' rainbow-bg' : ''}" style="width:16px;height:16px;border-radius:5px;${o.rainbow ? '' : 'background:' + o.hex}"></span>
        <div class="sell-info">
          <div class="sell-name">${o.name} <span style="font-size:10px;color:#ffd166">[${o.rarity}]</span></div>
          <div class="sell-meta">${formatMoney(o.sellPrice)} each · Owned: <strong>${cnt}</strong> (${formatMoney(lineTotal)})</div>
        </div>
        <div class="sell-actions">
          <button class="mini-sell-btn alt" ${cnt < 1 ? 'disabled' : ''}>Sell 1</button>
          <button class="mini-sell-btn" ${cnt < 1 ? 'disabled' : ''}>Sell All</button>
        </div>
      `;
      const btns = row.querySelectorAll('button');
      btns[0].addEventListener('click', () => sellOre(o.id, 1));
      btns[1].addEventListener('click', () => sellOre(o.id, 'all'));
      list.appendChild(row);
    });

    const sellAllBtn = document.getElementById('btn-sell-all');
    sellAllBtn.textContent = `SELL ALL ORES (+${formatMoney(grandTotal)})`;
    sellAllBtn.disabled = grandTotal <= 0;
  }

  function renderCraftModal() {
    const strip = document.getElementById('craft-inv-strip');
    strip.innerHTML = '';
    ORES.forEach(o => {
      const item = document.createElement('span');
      item.className = 'strip-item';
      item.innerHTML = `<span class="inv-dot${o.rainbow ? ' rainbow-bg' : ''}" style="${o.rainbow ? '' : 'background:' + o.hex}"></span>${o.name}: <strong>${state.inv[o.id] || 0}</strong>`;
      strip.appendChild(item);
    });

    const list = document.getElementById('craft-recipes');
    list.innerHTML = '';
    PICKAXES.forEach(pk => {
      const owned = state.unlockedPickaxes.includes(pk.id);
      const equipped = state.equippedPickaxe === pk.id;
      const canCraft = !owned && canAffordRecipe(pk);

      const card = document.createElement('div');
      card.className = 'recipe-card' + (equipped ? ' equipped' : (owned ? ' owned' : (canCraft ? ' craftable' : '')));

      const costEntries = Object.entries(pk.cost);
      let costHtml = costEntries.length === 0
        ? '<span class="cost-chip ok">STARTER FREE</span>'
        : costEntries.map(([oid, need]) => {
            const o = ORES.find(x => x.id === oid);
            const have = state.inv[oid] || 0;
            const ok = have >= need;
            return `<span class="cost-chip${ok ? ' ok' : ''}"><span class="inv-dot${o.rainbow ? ' rainbow-bg' : ''}" style="${o.rainbow ? '' : 'background:' + o.hex}"></span>${o.name} ${have}/${need}</span>`;
          }).join('');
      if (pk.cashCost > 0) {
        const cashOk = (state.cash || 0) >= pk.cashCost;
        costHtml += `<span class="cost-chip cash-chip${cashOk ? ' ok' : ''}">💰 ${formatMoney(pk.cashCost)}</span>`;
      }

      card.innerHTML = `
        <div class="recipe-top">
          <div class="recipe-swatch${pk.rainbow ? ' rainbow-bg' : ''}" style="${pk.rainbow ? '' : 'background:' + pk.hex}"></div>
          <div>
            <div class="recipe-name">${pk.name}</div>
            <div class="recipe-tier">POWER ${pk.power} · ${pk.rainbow ? 'RAINBOW MASTER' : 'TIER ' + (pk.maxOreTier + 1)}</div>
          </div>
        </div>
        <div class="recipe-stats">Unlocks: <strong>${pk.unlocksLabel}</strong></div>
        <div class="recipe-costs">${costHtml}</div>
        <button class="recipe-btn ${equipped ? 'is-equipped' : (owned ? 'equip' : (canCraft ? 'can-craft' : ''))}" ${(!owned && !canCraft) || equipped ? 'disabled' : ''}>
          ${equipped ? 'EQUIPPED ✓' : (owned ? 'EQUIP' : (canCraft ? 'CRAFT & EQUIP' : 'NEED MORE ORES'))}
        </button>
      `;

      const btn = card.querySelector('.recipe-btn');
      if (!equipped && (owned || canCraft)) {
        btn.addEventListener('click', () => craftOrEquipPickaxe(pk.id));
      }
      list.appendChild(card);
    });
  }

  // =========================================================================
  // 12. INPUT, CAMERA MODES & RAYCASTING
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const crosshairWrap = document.getElementById('crosshair-wrap');
  const crosshairEl = document.getElementById('crosshair');
  const aimPrompt = document.getElementById('aim-prompt');
  const tooltip = document.getElementById('world-tooltip');
  const pointerLockBtn = document.getElementById('btn-pointer-lock');

  let isDragging = false;
  let dragDistance = 0;
  let lastX = 0, lastY = 0;
  const keys = {};

  function setViewMode(mode) {
    viewMode = mode;
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === mode);
    });
    const isOrbit = mode === 'orbit';
    crosshairWrap.classList.toggle('hidden', isOrbit || !gameStarted || hasAnyModalOpen());
    camera.fov = isOrbit ? 46 : (mode === 'tps' ? 56 : 64);
    camera.updateProjectionMatrix();
    if (isOrbit && isPointerLocked && document.exitPointerLock) document.exitPointerLock();
    fpsViewmodel.visible = gameStarted && mode === 'fps';
    headGroup.visible = mode !== 'fps';
    leftArm.visible = mode !== 'fps';
    rightArm.visible = mode !== 'fps';
    tooltip.classList.add('hidden');
  }

  function findVisibleHit(hits, maxDist) {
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

  function getInteractiveHit(clientX, clientY, maxDist) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return findVisibleHit(raycaster.intersectObjects(interactables, false), maxDist);
  }

  function getCrosshairHit() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    return findVisibleHit(raycaster.intersectObjects(interactables, false), viewMode === 'tps' ? 12.5 : 8.5);
  }

  function handleAction(hit) {
    if (!hit) {
      if (viewMode !== 'orbit') triggerSwing(null);
      return;
    }
    const d = hit.userData;
    if (d.interactType === 'bench') {
      openCraftModal();
    } else if (d.interactType === 'villager') {
      openSellModal();
    } else if (d.interactType === 'ore') {
      const node = oreNodes[d.oreIdx];
      if (node && node.respawnTimer <= 0) {
        if (viewMode !== 'orbit') triggerSwing(hit);
        else strikeOreNode(node);
      }
    }
  }

  function getPrompt(hit) {
    if (!hit) return null;
    const d = hit.userData;
    if (d.interactType === 'bench') {
      return { text: '⚒ Crafting Bench — Click or Press [E]', locked: false };
    }
    if (d.interactType === 'villager') {
      return { text: '💰 Ore Trader Villager — Click or Press [E]', locked: false };
    }
    if (d.interactType === 'ore') {
      const node = oreNodes[d.oreIdx];
      if (!node || node.respawnTimer > 0) return null;
      const pk = getEquippedPickaxe();
      if (pk.maxOreTier < node.ore.tier) {
        const req = requiredPickaxeForOre(node.ore);
        return { text: `🔒 ${node.ore.name} [${node.ore.rarity}] — Need ${req.name}`, locked: true };
      }
      const icon = node.ore.rainbow ? '🌈' : '⛏';
      return { text: `${icon} ${node.ore.name} [${node.ore.rarity}] · HP ${Math.ceil(node.hp)}/${node.maxHp}`, locked: false };
    }
    return null;
  }

  function togglePointerLock() {
    if (hasAnyModalOpen()) return;
    if (viewMode === 'orbit') setViewMode('fps');
    if (document.pointerLockElement === canvas) {
      if (document.exitPointerLock) document.exitPointerLock();
    } else if (canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (e) {}
    }
  }

  document.addEventListener('pointerlockchange', () => {
    isPointerLocked = document.pointerLockElement === canvas;
    pointerLockBtn.classList.toggle('locked', isPointerLocked);
    pointerLockBtn.textContent = isPointerLocked ? 'Esc to Unlock' : 'Mouse Look';
    if (isPointerLocked) {
      tooltip.classList.add('hidden');
      showToast('Mouse Look ON — Move to aim, Click to mine, Esc to unlock.');
    }
  });

  canvas.addEventListener('pointerdown', e => {
    if (!gameStarted || hasAnyModalOpen()) return;
    if (isPointerLocked) {
      if (e.button === 0) handleAction(getCrosshairHit());
      return;
    }
    isDragging = true;
    dragDistance = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (!gameStarted || hasAnyModalOpen()) return;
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
        player.yaw -= dx * 0.0052;
        player.pitch = Math.max(-1.22, Math.min(1.08, player.pitch - dy * 0.0046));
      } else if (e.buttons === 2) {
        const right = new THREE.Vector3();
        camera.getWorldDirection(right);
        right.y = 0;
        right.normalize();
        const side = new THREE.Vector3().crossVectors(right, new THREE.Vector3(0, 1, 0)).normalize();
        camState.goalTarget.addScaledVector(side, -dx * 0.045);
        camState.goalTarget.addScaledVector(right, dy * 0.045);
        camState.goalTarget.x = Math.max(-52, Math.min(52, camState.goalTarget.x));
        camState.goalTarget.z = Math.max(-52, Math.min(52, camState.goalTarget.z));
      } else {
        camState.goalTheta -= dx * 0.0068;
        camState.goalPhi = Math.max(0.28, Math.min(1.38, camState.goalPhi - dy * 0.0058));
      }
      tooltip.classList.add('hidden');
      return;
    }

    const hit = viewMode === 'orbit' ? getInteractiveHit(e.clientX, e.clientY) : null;
    if (hit) {
      canvas.classList.add('pointer-hover');
      const d = hit.userData;
      if (d.interactType === 'bench') {
        document.getElementById('tt-title').textContent = '⚒ Crafting Bench';
        document.getElementById('tt-desc').textContent = 'Craft & upgrade your pickaxe';
        document.getElementById('tt-cost').textContent = 'Click to open';
        document.getElementById('tt-cost').className = 'tt-cost';
      } else if (d.interactType === 'villager') {
        document.getElementById('tt-title').textContent = '💰 Ore Trader Villager';
        document.getElementById('tt-desc').textContent = 'Sell mined ores for cash';
        document.getElementById('tt-cost').textContent = 'Click to trade';
        document.getElementById('tt-cost').className = 'tt-cost';
      } else if (d.interactType === 'ore') {
        const node = oreNodes[d.oreIdx];
        const req = requiredPickaxeForOre(node.ore);
        const can = getEquippedPickaxe().maxOreTier >= node.ore.tier;
        document.getElementById('tt-title').textContent = `${node.ore.rainbow ? '🌈' : '⛏'} ${node.ore.name} [${node.ore.rarity}]`;
        document.getElementById('tt-desc').textContent = `HP ${Math.ceil(node.hp)}/${node.maxHp}`;
        document.getElementById('tt-cost').textContent = can ? 'Click to mine' : `Need ${req.name}`;
        document.getElementById('tt-cost').className = 'tt-cost' + (can ? '' : ' unaffordable');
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
    if (!gameStarted || isPointerLocked || hasAnyModalOpen()) return;
    isDragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (dragDistance < 8 && e.button === 0) {
      if (viewMode === 'orbit') handleAction(getInteractiveHit(e.clientX, e.clientY));
      else handleAction(getInteractiveHit(e.clientX, e.clientY, 12.5) || getCrosshairHit());
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    if (!gameStarted || hasAnyModalOpen()) return;
    e.preventDefault();
    camState.goalRadius = Math.max(10, Math.min(88, camState.goalRadius + e.deltaY * 0.025));
  }, { passive: false });

  function goHome() {
    player.pos.set(0, 0, 4.4);
    player.velY = 0;
    player.yaw = 0;
    player.pitch = -0.08;
    showToast('Returned to the Crafting Bench!');
  }

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (!gameStarted) return;
    if (e.code === 'Escape' && hasAnyModalOpen()) {
      closeCraftModal();
      closeSellModal();
      return;
    }
    if (e.code === 'KeyC') {
      if (craftOpen) closeCraftModal();
      else openCraftModal();
      return;
    }
    if (e.code === 'KeyX') {
      if (sellOpen) closeSellModal();
      else openSellModal();
      return;
    }
    if (hasAnyModalOpen()) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (viewMode !== 'orbit' && player.grounded) {
        player.velY = 8.4;
        player.grounded = false;
        sfxJump();
        spawnParticles(new THREE.Vector3(player.pos.x, 0.1, player.pos.z), 0xe2e8f0, 5, 1.7);
      }
    } else if (e.code === 'KeyV') {
      const next = viewMode === 'fps' ? 'tps' : (viewMode === 'tps' ? 'orbit' : 'fps');
      setViewMode(next);
      showToast(next === 'fps' ? '1st-Person Stickman' : (next === 'tps' ? '3rd-Person Stickman' : 'Map Overview'));
    } else if (e.code === 'KeyH') {
      goHome();
    } else if (e.code === 'KeyL') {
      togglePointerLock();
    } else if (e.code === 'KeyF') {
      handleAction(getCrosshairHit());
    } else if (e.code === 'KeyE') {
      const hit = getCrosshairHit();
      if (hit && hit.userData.interactType === 'villager') {
        openSellModal();
      } else if (hit && hit.userData.interactType === 'bench') {
        openCraftModal();
      } else if (Math.hypot(player.pos.x - VILLAGER_POS.x, player.pos.z - VILLAGER_POS.z) < 3.6) {
        openSellModal();
      } else if (Math.hypot(player.pos.x, player.pos.z) < 4.2) {
        openCraftModal();
      }
    }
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
    if (state.hintDismissed) document.getElementById('hint-pill').classList.add('faded');
    setViewMode('fps');
    syncPickaxeVisual();
    updateHUD();
  });

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => setViewMode(btn.dataset.view));
  });
  document.getElementById('btn-craft-open').addEventListener('click', openCraftModal);
  document.getElementById('btn-craft-quick').addEventListener('click', openCraftModal);
  document.getElementById('btn-craft-close').addEventListener('click', closeCraftModal);
  document.getElementById('btn-sell-open').addEventListener('click', openSellModal);
  document.getElementById('btn-sell-quick').addEventListener('click', openSellModal);
  document.getElementById('btn-sell-close').addEventListener('click', closeSellModal);
  document.getElementById('btn-sell-all').addEventListener('click', sellAllOres);
  document.getElementById('btn-home').addEventListener('click', goHome);
  pointerLockBtn.addEventListener('click', togglePointerLock);

  const soundBtn = document.getElementById('btn-sound');
  soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
  soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    saveState();
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.remove('hidden');
  });
  document.getElementById('btn-reset-cancel').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.add('hidden');
  });
  document.getElementById('btn-reset-confirm').addEventListener('click', resetAll);

  // =========================================================================
  // 13. MAIN LOOP
  // =========================================================================
  syncPickaxeVisual();
  updateHUD();

  let prevTime = performance.now();
  let elapsed = 0;
  let saveTimer = 0;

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

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1.0;
        elComboPill.style.display = 'none';
      }
    }

    // Rainbow Ruby hue cycle (powers all Ruby ores, sky beacons, & Ruby pickaxe!)
    const rbHue = (elapsed * 0.28) % 1;
    oreTierMats.ruby.color.setHSL(rbHue, 0.96, 0.56);
    oreTierMats.ruby.emissive.setHSL((rbHue + 0.08) % 1, 1.0, 0.46);
    rainbowBeaconMats.forEach(bm => {
      bm.color.setHSL(rbHue, 1.0, 0.6);
      bm.opacity = 0.2 + Math.sin(elapsed * 3.8) * 0.08;
    });
    if (getEquippedPickaxe().rainbow) {
      pickBladeMat.color.setHSL(rbHue, 0.98, 0.58);
      pickBladeMat.emissive.setHSL((rbHue + 0.1) % 1, 1.0, 0.44);
    }

    // Animate bench showcase pickaxe & ring
    benchPickShowcase.rotation.y += dt * 1.1;
    benchPickShowcase.position.y = 1.72 + Math.sin(elapsed * 2.5) * 0.09;
    benchRingMat.opacity = 0.45 + Math.sin(elapsed * 2.8) * 0.18;

    // Drifting Minecraft clouds
    clouds.forEach(c => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 105) c.position.x = -105;
    });

    // Update ore nodes (respawn + relocate rare ores!)
    for (const node of oreNodes) {
      if (node.respawnTimer > 0) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          if (node.ore.tier >= 3) {
            const spot = findOreSpot(node.ore);
            node.x = spot.x;
            node.z = spot.z;
            node.group.position.set(spot.x, 0, spot.z);
          }
          node.hp = node.maxHp;
          node.cluster.visible = true;
          node.cluster.scale.setScalar(0.15);
          animatedPopups.push({ obj: node.cluster, t: 0 });
          if (node.beacon) node.beacon.visible = true;
          node.ring.material.opacity = node.ore.rainbow ? 0.78 : (node.ore.id === 'stone' ? 0.25 : 0.44);
        }
      } else {
        node.shake = Math.max(0, node.shake - dt * 5.2);
        node.cluster.position.x = Math.sin(node.shake * Math.PI * 3) * 0.14 * node.shake;
        if (node.ore.rainbow) {
          node.ring.material.color.setHSL(rbHue, 1.0, 0.58);
          node.ring.material.opacity = 0.62 + Math.sin(elapsed * 4.5 + node.idx) * 0.18;
        }
      }
    }

    // Pop-in animations
    for (let i = animatedPopups.length - 1; i >= 0; i--) {
      const a = animatedPopups[i];
      a.t += dt * 3.8;
      if (a.t >= 1) {
        a.obj.scale.setScalar(1);
        animatedPopups.splice(i, 1);
      } else {
        const s = 1 - Math.pow(1 - a.t, 3) + Math.sin(a.t * Math.PI) * 0.22;
        a.obj.scale.setScalar(Math.max(0.05, s));
      }
    }

    // Animate Villager NPC (gentle idle bob & faces player when close!)
    vBody.position.y = Math.sin(elapsed * 2.1) * 0.035;
    vRingMat.opacity = 0.45 + Math.sin(elapsed * 3.1) * 0.2;
    const vdx = player.pos.x - VILLAGER_POS.x;
    const vdz = player.pos.z - VILLAGER_POS.z;
    if (Math.hypot(vdx, vdz) < 16) {
      vBody.rotation.y = Math.atan2(vdx, vdz);
    }

    // Player movement
    let moving = false;
    if (gameStarted && !hasAnyModalOpen() && viewMode !== 'orbit') {
      const moveSpeed = 7.8;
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
        const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
        const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
        player.pos.x += (fx * moveF + rx * moveR) * moveSpeed * dt;
        player.pos.z += (fz * moveF + rz * moveR) * moveSpeed * dt;
        player.walkPhase += dt * 11.5;
        player.stepTimer -= dt;
        if (player.grounded && player.stepTimer <= 0) {
          player.stepTimer = 0.34;
          spawnParticles(new THREE.Vector3(player.pos.x, 0.08, player.pos.z), 0xdce6f0, 2, 0.85);
        }
      }

      const wasGrounded = player.grounded;
      player.velY -= 21.5 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= 0) {
        player.pos.y = 0;
        if (!wasGrounded && player.velY < -3) spawnParticles(new THREE.Vector3(player.pos.x, 0.08, player.pos.z), 0xe2e8f0, 4, 1.4);
        player.velY = 0;
        player.grounded = true;
      }

      // World border clamp
      const maxWalk = WORLD_HALF - 2.5;
      player.pos.x = Math.max(-maxWalk, Math.min(maxWalk, player.pos.x));
      player.pos.z = Math.max(-maxWalk, Math.min(maxWalk, player.pos.z));

      // Gentle push-out from Crafting Bench & Villager NPC
      const bDist = Math.hypot(player.pos.x, player.pos.z);
      if (bDist < 1.65 && bDist > 0.001) {
        player.pos.x = (player.pos.x / bDist) * 1.65;
        player.pos.z = (player.pos.z / bDist) * 1.65;
      }
      const pdx = player.pos.x - VILLAGER_POS.x;
      const pdz = player.pos.z - VILLAGER_POS.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 1.35 && pDist > 0.001) {
        player.pos.x = VILLAGER_POS.x + (pdx / pDist) * 1.35;
        player.pos.z = VILLAGER_POS.z + (pdz / pDist) * 1.35;
      }
    }

    // Pickaxe swing animation
    let swingAngle = 0;
    if (player.swingActive) {
      player.swingTime += dt;
      const p = player.swingTime / player.swingDuration;
      if (p < 0.25) swingAngle = -0.65 * (p / 0.25);
      else if (p < 0.56) {
        const t = (p - 0.25) / 0.31;
        swingAngle = -0.65 + 1.95 * t;
        if (!player.swingHitDone && t >= 0.45) {
          player.swingHitDone = true;
          if (player.swingTarget && player.swingTarget.userData.interactType === 'ore') {
            strikeOreNode(oreNodes[player.swingTarget.userData.oreIdx]);
          }
        }
      } else if (p < 1.0) {
        swingAngle = 1.3 * (1 - (p - 0.56) / 0.44);
      } else {
        player.swingActive = false;
      }
    }

    // Animate Stickman Rig & FPS Viewmodel
    stickman.position.copy(player.pos);
    stickman.rotation.y = player.yaw;
    const bob = moving && player.grounded ? Math.abs(Math.sin(player.walkPhase)) * 0.08 : Math.sin(elapsed * 2.5) * 0.02;
    stickBody.position.y = bob;
    const legSwing = moving && player.grounded ? Math.sin(player.walkPhase) * 0.72 : (player.grounded ? 0 : 0.35);
    leftLeg.rotation.x = legSwing;
    rightLeg.rotation.x = -legSwing;
    leftArm.rotation.x = -legSwing * 0.65;
    rightArm.rotation.x = swingAngle > 0 || player.swingActive ? -swingAngle * 1.15 - 0.35 : legSwing * 0.55;

    const fpBobX = moving && player.grounded ? Math.sin(player.walkPhase) * 0.024 : 0;
    const fpBobY = moving && player.grounded ? Math.abs(Math.cos(player.walkPhase)) * 0.028 : Math.sin(elapsed * 2.2) * 0.008;
    fpRightPivot.position.set(0.42 + fpBobX, -0.38 - fpBobY, -0.56 + (swingAngle > 0 ? -0.1 : 0));
    fpRightPivot.rotation.set(-swingAngle * 0.95, 0, swingAngle * 0.2);
    fpLeftArm.position.set(-0.42 - fpBobX * 0.6, -0.39 - fpBobY * 0.8, -0.58);

    // Update particles & floating popups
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
        p.mesh.scale.setScalar(Math.max(0.01, 1 - p.life / p.maxLife));
      }
    }

    for (let i = floatingPopups.length - 1; i >= 0; i--) {
      const fp = floatingPopups[i];
      fp.life += dt;
      if (fp.life >= fp.maxLife) {
        fp.el.remove();
        floatingPopups.splice(i, 1);
      } else {
        fp.pos.y += fp.vy * dt;
        projVec.copy(fp.pos).project(camera);
        if (projVec.z > 1) { fp.el.style.opacity = '0'; continue; }
        fp.el.style.left = ((projVec.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        fp.el.style.top = ((-projVec.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        fp.el.style.opacity = (1 - Math.pow(fp.life / fp.maxLife, 1.8)).toFixed(2);
      }
    }

    // Screen shake
    let sx = 0, sy = 0;
    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt * 1.7);
      sx = (Math.random() - 0.5) * screenShake;
      sy = (Math.random() - 0.5) * screenShake;
    }

    // Camera modes
    if (!gameStarted) {
      fpsViewmodel.visible = false;
      headGroup.visible = true;
      leftArm.visible = true;
      rightArm.visible = true;
      camState.goalTheta += dt * 0.16;
      camState.goalPhi = 0.9;
      camState.goalRadius = 26;
      const k = 1 - Math.exp(-8 * dt);
      camState.theta += (camState.goalTheta - camState.theta) * k;
      camState.phi += (camState.goalPhi - camState.phi) * k;
      camState.radius += (camState.goalRadius - camState.radius) * k;
      camera.position.set(
        camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta),
        1.2 + camState.radius * Math.cos(camState.phi),
        camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta)
      );
      camera.lookAt(0, 1.0, 0);
    } else if (viewMode === 'fps') {
      fpsViewmodel.visible = true;
      camera.position.set(player.pos.x + sx * 0.35, player.pos.y + 1.68 + bob * 0.65 + sy * 0.35, player.pos.z);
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
      if (!hasAnyModalOpen()) {
        const panSpeed = 16 * dt;
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
        if (keys.KeyW || keys.ArrowUp) camState.goalTarget.addScaledVector(forward, panSpeed);
        if (keys.KeyS || keys.ArrowDown) camState.goalTarget.addScaledVector(forward, -panSpeed);
        if (keys.KeyD || keys.ArrowRight) camState.goalTarget.addScaledVector(right, panSpeed);
        if (keys.KeyA || keys.ArrowLeft) camState.goalTarget.addScaledVector(right, -panSpeed);
        camState.goalTarget.x = Math.max(-52, Math.min(52, camState.goalTarget.x));
        camState.goalTarget.z = Math.max(-52, Math.min(52, camState.goalTarget.z));
      }
      const k = 1 - Math.exp(-8.5 * dt);
      camState.theta += (camState.goalTheta - camState.theta) * k;
      camState.phi += (camState.goalPhi - camState.phi) * k;
      camState.radius += (camState.goalRadius - camState.radius) * k;
      camState.target.lerp(camState.goalTarget, k);
      camera.position.set(
        camState.target.x + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta) + sx,
        camState.target.y + camState.radius * Math.cos(camState.phi) + sy,
        camState.target.z + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta)
      );
      camera.lookAt(camState.target);
    }

    // Crosshair aim prompt
    if (gameStarted && !hasAnyModalOpen() && viewMode !== 'orbit') {
      const prompt = getPrompt(getCrosshairHit());
      crosshairEl.classList.toggle('active-target', !!prompt && !prompt.locked);
      crosshairEl.classList.toggle('locked-target', !!prompt && prompt.locked);
      if (prompt) {
        aimPrompt.textContent = prompt.text;
        aimPrompt.classList.toggle('locked', !!prompt.locked);
        aimPrompt.classList.remove('hidden');
      } else {
        aimPrompt.classList.add('hidden');
      }
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
