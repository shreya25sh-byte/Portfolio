/* Design Jenga, real physics.
   three.js draws it; Rapier (a rigid-body physics engine) moves it. Nothing about a pull or a fall is scripted:
   you drag a block out along its length, its neighbours feel the friction, and the tower stands or falls on its own.
   The one game rule layered on top: a real process step is load-bearing. Pull one and the tower above it creaks,
   sways, and, if you keep going, comes down. Shortcut blocks slide out clean and get stacked on top, like real Jenga.
   Loaded lazily by main.js; the CSS tower stays as the fallback. */
import * as THREE from "./vendor/three.module.min.js";
import RAPIER from "./vendor/rapier.es.js";

export default async function initJenga3D(root, { CORE, FLUFF, say, onScore, onEnd }) {
  await RAPIER.init();
  const scene3 = root.querySelector("#jg-scene");
  const L = 3, H = 0.6, W = 1, GAP = 0.035;            // block: length, height, width (a real Jenga block is 15:3:5)
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touchOnly = matchMedia("(hover: none)").matches;
  const HINT = touchOnly
    ? '<span class="mono">Tap a block to read it · tap again to pull · drag empty space to spin</span>'
    : '<span class="mono">Hover to read a block · drag or click to pull · drag empty space to spin</span>';

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = "jenga__canvas";
  scene3.appendChild(renderer.domElement);
  const cv = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  const target = new THREE.Vector3(0, 2.3, 0);
  let theta = 0.72, phi = 0.34, radius = 13, baseRadius = 13, vTheta = 0, idle = 0, shake = 0;
  const placeCam = () => {
    camera.position.set(target.x + radius * Math.cos(phi) * Math.sin(theta), target.y + radius * Math.sin(phi), target.z + radius * Math.cos(phi) * Math.cos(theta));
    camera.lookAt(target);
  };

  // soft studio reflections so the lacquered wood catches light along its rounded edges
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x2b2522, side: THREE.BackSide })));
  [[0, 12, 0, 18, 1, 18, 0xfff1dd, 2.2], [14, 4, 6, 1, 8, 10, 0xffe3c4, 1.4], [-14, 5, -4, 1, 6, 8, 0xff8cc6, 0.9]].forEach(([x, y, z, w, h, d, c, k]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); studio.add(m);
  });
  scene.environment = pmrem.fromScene(studio, 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x2a2018, 0.45));
  const key = new THREE.DirectionalLight(0xffe6c7, 2.6);
  key.position.set(6, 12, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 11, bottom: -5, near: 1, far: 34 });
  key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3fa4, 0.9);
  rim.position.set(-7, 6, -7);
  scene.add(rim);

  // the table: a dark felt-like top with a soft pool of light under the tower
  const tableTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d"), gr = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    gr.addColorStop(0, "#4a3f38"); gr.addColorStop(0.55, "#2a2421"); gr.addColorStop(1, "#1b1918");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,240,220,${Math.random() * 0.025})`; g.fillRect(Math.random() * 512, Math.random() * 512, 1, 1); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const table = new THREE.Mesh(new THREE.CircleGeometry(16, 96), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.2 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
  scene.add(table);

  // ---------- wood ----------
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const woodCanvas = (w, h, rings, tone) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d");
    const base = [238 - tone * 18, 196 - tone * 22, 142 - tone * 26];
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${base[0]},${base[1]},${base[2]})`); grad.addColorStop(1, `rgb(${base[0] - 14},${base[1] - 18},${base[2] - 20})`);
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    if (rings) {
      const cx = w * (0.3 + rnd() * 0.4), cy = h * (1.1 + rnd() * 0.6);
      for (let r = w * 1.2; r > 3; r -= 5 + rnd() * 6) { g.strokeStyle = `rgba(140,85,35,${0.1 + rnd() * 0.14})`; g.lineWidth = 1.5 + rnd(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
    } else {
      // long grain with a little figure: wavy lines, a darker streak or two, the odd pin knot
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(135,80,32,${0.05 + rnd() * 0.13})`; g.lineWidth = 0.8 + rnd() * 2.2;
        const y = rnd() * h, f = 40 + rnd() * 80, a = 1.5 + rnd() * 4, ph = rnd() * 6;
        g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w; x += 12) g.lineTo(x, y + Math.sin(x / f + ph) * a);
        g.stroke();
      }
      if (rnd() < 0.35) { const kx = rnd() * w, ky = rnd() * h; for (let r = 14; r > 1; r -= 3) { g.strokeStyle = `rgba(110,60,20,${0.18})`; g.beginPath(); g.ellipse(kx, ky, r * 2.2, r, 0, 0, Math.PI * 2); g.stroke(); } }
    }
    return { c, g };
  };
  const stamp = (g, text, w, h, size) => {
    // letterpress: a light lower edge under dark ink so the label reads as pressed into the wood
    g.textAlign = "center"; g.textBaseline = "middle";
    let fs = size; const t = text.toUpperCase();
    g.font = `700 ${fs}px "Geist", system-ui, sans-serif`;
    const words = t.split(" "), lines = [];
    const fit = () => { lines.length = 0; let line = ""; words.forEach((wd) => { const test = line ? line + " " + wd : wd; if (g.measureText(test).width > w * 0.86 && line) { lines.push(line); line = wd; } else line = test; }); lines.push(line); };
    fit();
    while ((lines.length * fs * 1.08 > h * 0.8 || lines.some((l) => g.measureText(l).width > w * 0.9)) && fs > 12) { fs -= 2; g.font = `700 ${fs}px "Geist", system-ui, sans-serif`; fit(); }
    const lh = fs * 1.08, y0 = h / 2 - ((lines.length - 1) * lh) / 2 + 2;
    lines.forEach((ln, i) => {
      g.fillStyle = "rgba(255,236,205,.55)"; g.fillText(ln, w / 2 + 1, y0 + i * lh + 2);
      g.fillStyle = "#2e1a08"; g.fillText(ln, w / 2, y0 + i * lh);
    });
  };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  // a box with rounded edges and smooth normals across them, so every edge picks up a highlight
  const roundedBox = (w, h, d, r) => {
    const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), inner = new THREE.Vector3();
    // pull the grid lines next to each face edge in to within r, so the rounding has vertices to bend
    const remap = (u, hv) => { const a = Math.abs(u), s = Math.sign(u); if (a > 0.49) return s * hv; if (a > 0.3) return s * (hv - r * 0.45); if (a > 0.15) return s * (hv - r); return u * 2 * (hv - r); };
    for (let i = 0; i < p.count; i++) {
      v.set(remap(p.getX(i), half[0]), remap(p.getY(i), half[1]), remap(p.getZ(i), half[2]));
      inner.set(THREE.MathUtils.clamp(v.x, -half[0] + r, half[0] - r), THREE.MathUtils.clamp(v.y, -half[1] + r, half[1] - r), THREE.MathUtils.clamp(v.z, -half[2] + r, half[2] - r));
      const off = v.clone().sub(inner);
      // texture coordinates follow the final shape, so a label keeps its proportions instead of stretching with the edge band
      const fx = n.getX(i), fy = n.getY(i), fz = n.getZ(i), xn = v.x / w + 0.5, yn = v.y / h + 0.5, zn = v.z / d + 0.5;
      if (Math.abs(fx) > 0.5) uv.setXY(i, fx > 0 ? 1 - zn : zn, yn);
      else if (Math.abs(fy) > 0.5) uv.setXY(i, xn, fy > 0 ? 1 - zn : zn);
      else uv.setXY(i, fz > 0 ? xn : 1 - xn, yn);
      if (off.lengthSq() > 1e-10) { off.normalize(); v.copy(inner).addScaledVector(off, r); n.setXYZ(i, off.x, off.y, off.z); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  };
  const geo = roundedBox(L, H, W, 0.05);
  const makeMats = (name, tone) => {
    const side = woodCanvas(1024, 205, false, tone); stamp(side.g, name, 1024, 205, 64);
    const end = woodCanvas(340, 205, true, tone); stamp(end.g, name, 340, 205, 40);
    const top = woodCanvas(1024, 340, false, tone);
    const m = (c) => { const t = tex(c); return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.58, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.7, emissive: 0xff3fa4, emissiveIntensity: 0 }); };
    const e = m(end.c), s = m(side.c), tp = m(top.c);
    return [e, e, tp, tp, s, s];                                          // BoxGeometry faces: +x, -x, +y, -y, +z, -z
  };

  // ---------- physics ----------
  const G = 30;                                                           // a little under scale gravity: falls read clearly
  let world, blocks = [], dead = false, won = false, score = 0, held = null, settleUntil = 0, endT = 0, topCount = 0, topLayer = null;
  const qFrom = (rb) => { const r = rb.rotation(); return new THREE.Quaternion(r.x, r.y, r.z, r.w); };
  const vFrom = (o) => new THREE.Vector3(o.x, o.y, o.z);
  const newWorld = () => {
    if (world) world.free();
    world = new RAPIER.World({ x: 0, y: -G, z: 0 });
    world.timestep = 1 / 120;
    world.integrationParameters.numSolverIterations = 8;
    world.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -0.5, 0).setFriction(0.75).setRestitution(0.1));
  };
  const addBody = (b, pos, quat) => {
    const rb = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation({ x: quat.x, y: quat.y, z: quat.z, w: quat.w })
      .setLinearDamping(0.08).setAngularDamping(0.35).setCanSleep(true).setCcdEnabled(true));
    const col = world.createCollider(RAPIER.ColliderDesc.cuboid((L * b.k) / 2, H / 2, W / 2).setFriction(0.52).setRestitution(0.12).setDensity(1), rb);
    b.rb = rb; b.col = col; col.userData = b;
    rb.sleep();
  };
  const slot = (li, bi) => {
    const rot = li % 2 === 1, off = (bi - 1) * (W + GAP);
    return { pos: new THREE.Vector3(rot ? off : 0, H / 2 + li * H, rot ? 0 : off), quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot ? Math.PI / 2 : 0) };
  };

  // ---------- sound: synthesised wood knocks, a scrape while you pull, a creak when it's load-bearing ----------
  let ac = null, muted = false, scrape = null, lastKnock = 0;
  const audio = () => {
    if (ac || muted) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ac.noise = buf;
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.8;
      const gn = ac.createGain(); gn.gain.value = 0;
      src.connect(f).connect(gn).connect(ac.destination); src.start();
      scrape = gn;
    } catch { ac = null; }
  };
  const knock = (strength) => {
    if (!ac || muted || ac.state !== "running") return;
    const now = ac.currentTime; if (now - lastKnock < 0.035) return; lastKnock = now;
    const v = Math.min(0.5, 0.05 + strength * 0.45);
    const src = ac.createBufferSource(); src.buffer = ac.noise;
    const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 650 + Math.random() * 900; f.Q.value = 6;
    const gn = ac.createGain(); gn.gain.setValueAtTime(v, now); gn.gain.exponentialRampToValueAtTime(0.0008, now + 0.09 + Math.random() * 0.05);
    src.connect(f).connect(gn).connect(ac.destination); src.start(now, Math.random() * 0.5, 0.16);
  };
  const creak = () => {
    if (!ac || muted || ac.state !== "running") return;
    const now = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), gn = ac.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(70, now); o.frequency.linearRampToValueAtTime(52 + Math.random() * 20, now + 0.5);
    f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 9;
    gn.gain.setValueAtTime(0.0001, now); gn.gain.linearRampToValueAtTime(0.12, now + 0.08); gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    o.connect(f).connect(gn).connect(ac.destination); o.start(now); o.stop(now + 0.65);
  };
  const ctrl = root.querySelector(".jenga__ctrl");
  const muteBtn = document.createElement("button");
  muteBtn.type = "button"; muteBtn.className = "jenga__mute";
  const SPK = '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none"/>';
  const ICON_ON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${SPK}<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>`;
  const ICON_OFF = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${SPK}<path d="m16 9.5 5 5m0-5-5 5"/></svg>`;
  const muteLabel = () => { muteBtn.innerHTML = muted ? ICON_OFF : ICON_ON; const l = muted ? "Turn sound on" : "Mute sound"; muteBtn.setAttribute("aria-label", l); muteBtn.title = l; };
  muteBtn.addEventListener("click", () => { muted = !muted; if (muted && scrape) scrape.gain.value = 0; if (!muted) { audio(); ac && ac.resume(); } muteLabel(); });
  muteLabel(); ctrl && ctrl.prepend(muteBtn);

  // ---------- build / rebuild ----------
  const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const meshes = new Map();
  const layout = () => {
    // one shortcut per layer (2 real steps + 1 shortcut), so pulling any shortcut leaves a layer that holds
    const cores = shuffle(CORE.map((c) => ({ name: c[1], why: c[2], proof: c[3], core: true })));
    const fluff = shuffle(FLUFF.map((f) => ({ name: f[1], why: f[2], core: false })));
    const layers = Math.min(fluff.length, Math.floor(cores.length / 2));
    const out = [];
    for (let li = 0; li < layers; li++) {
      const row = shuffle([cores[li * 2], cores[li * 2 + 1], fluff[li]]);
      row.forEach((d, bi) => out.push({ ...d, li, bi }));
    }
    return out;
  };
  const meshFor = (d) => {
    if (!meshes.has(d.name)) {
      const tone = rnd();
      const m = new THREE.Mesh(geo, makeMats(d.name, tone));
      m.castShadow = m.receiveShadow = true; scene.add(m);
      meshes.set(d.name, m);
    }
    return meshes.get(d.name);
  };
  let flyIn = null;
  const build = (animate) => {
    const from = new Map(blocks.map((b) => [b.name, { p: b.mesh.position.clone(), q: b.mesh.quaternion.clone() }]));
    newWorld();
    dead = won = false; score = 0; onScore(0); held = null; endT = 0; topCount = 0;
    root.classList.remove("is-down", "is-won");
    blocks = layout().map((d) => {
      const b = { ...d, k: 1 + (rnd() - 0.5) * 0.004, mesh: meshFor(d), home: slot(d.li, d.bi), out: false, onTop: false, warned: false, glow: 0 };
      b.mesh.scale.set(b.k, 1, 1);
      // real blocks are never perfectly square: a hair of yaw and offset each
      b.home.quat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 0.004));   // under the gap between blocks, so neighbours never touch side to side
      b.home.pos.x += (rnd() - 0.5) * 0.008; b.home.pos.z += (rnd() - 0.5) * 0.008;
      return b;
    });
    blocks.forEach((b) => b.mesh.material.forEach((m) => (m.emissiveIntensity = 0)));
    if (animate && !reduced && from.size) {
      // rebuild: every block flies from wherever it landed back into a freshly shuffled tower, bottom layer first
      flyIn = { t: 0, from };
      blocks.forEach((b) => (b.rb = null));
    } else blocks.forEach((b) => addBody(b, b.home.pos, b.home.quat));
    settleUntil = performance.now() + 600;
    say(HINT);
  };

  // ---------- interaction ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hovered = null, drag = null, orbit = null;
  const pick = (x, y) => {
    const r = cv.getBoundingClientRect();
    ptr.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(blocks.filter((b) => !b.out && b.rb).map((b) => b.mesh))[0];
    return hit ? blocks.find((b) => b.mesh === hit.object) : null;
  };
  const sayBlock = (b) => say(b.proof ? `<b>${b.name}</b> · ${b.proof}` : `<b>${b.name}</b>`);
  const setHover = (b) => {
    if (b === hovered) return;
    hovered = b; idle = 0;
    cv.style.cursor = b ? "grab" : "default";
    if (b && !held) sayBlock(b);
    else if (!b && !held && !dead && !won && touchOnly) say(HINT);
  };
  // the block's long axis, in world space and as a direction on screen
  const axisOf = (b) => new THREE.Vector3(1, 0, 0).applyQuaternion(qFrom(b.rb)).setY(0).normalize();
  const screenDir = (b, axis) => {
    const p = vFrom(b.rb.translation()), a = p.clone().project(camera), c = p.clone().add(axis).project(camera), r = cv.getBoundingClientRect();
    return new THREE.Vector2((c.x - a.x) * r.width / 2, -(c.y - a.y) * r.height / 2);   // pixels per world unit along the axis
  };
  const grab = (b, e, auto) => {
    // one hand, one block: wait until the bad habit you just pulled has been set down on top
    if (blocks.some((o) => o.carry)) return false;
    audio(); ac && ac.state === "suspended" && ac.resume();
    const axis = axisOf(b), sd = screenDir(b, axis);
    // a tap pushes the block out of whichever end faces away from you, the way you'd poke it through
    const toCam = new THREE.Vector3().subVectors(camera.position, vFrom(b.rb.translation())).setY(0);
    const dir = Math.sign(axis.dot(toCam)) || 1;
    const at = vFrom(b.rb.translation()).sub(b.home.pos).dot(axis);
    held = { b, axis, sd, start: b.home.pos.clone(), at, x0: e.clientX, y0: e.clientY, want: at, auto: auto ? (Math.abs(at) > 0.05 ? Math.sign(at) : dir) : 0, moved: false };
    // while held, the block follows your hand exactly (kinematic) and shoves its neighbours through real contacts and friction
    b.rb.setBodyType(RAPIER.RigidBodyType.KinematicVelocityBased, true); b.rb.wakeUp();
    // a shortcut is loose in the tower and slides out clean; a real step grips the blocks it carries
    b.col.setFrictionCombineRule(b.core ? RAPIER.CoefficientCombineRule.Average : RAPIER.CoefficientCombineRule.Min);
    b.col.setFriction(b.core ? 0.55 : 0.04);
    cv.style.cursor = "grabbing";
    sayBlock(b);
  };
  const release = () => {
    if (!held) return;
    const b = held.b;
    if (b.rb && !b.out && !b.carry) { b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); b.col.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average); b.col.setFriction(0.52); if (b.core && !dead && b.warned) say(`<b>Phew.</b> ${b.name} is a real step, so it stays.`); }
    held = null; cv.style.cursor = hovered ? "grab" : "default";
    if (scrape) scrape.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  };
  let tapArm = null;
  cv.addEventListener("pointerdown", (e) => {
    if (flyIn) return;
    cv.setPointerCapture(e.pointerId);
    const b = dead || won ? null : pick(e.clientX, e.clientY);
    if (b) {
      const arming = e.pointerType !== "mouse" && tapArm !== b;
      if (arming) { tapArm = b; setHover(b); sayBlock(b); }
      drag = { b, x: e.clientX, y: e.clientY, pending: true, arming };
    } else orbit = { x: e.clientX, y: e.clientY };
  });
  // a touch that lands on a block is a pull, not a page scroll
  cv.addEventListener("touchstart", (e) => { const t = e.touches[0]; if (t && !dead && !won && pick(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
  cv.addEventListener("pointermove", (e) => {
    if (orbit) { const dx = e.clientX - orbit.x, dy = e.clientY - orbit.y; vTheta = -dx * 0.008; theta += vTheta; phi = THREE.MathUtils.clamp(phi + dy * 0.004, 0.05, 1.1); orbit = { x: e.clientX, y: e.clientY }; idle = 0; return; }
    if (drag && drag.pending && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.pending = false; grab(drag.b, { clientX: drag.x, clientY: drag.y }, false); }
    if (held && !held.auto) {
      const d = new THREE.Vector2(e.clientX - held.x0, e.clientY - held.y0), s = held.sd, len2 = s.lengthSq() || 1;
      held.want = THREE.MathUtils.clamp(held.at + d.dot(s) / len2, -L * 1.25, L * 1.25);
      return;
    }
    if (e.pointerType === "mouse" && !held && !drag) setHover(dead || won ? null : pick(e.clientX, e.clientY));
  });
  const up = () => {
    if (drag && drag.pending && !drag.arming && !dead && !won) grab(drag.b, { clientX: drag.x, clientY: drag.y }, true);
    else if (held && !held.auto) release();
    drag = null; orbit = null;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", () => { release(); drag = null; orbit = null; });
  cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !held) setHover(null); });

  // ---------- rules ----------
  const above = (b) => blocks.filter((o) => o !== b && o.rb && !o.out && o.rb.translation().y > b.rb.translation().y + H * 0.5);
  const collapse = (b, dirV) => {
    if (dead) return;
    dead = true; root.classList.add("is-down");
    const pulled = held && held.b, pv = pulled && pulled.rb.linvel();
    release();
    if (pulled && pv) pulled.rb.setLinvel(pv, true);
    // the section above loses its footing: give it the push a sudden shift of weight would, toward the side you pulled from
    const side = new THREE.Vector3(-dirV.z, 0, dirV.x);
    above(b).forEach((o) => {
      const hgt = o.rb.translation().y, m = o.rb.mass(), k = 0.9 + hgt * 0.22;
      o.rb.wakeUp();
      o.rb.applyImpulse({ x: (dirV.x * 1.6 + side.x * (Math.random() - 0.5)) * m * k, y: 0.4 * m, z: (dirV.z * 1.6 + side.z * (Math.random() - 0.5)) * m * k }, true);
      o.rb.applyTorqueImpulse({ x: (Math.random() - 0.5) * m * 1.2, y: (Math.random() - 0.5) * m * 0.8, z: (Math.random() - 0.5) * m * 1.2 }, true);
    });
    say(`<span class="jg-learn"><b>${b.name}.</b> ${b.why}</span>`);
    shake = 0.05;
    endT = setTimeout(() => onEnd(false, b.proof), reduced ? 300 : 600);
  };
  const extract = (b) => {
    // shortcut is out: lift it, carry it over the tower and set it down on top, as real Jenga's rules ask
    b.out = true; held = null; if (scrape) scrape.gain.setTargetAtTime(0, ac.currentTime, 0.05);
    score++; onScore(score);
    say(`<b>Bad habit pulled: ${b.name}.</b> ${b.why}`);
    // stack shortcuts in fresh layers of three on top, each layer crossing the one below
    const baseLi = Math.max(...blocks.map((o) => o.li)), layerI = Math.floor(topCount / 3), bi = [1, 0, 2][topCount % 3];
    const s = slot(baseLi + 1 + layerI, bi);
    if (topCount % 3 === 0) {
      const topY = Math.max(...blocks.filter((o) => o.rb && o !== b).map((o) => o.rb.translation().y));
      const under = blocks.filter((o) => o.rb && o !== b && o.rb.translation().y > topY - H * 0.5);
      const c = under.reduce((a, o) => a.add(vFrom(o.rb.translation())), new THREE.Vector3()).divideScalar(under.length || 1);
      topLayer = { y: topY + H + 0.01, x: c.x, z: c.z };
    }
    s.pos.set(s.pos.x + topLayer.x, topLayer.y, s.pos.z + topLayer.z);
    topCount++;
    // the path a hand takes: finish sliding it clear, lift it straight up past the top, carry it across, set it down
    const p0 = vFrom(b.rb.translation()), q0 = qFrom(b.rb), dir = Math.sign(p0.clone().sub(b.home.pos).dot(axisOf(b))) || 1;
    const p1 = p0.clone().addScaledVector(axisOf(b), dir * 1.4);
    const liftY = Math.max(s.pos.y, p0.y) + 1.1;
    const p2 = new THREE.Vector3(p1.x, liftY, p1.z), p3 = new THREE.Vector3(s.pos.x, liftY, s.pos.z), p4 = s.pos.clone();
    const legs = [[p0, p1, 0.28], [p1, p2, 0.4], [p2, p3, 0.5], [p3, p4, 0.38]];
    b.rb.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);
    let leg = 0, t = 0;
    b.carry = (dt) => {
      const [a, c, d] = legs[leg]; t = Math.min(d, t + (reduced ? d : dt));
      const u = ease(t / d), p = a.clone().lerp(c, u);
      // it turns to its new direction while it's up in the air, crossing the layer below like real Jenga
      const turn = leg < 2 ? 0 : leg === 2 ? u : 1, q = q0.clone().slerp(s.quat, turn);
      b.rb.setNextKinematicTranslation({ x: p.x, y: p.y + 0.005, z: p.z }); b.rb.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      if (t >= d) { leg++; t = 0; }
      if (leg === legs.length) { b.carry = null; b.out = false; b.onTop = true; b.rb.setBodyType(RAPIER.RigidBodyType.Dynamic, true); b.rb.setLinvel({ x: 0, y: 0, z: 0 }, true); b.col.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average); b.col.setFriction(0.52); knock(0.5); }
    };
    if (score === FLUFF.length) {
      won = true; root.classList.add("is-won");
      setTimeout(() => { say("<b>All 8 bad habits are out.</b> Everything left is a real step holding the design up."); onEnd(true); }, reduced ? 0 : 1300);
    }
  };

  // ---------- loop ----------
  // pause when the section is off screen (measured each frame: cheap, and never goes stale like an observer can)
  let visible = true, last = performance.now(), acc = 0;
  const onScreen = () => { const r = scene3.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
  const resize = () => {
    const w = scene3.clientWidth, h = scene3.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    baseRadius = 13 * Math.max(1, 1.25 / camera.aspect);
  };
  new ResizeObserver(resize).observe(scene3);
  const stepHeld = () => {
    const h = held, b = h.b, rb = b.rb;
    if (h.auto) h.want += h.auto * (b.core ? 1.3 : 2.4) / 120;
    const along = vFrom(rb.translation()).sub(h.start).dot(h.axis);
    const speed = THREE.MathUtils.clamp((h.want - along) * 10, -6, 6);
    // drive the block along its own length; the engine works out what that does to everything touching it
    rb.setLinvel({ x: h.axis.x * speed, y: 0, z: h.axis.z * speed }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    if (scrape) scrape.gain.setTargetAtTime(Math.min(0.06, Math.abs(speed) * 0.02), ac.currentTime, 0.04);
    const frac = Math.abs(along) / L;
    if (!b.core && frac > 0.92) return extract(b);
    if (b.core) {
      if (frac > 0.2) {
        if (!b.warned) { b.warned = true; say(`<b>Careful: ${b.name} is a real step.</b> ${b.proof}`); creak(); shake = Math.max(shake, 0.012); }
        // the section above starts to sway the further you go
        if (!reduced && Math.random() < 0.06) { creak(); above(b).forEach((o) => { const m = o.rb.mass(); o.rb.wakeUp(); o.rb.applyTorqueImpulse({ x: (Math.random() - 0.5) * m * 0.05 * frac, y: 0, z: (Math.random() - 0.5) * m * 0.05 * frac }, true); }); }
      }
      if (frac > 0.5) collapse(b, h.axis.clone().multiplyScalar(Math.sign(along) || 1));
    }
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    visible = onScreen();
    if (!visible) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (flyIn) {
      flyIn.t += dt;
      let doneAll = true;
      blocks.forEach((b, i) => {
        const f = flyIn.from.get(b.name), delay = b.li * 0.09 + b.bi * 0.03, u = THREE.MathUtils.clamp((flyIn.t - delay) / 0.55, 0, 1), e = 1 - (1 - u) ** 3;
        if (u < 1) doneAll = false;
        const p = f ? f.p.clone().lerp(b.home.pos, e) : b.home.pos.clone(); if (f) p.y += Math.sin(u * Math.PI) * 1.2;
        b.mesh.position.copy(p); b.mesh.quaternion.copy(f ? f.q.clone().slerp(b.home.quat, e) : b.home.quat);
        if (u >= 1 && !b.rb) { addBody(b, b.home.pos, b.home.quat); knock(0.25); }
      });
      if (doneAll) flyIn = null;
    } else {
      acc += dt;
      let n = 0;
      while (acc >= world.timestep && n < 6) {
        if (held && held.b.rb && !dead) stepHeld();
        blocks.forEach((b) => b.carry && b.carry(world.timestep));
        world.step(); acc -= world.timestep; n++;
      }
      if (n === 6) acc = 0;
      // a knock for every real impact: a block whose velocity changes sharply in one frame just hit something
      if (now > settleUntil) blocks.forEach((b) => {
        if (!b.rb || b.carry || (held && held.b === b) || b.rb.isSleeping()) { b.pv = null; return; }
        const v = vFrom(b.rb.linvel());
        if (b.pv) { const dv = v.distanceTo(b.pv); if (dv > 1.8) { knock(Math.min(1, dv / 14)); if (dv > 9 && dead) shake = Math.max(shake, 0.03); } }
        b.pv = v;
      });
      // a shortcut that wasn't pulled can still fall if you knock the tower: any block well below its layer ends the round
      if (!dead && !won && now > settleUntil && !held) {
        const fell = blocks.find((b) => b.rb && !b.out && !b.onTop && b.rb.translation().y < b.home.pos.y - H * 1.6);
        if (fell) { dead = true; root.classList.add("is-down"); say(`<span class="jg-learn"><b>The tower came down.</b> Gently does it.</span>`); endT = setTimeout(() => onEnd(false, fell.proof || ""), 400); }
      }
      blocks.forEach((b) => {
        if (!b.rb) return;
        const t = b.rb.translation(), r = b.rb.rotation();
        b.mesh.position.set(t.x, t.y, t.z); b.mesh.quaternion.set(r.x, r.y, r.z, r.w);
        const want = held && held.b === b ? 0.22 : hovered === b && !dead && !won ? 0.12 : 0;
        b.glow += (want - b.glow) * Math.min(1, dt * 10);
        b.mesh.material.forEach((m) => (m.emissiveIntensity = b.glow));
      });
    }
    // camera: drift slowly when nobody is aiming, follow the height of the tower, ease back for a collapse
    if (!orbit) { if (Math.abs(vTheta) > 1e-4 && !reduced) { theta += vTheta; vTheta *= 0.92; } else vTheta = 0; }
    if (!orbit && !held && !hovered && !reduced) { idle += dt; if (idle > 2) theta += dt * 0.1; }
    const topY = blocks.reduce((m, b) => Math.max(m, b.mesh.position.y), 0);
    target.y += ((dead ? 1.6 : Math.max(2.3, topY * 0.5)) - target.y) * Math.min(1, dt * 2);
    radius += ((dead ? baseRadius * 1.3 : baseRadius * Math.max(1, (topY + 1) / 5.4)) - radius) * Math.min(1, dt * 2);
    placeCam();
    if (shake > 0.001 && !reduced) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= Math.pow(0.01, dt); }
    renderer.render(scene, camera);
  };
  if (document.fonts && document.fonts.load) { try { await document.fonts.load('700 64px "Geist"'); } catch {} }
  resize(); build(false); placeCam(); requestAnimationFrame(tick);

  return {
    rotate: (dir) => { theta += dir * 0.6; idle = 0; },
    rebuild: () => { clearTimeout(endT); release(); tapArm = null; build(true); },
  };
}
