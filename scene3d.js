// Real 3D layer for the letter: envelope intro + one object per chapter.
// If this file or three.js fails to load, the page keeps its 2D scenes.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const S = window.__story;
const C = { gold: 0xf5b82e, gold2: 0xe9a01b, inner: 0xa86a12, panel: 0x2a1a5e, sheet: 0xfaf9fd, ink: '#1f1a36', pen: '#3a2e9b',
  red: 0xc8323c, screen: '#171428', silver: 0xc9cad8, dark: 0x1b1730 };
const PRINT = '"Bricolage Grotesque", "Avenir Next", sans-serif', PEN = '"Edu SA Beginner", "Bradley Hand", cursive', MONO = 'Menlo, Consolas, monospace';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.z = 10;
let VW = 1, VH = 1, K = 1;                       // K: world units per CSS pixel at z = 0
function resize() {
  VW = innerWidth; VH = innerHeight;
  renderer.setSize(VW, VH, false);
  camera.aspect = VW / VH; camera.updateProjectionMatrix();
  K = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / VH;
}
addEventListener('resize', resize); resize();

scene.add(new THREE.AmbientLight(0xffffff, 1.15));
const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 5, 8); scene.add(key);
const rim = new THREE.DirectionalLight(0x9d7bff, 1.4); rim.position.set(-6, 2, -3); scene.add(rim);
const glow = new THREE.PointLight(0xffc247, 0, 14); glow.position.set(0, 0, 3); scene.add(glow);

let mx = 0, my = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / VW * 2 - 1; my = e.clientY / VH * 2 - 1; } }, { passive: true });

/* ---------- helpers ---------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.05 }, o));
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const ease = x => 1 - Math.pow(1 - clamp01(x), 3);
const textures = [];
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const o = { ctx, w, h, texture: t, key: null, redraw(k) { if (k !== undefined && k === o.key) return; o.key = k; ctx.clearRect(0, 0, w, h); draw(ctx, w, h); t.needsUpdate = true; } };
  textures.push(o); o.redraw();
  return o;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function wrap(ctx, text, max) {
  const words = text.split(' '), lines = []; let line = '';
  words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > max && line) { lines.push(line); line = wd; } else line = t; });
  if (line) lines.push(line); return lines;
}
function shapeUV(geo, w, h) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return geo;
}
function roundedBox(w, h, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g;
}

/* ---------- the envelope ---------- */
const env = (() => {
  const g = new THREE.Group(), W = 3.2, H = 2.0;
  let rule = 'Do not open before midnight';
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), std(C.inner, { side: THREE.DoubleSide })); back.position.z = -0.02; g.add(back);
  const fs = new THREE.Shape(); fs.moveTo(-W / 2, -H / 2); fs.lineTo(W / 2, -H / 2); fs.lineTo(W / 2, H / 2); fs.lineTo(0, H / 2 - H * 0.54); fs.lineTo(-W / 2, H / 2); fs.closePath();
  const ft = tex(1024, 640, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0.3, '#f6bd35'); gr.addColorStop(1, '#eca51c');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,70,10,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w / 2, h * 0.54); ctx.lineTo(w, h); ctx.stroke();
    ctx.fillStyle = C.pen; ctx.textAlign = 'center'; ctx.font = '500 92px ' + PEN;
    ctx.save(); ctx.translate(w / 2, h * 0.8); ctx.rotate(-0.05); ctx.fillText('Deekshu', 0, 0); ctx.restore();
    ctx.fillStyle = '#5a3a08'; ctx.font = '600 34px ' + PRINT; ctx.fillText(rule, w / 2, h * 0.93);
  });
  const front = new THREE.Mesh(shapeUV(new THREE.ShapeGeometry(fs), W, H), std(0xffffff, { map: ft.texture, roughness: 0.85 })); front.position.z = 0.02; g.add(front);

  const lt = tex(900, 590, (ctx, w, h) => {
    ctx.fillStyle = '#faf9fd'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.font = '700 46px ' + PRINT; ctx.fillText('Offer letter', 60, 92);
    ctx.textAlign = 'right'; ctx.font = '500 30px ' + PRINT; ctx.fillStyle = '#6a6685'; ctx.fillText('2027', w - 60, 92);
    ctx.fillStyle = C.ink; ctx.fillRect(60, 118, w - 120, 5);
    [['Offered to', 'Deeksha Jagarlamudi'], ['Position', 'Python AI Engineer'], ['Starting', '1st January 2027']].forEach((r, i) => {
      const y = 200 + i * 78;
      ctx.textAlign = 'left'; ctx.font = '500 28px ' + PRINT; ctx.fillStyle = '#6a6685'; ctx.fillText(r[0], 60, y);
      ctx.font = '500 50px ' + PEN; ctx.fillStyle = C.pen; ctx.fillText(r[1], 250, y + 4);
      ctx.fillStyle = '#b9b6cc'; for (let x = 245; x < w - 60; x += 9) ctx.fillRect(x, y + 18, 4, 2);
    });
  });
  const LW = W * 0.86, LH = LW * 590 / 900;
  const letter = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), std(0xffffff, { map: lt.texture, roughness: 0.95, transparent: true }));
  const LY0 = -0.08; letter.position.set(0, LY0, 0); g.add(letter);

  const fl = new THREE.Shape(); fl.moveTo(-W / 2, 0); fl.lineTo(W / 2, 0); fl.lineTo(0, -H * 0.56); fl.closePath();
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(fl), std(0xf8c94e, { side: THREE.DoubleSide, roughness: 0.85 }));
  const pivot = new THREE.Group(); pivot.position.set(0, H / 2, 0.035); pivot.add(flap); g.add(pivot);

  const seal = new THREE.Group(); seal.position.set(0, H / 2 - H * 0.56 + 0.04, 0.09); g.add(seal);
  const wax = std(C.red, { roughness: 0.3, metalness: 0.15, emissive: 0x7a0f18, emissiveIntensity: 0.25, transparent: true });
  const halves = [0, Math.PI].map(a => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.09, 40, 1, false, a, Math.PI), wax); m.rotation.x = Math.PI / 2; seal.add(m); return m; });
  const dt = tex(256, 256, (ctx, w) => { ctx.fillStyle = '#8c1620'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 150px ' + PRINT; ctx.fillText('D', w / 2, w / 2 + 8);
    ctx.strokeStyle = '#8c1620'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(w / 2, w / 2, 108, 0, 7); ctx.stroke(); });
  const decal = new THREE.Mesh(new THREE.CircleGeometry(0.28, 40), new THREE.MeshBasicMaterial({ map: dt.texture, transparent: true })); decal.position.z = 0.05; seal.add(decal);

  const st = { shake: 0, ready: false, broken: 0, flap: 0, flapT: 0, rise: 0, riseT: 0, fly: 0, done: null, gone: false };
  return {
    g, W, st,
    setRule(t) { if (t !== rule) { rule = t; ft.redraw(t); } },
    shake() { st.shake = 1; },
    setReady(v) { st.ready = v; },
    breakSeal() { st.broken = 0.001; setTimeout(() => { st.flapT = 1; }, 620); },
    peek() { st.riseT = 1; },
    open(done) { st.done = done; st.fly = 0.001; },
    update(t, dt) {
      if (st.gone) { g.visible = false; return; }
      const el = S.env, r = el.getBoundingClientRect();
      g.visible = !S.envScene.hidden && r.width > 0;
      if (!g.visible) return;
      const sc = r.width * K / W;
      g.scale.setScalar(sc);
      g.position.set((r.left + r.width / 2 - VW / 2) * K, -(r.top + r.height / 2 - VH / 2) * K + Math.sin(t * 1.1) * 0.06, 0);
      st.shake *= Math.pow(0.02, dt);
      g.rotation.set(Math.sin(t * 0.5) * 0.07 - my * 0.16, Math.sin(t * 0.62) * 0.2 + mx * 0.3, Math.sin(t * 38) * st.shake * 0.13);
      wax.emissiveIntensity = st.ready && !st.broken ? 0.55 + Math.sin(t * 4) * 0.45 : 0.25;
      glow.intensity = st.ready ? 14 + Math.sin(t * 3) * 4 : 0; glow.position.copy(g.position).setZ(2.5);
      if (st.broken && st.broken < 1) {
        st.broken = Math.min(1, st.broken + dt / 0.8); const b = st.broken, f = b * b;
        halves[0].position.set(-f * 0.9, -f * 1.9, b * 0.5); halves[0].rotation.z = -f * 2.2;
        halves[1].position.set(f * 0.8, -f * 2.2, b * 0.6); halves[1].rotation.z = f * 1.9;
        wax.opacity = 1 - Math.max(0, b - 0.55) / 0.45; decal.visible = false;
        if (b >= 1) seal.visible = false;
      }
      st.flap += (st.flapT - st.flap) * Math.min(1, dt * 3.2);
      pivot.rotation.x = -3.42 * ease(st.flap);
      pivot.position.z = st.flap > 0.5 ? -0.012 : 0.035;      // once past upright, the flap sits behind the letter
      st.rise += (st.riseT - st.rise) * Math.min(1, dt * 2.6);
      if (st.fly) {
        st.fly = Math.min(1, st.fly + dt / 0.95); const f = st.fly * st.fly * (3 - 2 * st.fly);
        letter.position.set(0, LY0 + 1.02 + f * 0.9, f * 5.2 / sc); letter.scale.setScalar(1 + f * 0.5);
        letter.material.opacity = 1 - Math.max(0, st.fly - 0.72) / 0.28;
        g.position.y -= f * 1.2;
        if (st.fly >= 1) { st.gone = true; glow.intensity = 0; const d = st.done; st.done = null; if (d) d(); }
      } else letter.position.y = LY0 + 1.02 * ease(st.rise);
    }
  };
})();
scene.add(env.g);

/* ---------- screens drawn from the page's own state ---------- */
const INK = { kw: '#d59cf2', fn: '#8fc1f7', st: '#9fdc8f', cl: '#f5b82e', cm: '#8d88a8' };
function drawCode(ctx, w, h, ch) {
  ctx.fillStyle = C.screen; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#262042'; ctx.fillRect(0, 0, w, 56);
  ['#f0625f', '#f5b82e', '#5ac878'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(34 + i * 30, 28, 9, 0, 7); ctx.fill(); });
  const pre = ch.querySelector('.typed'), head = ch.querySelector('.win header');
  ctx.fillStyle = '#b8b3d4'; ctx.font = '500 24px ' + PRINT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(head.textContent.trim(), 124, 37);
  ctx.font = '29px ' + MONO; const cw = ctx.measureText('M').width, lh = 46, x0 = 36; let x = x0, y = 112, lastX = x0, lastY = y, any = false;
  (pre._chars || []).forEach(s => {
    const c = s.textContent;
    if (c === '\n') { x = x0; y += lh; return; }
    if (x + cw > w - 20) { x = x0; y += lh; }
    if (s.classList.contains('v')) { ctx.fillStyle = INK[s.parentNode.className] || '#e6e2f6'; ctx.fillText(c, x, y); lastX = x + cw; lastY = y; any = true; }
    x += cw;
  });
  if (pre._n < (pre._chars || []).length) { ctx.fillStyle = '#f5b82e'; ctx.fillRect(any ? lastX : x0, lastY - 28, 15, 34); }
  const out = ch.querySelector('.out');
  if (out && out.classList.contains('on')) { ctx.fillStyle = '#3a3360'; ctx.fillRect(0, h - 92, w, 2); ctx.fillStyle = '#9fdc8f'; ctx.fillText(out.textContent.trim(), x0, h - 38); }
}
function drawCall(ctx, w, h, ch) {
  const q = clamp01(((ch._p || 0) - 0.1) / 0.68), on = sel => ch.querySelector(sel).classList.contains('on');
  ctx.fillStyle = C.screen; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#262042'; ctx.fillRect(0, 0, w, 56);
  ctx.fillStyle = '#b8b3d4'; ctx.font = '500 24px ' + PRINT; ctx.textAlign = 'left'; ctx.fillText('Python class, 8:00 PM', 34, 37);
  [[24, 'Suuuu'], [w / 2 + 8, 'Deekshu']].forEach(([x, name], i) => {
    ctx.fillStyle = '#2b2550'; rr(ctx, x, 74, w / 2 - 32, 372, 18); ctx.fill();
    const cx = x + (w / 2 - 32) / 2, cy = 250;
    if (i === 0) { ctx.fillStyle = '#5b46b8'; ctx.beginPath(); ctx.arc(cx, cy, 86, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 80px ' + PRINT; ctx.textAlign = 'center'; ctx.fillText('S', cx, cy + 28); }
    else {
      ctx.fillStyle = '#f6cf5e'; ctx.beginPath(); ctx.arc(cx, cy, 108, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a2140'; [-36, 36].forEach(dx => { ctx.beginPath(); ctx.arc(cx + dx, cy - 22, 12, 0, 7); ctx.fill(); });
      ctx.strokeStyle = '#2a2140'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      const m = 1 - clamp01(q * 1.5) * 2;                       // 1 smile ... -1 sad
      ctx.beginPath(); ctx.moveTo(cx - 44, cy + 40 - m * 6); ctx.quadraticCurveTo(cx, cy + 40 + m * 40, cx + 44, cy + 40 - m * 6); ctx.stroke();
      if (q > 0.62) { ctx.fillStyle = '#7fc3f5'; ctx.beginPath(); ctx.ellipse(cx + 42, cy + 6 + (q - 0.62) * 60, 8, 13, 0, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(10,8,24,.7)'; rr(ctx, x + 14, 400, ctx.measureText(name).width * 0 + 130, 34, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 22px ' + PRINT; ctx.textAlign = 'left'; ctx.fillText(name, x + 26, 424);
  });
  if (on('.cap')) { ctx.fillStyle = '#f5b82e'; rr(ctx, 24, 464, w - 48, 64, 12); ctx.fill(); ctx.fillStyle = C.ink; ctx.font = '700 25px ' + PRINT; ctx.textAlign = 'left'; ctx.fillText('If you\u2019re not interested, then let\u2019s end the class here', 44, 505); }
  ctx.fillStyle = on('.endb') ? '#8a2a30' : '#e2484f'; rr(ctx, w / 2 - 110, 550, 220, 62, 31); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 26px ' + PRINT; ctx.textAlign = 'center'; ctx.fillText('End class', w / 2, 590);
  if (on('.ended')) { ctx.fillStyle = 'rgba(12,9,28,.9)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 64px ' + PRINT; ctx.fillText('Class ended', w / 2, h / 2 + 20); }
}
function drawChat(ctx, w, h, ch) {
  ctx.fillStyle = '#f4f2fb'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a1a5e'; ctx.fillRect(0, 0, w, 150);
  ctx.fillStyle = '#f5b82e'; ctx.beginPath(); ctx.arc(74, 84, 38, 0, 7); ctx.fill();
  ctx.fillStyle = C.ink; ctx.font = '800 36px ' + PRINT; ctx.textAlign = 'center'; ctx.fillText('D', 74, 97);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 36px ' + PRINT; ctx.fillText('Deekshu', 132, 80);
  ctx.font = '500 24px ' + PRINT; ctx.fillStyle = '#cfc8ee'; ctx.fillText('class at 8:00 PM', 132, 114);
  const items = [].slice.call(ch.querySelectorAll('.chat > *')).filter(e => e.classList.contains('on'));
  ctx.font = '500 31px ' + PRINT;
  const blocks = items.map(e => e.tagName === 'TIME' ? { t: e.textContent, h: 50 } : (l => ({ l, h: l.length * 42 + 44 }))(wrap(ctx, e.textContent, w * 0.66)));
  let y = h - 50 - blocks.reduce((a, b) => a + b.h + 18, 0);
  blocks.forEach(b => {
    if (b.t) { ctx.fillStyle = '#6a6685'; ctx.font = '600 22px ' + PRINT; ctx.textAlign = 'center'; ctx.fillText(b.t, w / 2, y + 32); ctx.font = '500 31px ' + PRINT; ctx.textAlign = 'left'; }
    else { const bw = Math.max.apply(null, b.l.map(s => ctx.measureText(s).width)) + 56;
      ctx.fillStyle = '#ded7f7'; rr(ctx, 30, y, bw, b.h, [34, 34, 34, 8]); ctx.fill(); ctx.fillStyle = C.ink; b.l.forEach((s, i) => ctx.fillText(s, 58, y + 52 + i * 42)); }
    y += b.h + 18;
  });
}
function drawRing(ctx, w, h, ch, t) {
  const done = ch.querySelector('.calling').classList.contains('on'), msg = ch.querySelector('.msg').classList.contains('on');
  ctx.fillStyle = done ? '#1f7a4c' : '#2a1a5e'; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.36;
  if (!done) [0, 0.5].forEach(o => { const f = (t * 0.6 + o) % 1; ctx.strokeStyle = 'rgba(245,184,46,' + (1 - f) + ')'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, 96 + f * 90, 0, 7); ctx.stroke(); });
  ctx.fillStyle = '#f5b82e'; ctx.beginPath(); ctx.arc(cx, cy, 96, 0, 7); ctx.fill();
  ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.font = '800 84px ' + PRINT; ctx.fillText('D', cx, cy + 30);
  ctx.fillStyle = '#fff'; ctx.font = '700 50px ' + PRINT; ctx.fillText('Deekshu', cx, cy + 190);
  ctx.font = '500 30px ' + PRINT; ctx.fillStyle = '#d9d3f3'; ctx.fillText(done ? 'class resumed' : 'is calling', cx, cy + 240);
  if (msg) { ctx.fillStyle = '#f5b82e'; ctx.font = '500 54px ' + PEN; ctx.fillText('Let\u2019s have the class', cx, cy + 340); }
}
function drawBadge(ctx, w, h, back) {
  if (back) { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f7c240'); g.addColorStop(1, '#e9a01b'); ctx.fillStyle = g; } else ctx.fillStyle = '#eceaf6';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1b1730'; rr(ctx, w / 2 - 60, 36, 120, 22, 11); ctx.fill();
  ctx.fillStyle = back ? '#2a1a5e' : '#c3b9ea'; ctx.beginPath(); ctx.arc(w / 2, 250, 104, 0, 7); ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = back ? '#f5b82e' : C.ink; ctx.font = back ? '700 64px ' + MONO : '700 60px ' + PRINT; ctx.fillText(back ? '</>' : 'DJ', w / 2, 272);
  ctx.fillStyle = C.ink; ctx.font = '700 40px ' + PRINT; ctx.fillText('Deeksha Jagarlamudi', w / 2, 430);
  ctx.font = '600 28px ' + PRINT; ctx.fillStyle = back ? '#5a3a08' : '#6a6685'; ctx.fillText(back ? 'Role' : 'Department', w / 2, 486);
  ctx.fillStyle = C.ink; ctx.font = '800 56px ' + PRINT; (back ? ['Python AI', 'Engineer'] : ['Human', 'Resources']).forEach((s, i) => ctx.fillText(s, w / 2, 560 + i * 60));
}

/* ---------- objects ---------- */
function makeLaptop() {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt);
  const base = new THREE.Mesh(roundedBox(3.3, 2.2, 0.12, 0.14), std(0xdfe0ec, { metalness: 0.25, roughness: 0.4 })); base.rotation.x = -Math.PI / 2; tilt.add(base);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.15), std(0x23203a, { roughness: 0.9 })); keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.065, -0.3); tilt.add(keys);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), std(0xb4b5c6, { roughness: 0.5 })); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.066, 0.68); tilt.add(pad);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.06, -1.1); tilt.add(hinge);
  const lid = new THREE.Mesh(roundedBox(3.3, 2.15, 0.08, 0.14), std(0xdfe0ec, { metalness: 0.25, roughness: 0.4 })); lid.position.set(0, 1.075, 0); hinge.add(lid);
  const sc = tex(1024, 640, () => {});
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.9), new THREE.MeshBasicMaterial({ map: sc.texture })); screen.position.set(0, 1.075, 0.045); hinge.add(screen);
  tilt.position.y = -0.75;
  return { g, natW: 3.7, natH: 2.9, update(t, p, ch) {
    hinge.rotation.x = -Math.PI / 2 + ease(p / 0.14) * (Math.PI / 2 - 0.22);
    g.rotation.set(0.2 - my * 0.1, -0.3 + Math.sin(t * 0.5) * 0.08 + mx * 0.2, 0);
    const sceneName = ch.dataset.scene;
    if (sceneName === 'strict') { sc.ctx.clearRect(0, 0, 1024, 640); drawCall(sc.ctx, 1024, 640, ch); sc.texture.needsUpdate = true; }
    else { const pre = ch.querySelector('.typed'), out = ch.querySelector('.out'), k = sceneName + pre._n + (out && out.classList.contains('on'));
      if (k !== sc.key) { sc.key = k; drawCode(sc.ctx, 1024, 640, ch); sc.texture.needsUpdate = true; } }
  } };
}
function makePhone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(roundedBox(1.9, 3.7, 0.16, 0.3), std(C.dark, { metalness: 0.5, roughness: 0.3 })));
  const sc = tex(540, 1080, () => {});
  const screen = new THREE.Mesh(shapeUV(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(), w = 1.72, h = 3.5, r = 0.22, x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; })()), 1.72, 3.5), new THREE.MeshBasicMaterial({ map: sc.texture }));
  screen.position.z = 0.085; g.add(screen);
  return { g, natW: 2.5, natH: 4.1, update(t, p, ch) {
    const ringing = ch.dataset.scene === 'next' && ch.querySelector('.msg').classList.contains('on') && !ch.querySelector('.calling').classList.contains('on');
    g.rotation.set(-my * 0.12, -0.38 + Math.sin(t * 0.55) * 0.12 + mx * 0.25, ringing ? Math.sin(t * 46) * 0.035 : 0.04);
    if (ch.dataset.scene === 'next') { drawRing(sc.ctx, 540, 1080, ch, t); sc.texture.needsUpdate = true; }
    else { const k = 'c' + ch.querySelectorAll('.chat > .on').length; if (k !== sc.key) { sc.key = k; drawChat(sc.ctx, 540, 1080, ch); sc.texture.needsUpdate = true; } }
  } };
}
function makeBadge() {
  const g = new THREE.Group(), f = tex(640, 880, (c, w, h) => drawBadge(c, w, h, false)), b = tex(640, 880, (c, w, h) => drawBadge(c, w, h, true));
  const side = std(0xd9d6ea);
  const card = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.07), [side, side, side, side, std(0xffffff, { map: f.texture, roughness: 0.7 }), std(0xffffff, { map: b.texture, roughness: 0.5 })]);
  g.add(card);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 40, Math.PI), std(C.panel)); strap.position.y = 1.42; g.add(strap);
  return { g, natW: 3.0, natH: 4.2, update(t, p) {
    const q = clamp01((p - 0.1) / 0.68);
    g.rotation.set(-my * 0.1, q * Math.PI + Math.sin(t * 0.6) * 0.14 + mx * 0.2, Math.sin(q * Math.PI) * 0.12);
    g.position.y += Math.sin(q * Math.PI) * 0.25;
  } };
}
function makeClock() {
  const g = new THREE.Group(), faceM = std(0x7fd0f7, { roughness: 0.5 });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 64), faceM); face.rotation.x = Math.PI / 2; g.add(face);
  const rimM = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.09, 14, 80), std(0xfaf9fd, { roughness: 0.3 })); rimM.position.z = 0.08; g.add(rimM);
  for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.05, i % 3 ? 0.13 : 0.24, 0.03), std(0xfaf9fd)); const a = i / 12 * Math.PI * 2; tk.position.set(Math.sin(a) * 1.28, Math.cos(a) * 1.28, 0.13); tk.rotation.z = -a; g.add(tk); }
  const hand = (len, w, col) => { const pv = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.05), std(col, { roughness: 0.3 })); m.position.y = len / 2 - 0.08; pv.add(m); pv.position.z = 0.17; g.add(pv); return pv; };
  const hh = hand(0.8, 0.1, 0xfaf9fd), mh = hand(1.15, 0.06, C.gold);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), std(0xffd24a, { emissive: 0xffb300, emissiveIntensity: 0.9 })); g.add(orb);
  const sky = new THREE.Color(0x7fd0f7), night = new THREE.Color(0x2a1a5e), moon = new THREE.Color(0xe8e4ff), sun = new THREE.Color(0xffd24a);
  return { g, natW: 3.9, update(t, p) {
    const q = clamp01((p - 0.1) / 0.68), hrs = 9 + q * 11;
    hh.rotation.z = -hrs / 12 * Math.PI * 2; mh.rotation.z = -hrs * Math.PI * 2;
    faceM.color.copy(sky).lerp(night, q);
    const a = Math.PI * (0.15 + q * 0.7); orb.position.set(-Math.cos(a) * 2.1, Math.sin(a) * 1.9, -0.3);
    orb.material.color.copy(sun).lerp(moon, clamp01(q * 1.6 - 0.5)); orb.material.emissive.copy(orb.material.color);
    g.rotation.set(-0.12 - my * 0.12, -0.3 + Math.sin(t * 0.5) * 0.12 + mx * 0.25, 0);
  } };
}
function makeRing() {
  const g = new THREE.Group(), N = 64, dots = [], off = std(0x3a2f78, { roughness: 0.6 }), on = std(C.gold, { emissive: 0xc88900, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.4 });
  const geo = new THREE.SphereGeometry(0.11, 14, 10);
  for (let i = 0; i < N; i++) { const m = new THREE.Mesh(geo, off), a = i / N * Math.PI * 2; m.position.set(Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0); g.add(m); dots.push(m); }
  return { g, natW: 3.6, update(t, p) {
    const q = clamp01((p - 0.1) / 0.68), n = Math.round(q * N);
    dots.forEach((d, i) => { d.material = i < n ? on : off; d.scale.setScalar(i < n ? 1.25 + Math.sin(t * 3 - i * 0.3) * 0.12 : 1); });
    g.rotation.set(-my * 0.15, Math.sin(t * 0.6) * 0.35 + mx * 0.3, 0);
  } };
}
function makeFace() {
  const g = new THREE.Group(), blk = new THREE.MeshBasicMaterial({ color: 0x14121f });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), std(0xf6cf5e, { roughness: 0.55 })));
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 30, Math.PI * 0.8), blk); smile.rotation.z = Math.PI + Math.PI * 0.1; smile.position.set(0, -0.28, 1.08); g.add(smile);
  const gl = new THREE.Group();
  [-0.5, 0.5].forEach(x => { const l = new THREE.Mesh(roundedBox(0.78, 0.5, 0.1, 0.18), blk); l.position.set(x, 0, 0); gl.add(l); });
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), blk); br.position.y = 0.1; gl.add(br);
  [-1, 1].forEach(s => { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.0), blk); arm.position.set(s * 0.9, 0.1, -0.5); gl.add(arm); });
  g.add(gl);
  return { g, natW: 3.2, update(t, p) {
    const q = ease(clamp01((p - 0.1) / 0.55));
    gl.position.set(0, 0.28 + (1 - q) * 3.4, 1.12); gl.rotation.set((1 - q) * -1.4, 0, (1 - q) * 0.8);
    g.rotation.set(-my * 0.15 + (q >= 1 ? Math.sin(t * 2) * 0.06 : 0), Math.sin(t * 0.7) * 0.3 + mx * 0.35, q >= 1 ? 0.12 : 0);
  } };
}
function makeGrid() {
  const g = new THREE.Group(), cols = 22, rows = 7, cubes = [], geo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
  const off = std(0x372e6e), mats = [std(C.gold, { emissive: 0x9a6a00, emissiveIntensity: 0.5 }), std(0xd98c14, { emissive: 0x7a4a00, emissiveIntensity: 0.5 }), std(0xf7dd82, { emissive: 0xa88a20, emissiveIntensity: 0.5 })];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const m = new THREE.Mesh(geo, off); m.position.set((c - (cols - 1) / 2) * 0.19, 0, (r - (rows - 1) / 2) * 0.19); m.userData = { h: 1 + Math.random() * 3.5, m: mats[Math.floor(Math.random() * 3)] }; g.add(m); cubes.push(m); }
  return { g, natW: 4.6, natH: 2.6, update(t, p) {
    const n = Math.round(clamp01((p - 0.05) / 0.7) * cubes.length);
    cubes.forEach((m, i) => { const lit = i < n, target = lit ? m.userData.h : 1; m.scale.y += (target - m.scale.y) * 0.18; m.position.y = m.scale.y * 0.075; m.material = lit ? m.userData.m : off; });
    g.rotation.set(0.72 - my * 0.1, -0.5 + Math.sin(t * 0.4) * 0.1 + mx * 0.2, 0);
  } };
}
function drumstick() {
  const d = new THREE.Group(), meat = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), std(0xb8611f, { roughness: 0.55 })); meat.scale.set(1, 1.3, 0.95); meat.position.y = 0.3; d.add(meat);
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.7, 12), std(0xf3ead8, { roughness: 0.6 })); bone.position.y = -0.42; d.add(bone);
  [-0.07, 0.07].forEach(x => { const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), std(0xf3ead8)); k.position.set(x, -0.78, 0); d.add(k); });
  return d;
}
function makeFeast() {
  const g = new THREE.Group(), hero = drumstick(); hero.scale.setScalar(1.5); g.add(hero);
  const rain = []; for (let i = 0; i < 16; i++) { const d = drumstick(); d.userData = { x: (Math.random() - 0.5) * 5, s: 0.5 + Math.random() * 0.5, v: 1.4 + Math.random() * 1.6, o: Math.random() * 9, r: Math.random() * 6 }; g.add(d); rain.push(d); }
  return { g, natW: 5.2, natH: 5.4, update(t, p, ch) {
    const on = ch.querySelector('.rain').classList.contains('on');
    hero.visible = !on; hero.position.set(1.9, 1.9, 0); hero.rotation.set(0.3, t * 0.9, 0.4);
    rain.forEach(d => { d.visible = on; const u = d.userData, y = 3.4 - ((t * u.v + u.o) % 7.2); d.position.set(u.x, y, Math.sin(u.o) * 0.6); d.rotation.set(t * 1.3 + u.r, u.r, t * 1.8 + u.o); d.scale.setScalar(u.s); });
  } };
}
function makeCrown() {
  const g = new THREE.Group(), gold = std(0xf6b92c, { metalness: 0.75, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.45 }), gem = std(0xd3263a, { roughness: 0.15, metalness: 0.3, emissive: 0x6a0010, emissiveIntensity: 0.6 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.05, 0.55, 48, 1, true), gold); gold.side = THREE.DoubleSide; g.add(band);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.07, 12, 60), gold); ringB.rotation.x = Math.PI / 2; ringB.position.y = -0.28; g.add(ringB);
  const ringT = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 12, 60), gold); ringT.rotation.x = Math.PI / 2; ringT.position.y = 0.28; g.add(ringT);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.sin(a) * 1.15, z = Math.cos(a) * 1.15;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 4), gold); sp.position.set(x, 0.72, z); sp.rotation.y = a + Math.PI / 4; sp.scale.z = 0.4; g.add(sp);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), gem); tip.position.set(x, 1.24, z); g.add(tip);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), i % 2 ? gem : std(0x4b3fd0, { roughness: 0.15, emissive: 0x1a1270, emissiveIntensity: 0.6 })); j.position.set(Math.sin(a) * 1.12, 0, Math.cos(a) * 1.12); g.add(j); }
  return { g, natW: 2.7, natH: 2.3, update(t, p) {
    const q = ease(clamp01((p - 0.08) / 0.6));
    g.position.y += (1 - q) * 3.2;
    g.rotation.set(0.32 - my * 0.1, t * 0.7 + mx * 0.3, Math.sin(t * 0.8) * 0.05);
    g.scale.multiplyScalar(0.55 + q * 0.45);
    glow.intensity = Math.max(glow.intensity, q * 22); glow.position.copy(g.position).setZ(3);
  } };
}

/* ---------- which object stands in for which part of the page ---------- */
const laptop = makeLaptop(), phone = makePhone();
const cast = [
  { scene: 'switch', anchor: '.badge', o: makeBadge() },
  { scene: 'hello', anchor: '.win', o: laptop }, { scene: 'code', anchor: '.win', o: laptop }, { scene: 'strict', anchor: '.win', o: laptop }, { scene: 'manifest', anchor: '.win', o: laptop },
  { scene: 'clock', anchor: '.dial', o: makeClock() },
  { scene: 'quiz', anchor: '.ring', hide: '.ring svg', o: makeRing() },
  { scene: 'swag', anchor: '.glasses', o: makeFace() },
  { scene: 'chat', anchor: '.phone', o: phone }, { scene: 'next', anchor: '.phone', o: phone },
  { scene: 'streak', anchor: '.cells', o: makeGrid() },
  { scene: 'feast', anchor: '.feast', hide: '.rain', o: makeFeast() },
  { scene: 'crown', anchor: '.crown', o: makeCrown() }
];
const objs = [];
cast.forEach(c => {
  c.ch = S.chs.find(ch => ch.dataset.scene === c.scene);
  c.el = c.ch.querySelector(c.anchor);
  c.ch.querySelectorAll(c.hide || c.anchor).forEach(e => e.classList.add('glh'));
  if (objs.indexOf(c.o) < 0) { objs.push(c.o); scene.add(c.o.g); c.o.g.visible = false; }
});
window.__env3d = env;
document.body.classList.add('gl');

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(0.05, clock.getDelta()), t = reduced ? 0 : clock.elapsedTime;
  glow.intensity = 0;
  env.setRule(S.rule.textContent);
  env.update(t, dt);
  objs.forEach(o => { o.g.visible = false; });
  if (!S.letterScene.hidden) cast.forEach(c => {
    const r = c.el.getBoundingClientRect();
    if (r.width < 2 || r.bottom < -VH * 0.3 || r.top > VH * 1.3) return;
    const o = c.o, g = o.g;
    g.visible = true;
    g.scale.setScalar(Math.min(r.width * K / o.natW, r.height * K / (o.natH || o.natW)));
    g.position.set((r.left + r.width / 2 - VW / 2) * K, -(r.top + r.height / 2 - VH / 2) * K, 0);
    o.update(t, c.ch._p || 0, c.ch);
  });
  renderer.render(scene, camera);
}
document.fonts.ready.then(() => { textures.forEach(o => { const k = o.key; o.key = Symbol(); o.redraw(k); }); });
frame();
